# Stage 3 - Tending (scout, spray, fertilise, irrigate)

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field` each registered once. |
| Reachable | Pass | Phase gates M/A/E for mutations; `*` for scouting. |
| Executed | Pass (source) | Work orders bind machines/operators or queue. |
| Effective | Pass (source) | Blight pressure feeds potato quality; nutrients feed soil pools. |
| Observable/recoverable | Pass | Label reasons, work-window codes, resistance alerts. |
| Settled/durable | Pass (source) | Ledger per order id; soil state persists. |
| Repeatable/economical | Not established | No run. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Potato blight quality is live in the agronomy tick | `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`, called at `src/farmbench/engine/agronomy.ts:1758` | SV |
| Blight formula `clamp(1 - 0.6*pressure, 0.4, 1)`, flowering weight, prior-potato add | `lat.md/crop-operations.md#Quality grading` | SV |
| Label gate is one authority | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | SV |
| Spray booking applies label checks and stage from state | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | SV |
| Work-window refusal is actionable | `src/farmbench/engine/work-windows.ts#workWindowGate`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | SV |
| REI override modes are closed | `src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES` | SV |

## Trace

- Tools/schema: `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`; zone scope via `zoneId`/`zones[]` on all five whole-field verbs.
- Availability: mutations M/A/E; scouting `*`; requires cash, machine and operator.
- Handler/engine mutation: `applySprayWorkOrder`, `applyFertilizerWorkOrder`, irrigation completion in `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- Scheduler/Night caller: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` dispatches queued orders; spray residue and resistance stamped on completion.
- Persisted state/invariants: field chemistry (`weedSeedbank`, `herbicideCarryover`, `sprayResistance`) bounded by `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`.
- Observation/alert: spray label readout is strict (`lat.md/compliance-trade.md#Documents and label constraints`); `spray_field` alert inside pest windows.
- Ledger/NAV settlement: product inventory consumed, crop-protection expense posted once per order id.
- Rejection/recovery: blocking label reasons refuse; advisory cuts post a priced warning; retry after fixing stage/rate.

## Notes

Blight pressure is updated by the agronomy path and consumed into quality at harvest; a caller cannot set it through the spray tool (see `F24-04` for the residual gap checked).
