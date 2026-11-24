# Stage 7 — Profit (verification-ready, v4)

The reference year is less negative than in v3, but a clean audit still earns no reward.

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 profit **−478,835c** (was −5,634,594c in the v3 audit), seeds 2/3 +945,707c/+1,469,650c, floor enforced by `scripts/check-reference-year.ts`. `src/farmbench/engine/scoring.ts#scoreFarmRun` has no verification/chain-audit/operations-log credit path — only audit-trail NAV bookkeeping — so there is no deterministic audit reward (VRF-11). The v3 idle-vs-audit-active delta (−477,189c cash, −32,449c profit) was **not re-probed**; source-verified only. **Fix.** After VRF-1/2/4 land, add a published audit credit for 100% coverage plus 25/25 duties; leave the higher floor to external calibration.
