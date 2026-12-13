# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed `farmer-bench-audit-roller`,
ruleset `standard`, opening scenario `default` (40-acre starting lease), horizon
365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/lease/diesel/attach-travel/maintenance/repair/lay-up/resale post once | `machinery.ts:1267-1285`; scheduler fuel post; `machinery-system.ts:2746-2800`; `machinery-repair.ts:416`; `machinery-system.ts:2530-2545`; auction settle | Balanced per event | source-verified |
| Receivables and NAV reconcile | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery `814-817` | From persisted state | source-verified |
| Second-season persistence of condition/hours/service memory | `MachineState` persisted fields (`lastServiceEngineHours`, `odometerKm`, condition) | Fields persist; no second season executed | source-verifiable, not proven |
| Guard paths fail safely | see stage 12 | Source-verified contracts | source-verified |
| Entity profitability | none | Not provable from the scripted reference or one seed | not established |

## Technical vs economic

- Technical: the roller is supported end to end in source (buy/lease, attach, capacity, fuel, wear, service, repair, lay-up, crust/firming effect, resale) with the cold-cap gap.
- Economic: the 6.1 m pass is cheap per acre, but it only pays when the crust/firming window is hit; a mis-timed or wet pass costs yield. Whether owning beats hiring a roller in a fixed-seed season needs the declared run; it was not executed.
