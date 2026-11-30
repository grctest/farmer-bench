# Stage 12 — Profit, invariants and repeatability

**Verdict: not verifiable — technical support partly proven** (source-verified mechanics; no runtime probe).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A | full season surface present |
| Reachable | N/A | no authorization for dispatcher run |
| Executed | N/A | not re-probed |
| Effective | PARTIAL | source proves install 95,000¢/acre, maintenance 250¢/acre, blowout roll, 8% repair, decay floor 0.35 and drainage relief reach state |
| Observable/recoverable | PARTIAL | notices and status tools exist; two observation gaps (TD-01/TD-03) |
| Settled/durable | PARTIAL | single postings and `assertStateInvariants`/`invariants-extra.ts:1874` validate tile at boundaries |
| Repeatable | NOT VERIFIABLE | no second fixed-seed season was run |

Source arithmetic reconciles the published prices and decay curves, but cannot prove a 365-day path reaches terminal state or that the entity is profitable. The whole-farm scripted-year baseline in root docs is a `committed-artifact`, not a per-entity margin. **Trace (what would be probed):** seed 3 season → install → Night drainage → seeded blowout → `repair_tile` → second season for grid/blowout/decay persistence. **Evidence class:** `source-verified` mechanics; verdict-level limitation applies.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — WF-10/TD-06/SF-04 no fixed-seed entity margin**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
