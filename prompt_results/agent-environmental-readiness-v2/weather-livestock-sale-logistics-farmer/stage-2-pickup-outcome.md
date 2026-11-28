# Stage 2 — Pickup outcome (weather–livestock sale logistics)

## Intent

`lat.md/weather.md` intends heavy rain and extreme heat to actually force processor pickup misses.

## Verified implementation

- `processorPickupOutcome` (`engine/livestock-health.ts:292-358`) takes `precipMm`/`tMaxC`, computes `weatherSeverity = min(1, max(precipExcess, heatExcess))`, adds `weatherSeverity × 0.25` to miss probability, and **forces** a miss at `precipMm >= 28 || tMaxC >= 35` (`:319-320`). `source-verified`.
- The nightly tick passes live `runWx.precipMm/tMaxC` into the outcome for each due `processing` item (`livestock.ts:609,631-639`). `source-verified`.

## Verdict

**Works.** Weather is genuinely causal, not a notice-only signal. The same thresholds are mirrored by the forward-risk projection (`foundation.ts:250-253`), so what the agent sees matches what settlement enforces.
