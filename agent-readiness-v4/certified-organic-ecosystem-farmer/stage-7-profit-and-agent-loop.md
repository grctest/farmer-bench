# Stage 7 — Profit and agent loop (v4)

**Works.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. This supersedes the v3 "unprofitable by design" claim, but seed 1 is still unprofitable and v3 NEW-17 is downgraded to PARTIAL.

**Limit.** The published reference is the whole-farm scripted driver, not a compliance/credit-only run; the v3 persona-only NAV delta was not re-probed in v4. The v3 claim that the strategy is "unprofitable by design" is no longer supported, but a persona-specific profit figure is not asserted either. Fixed-cost/yield calibration remains an external-data item per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix (if persona-pure profit matters).** Publish a dedicated certification/credit reference band and check it alongside the bidirectional whole-farm flag verification.
