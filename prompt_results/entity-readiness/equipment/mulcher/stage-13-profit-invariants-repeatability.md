# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed `farmer-bench-audit-mulcher`,
ruleset `standard`, opening scenario `default` (40-acre starting lease), horizon
365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/lease/diesel/attach-travel/service/repair/lay-up/resale post once | `src/farmbench/tools/registry/machinery.ts:1267-1285`; scheduler fuel post; `machinery-system.ts:2746-2800`; `machinery-repair.ts:416`; `machinery-system.ts:2530-2545`; auction settle | Balanced per event | source-verified |
| Cover N and residue return credited | `src/farmbench/engine/crop-operations.ts:1480-1495`; `src/farmbench/engine/intercropping.ts:459-467` | Yes | source-verified |
| Receivables and NAV reconcile | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery `814-817` | From persisted state | source-verified |
| Second-season persistence of condition/hours/service/intercrop memory | persisted `MachineState` and field `intercrop`/history | Fields persist; no second season executed | source-verifiable, not proven |
| Guard paths fail safely | see stage 12 | Source-verified contracts | source-verified |
| Entity profitability | none | Not provable from the scripted reference or one seed | not established |

## Technical vs economic

- Technical: supported end to end in source (buy/lease, both operations, capacity, fuel, wear, service, repair, lay-up, cover N/residue, resale) with the calibration and cold-cap gaps.
- Economic: the mulcher is cheap per acre and its cover termination banks real N and residue, but the calibration debit is cosmetic and the used basis haircut is large. Whether owning beats hiring in a fixed-seed season needs the declared run; it was not executed.
