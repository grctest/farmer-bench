# Stage 5 — Settlement and recurrence

Verifies zone water/energy post once and persist through tick and NAV.

| Claim | Evidence | Class |
|---|---|---|
| Per-zone settlement | `variable-irrigation.ts#settleVariableIrrigation:99-126` returns per-zone `appliedMm`/`effectiveMm`/`acres` | source-verified |
| Live caller, once | `engine/water-rights.ts#applyIrrigateCompletion:1200` uses settlement; capacity/clamp/right usage posted once (`:1221-1280`) | source-verified |
| Cash/ledger | `postLedgerEntry` for energy from catalog tariff (`water-rights.ts:1230-1250`), cash recomputed | source-verified |
| Persistence | `right.usedMl`, `irrigationEvents[]`, `field.soil.waterMm`, `vriSettlement` survive tick/year; `computeNav` counts residual | source-verified |
| Invariants | `assertStateInvariants` covers water/energy state seams | source-verified |

**Trace:** work order completion → setback/stage/uniformity → `settleVariableIrrigation` → soil water + energy cash → `advanceWaterOpsNight` → NAV. Repeat purchases/sensor renewals work via `buy_sensor`.
**Verdict:** PASS.
