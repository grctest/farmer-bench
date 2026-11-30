# Gate 05 — Persistent

Stone load, seedbank, compaction, wear, debt and damaged output survive ticks, phases
and years; resistance state does not exist.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Rollover carries fields, machines and lots; no stone/seedbank wipe located | Field `stoneLoad` / `weedSeedbank` in state (via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`) |
| Registration/availability predicate | Year-indexed history keeps seedbank returns attributable across seasons | `src/farmbench/engine/soil.ts#projectWeedSeedbank` |
| Handler | Night advance compounds rather than resets pressure | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Engine mutation | Multi-season projection threads current seedbank forward without reset | `src/farmbench/engine/soil.ts#projectWeedSeedbank` |
| Scheduler/Night caller | Rotation pressure reads persisted history at each planting | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` |
| Persisted state | Stone, seedbank, compaction, wear, debt and damaged lots all in state | `src/farmbench/engine/state/types.ts#FarmState` |
| Observation/alert | Seedbank and stone risk re-reported each season until remediated | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` |
| Recovery action | Calibration and treatment reduce future pressure but do not erase history | `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` |
| Buyer/disposal gate | Prior-season pressure still haircuts current value via rotation history | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` |
| Ledger/NAV settlement | Debt and dockage persist to settlement across boundaries | `src/farmbench/engine/scoring.ts#computeNav` |
| Resistance state | MISSING — no weed-resistance stamp located; multi-season pressure is seedbank-only | MISSING |

Verdict: Partially functional
Evidence class: source-verified
