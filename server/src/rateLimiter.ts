import {
  RATE_LIMIT_BURST_KICK_THRESHOLD,
  RATE_LIMIT_MAX_MESSAGES,
  RATE_LIMIT_MAX_STRIKES,
  RATE_LIMIT_WINDOW_MS,
} from '../../shared/types';

export type RateLimitDecision = 'ALLOW' | 'WARN' | 'KICK';

/**
 * Per-socket Token-Bucket rate limiter with a strike counter and burst guard.
 * Allows up to `capacity` messages per `windowMs`, warns on the first two
 * violations, and kicks on the 3rd violation or if >10 messages arrive in 2s.
 */
export class TokenBucketRateLimiter {
  private tokens: number;
  private lastRefillTime: number;
  private violations = 0;
  private recentAttemptTimestamps: number[] = [];

  private readonly capacity: number;
  private readonly windowMs: number;
  private readonly refillRatePerMs: number;
  private readonly maxStrikes: number;
  private readonly burstKickThreshold: number;

  constructor(
    capacity: number = RATE_LIMIT_MAX_MESSAGES,
    windowMs: number = RATE_LIMIT_WINDOW_MS,
    maxStrikes: number = RATE_LIMIT_MAX_STRIKES,
    burstKickThreshold: number = RATE_LIMIT_BURST_KICK_THRESHOLD
  ) {
    this.capacity = capacity;
    this.windowMs = windowMs;
    this.tokens = capacity;
    this.lastRefillTime = Date.now();
    this.refillRatePerMs = capacity / windowMs;
    this.maxStrikes = maxStrikes;
    this.burstKickThreshold = burstKickThreshold;
  }

  /**
   * Evaluates a message attempt and returns 'ALLOW', 'WARN', or 'KICK'.
   */
  public consume(cost = 1): RateLimitDecision {
    const now = Date.now();

    // Sliding 2s window of all SEND_MESSAGE attempts for burst kick detection
    const cutoff = now - this.windowMs;
    this.recentAttemptTimestamps = this.recentAttemptTimestamps.filter(
      (ts) => ts > cutoff
    );
    this.recentAttemptTimestamps.push(now);

    const elapsed = Math.max(0, now - this.lastRefillTime);
    this.tokens = Math.min(
      this.capacity,
      this.tokens + elapsed * this.refillRatePerMs
    );
    this.lastRefillTime = now;

    if (this.recentAttemptTimestamps.length > this.burstKickThreshold) {
      this.violations += 1;
      return 'KICK';
    }

    if (this.tokens >= cost) {
      this.tokens -= cost;
      return 'ALLOW';
    }

    this.violations += 1;
    return this.violations >= this.maxStrikes ? 'KICK' : 'WARN';
  }
}
