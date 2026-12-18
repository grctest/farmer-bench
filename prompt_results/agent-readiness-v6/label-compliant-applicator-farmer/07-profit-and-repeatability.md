# Stage 7 — Profit and repeatability over 365 days

Evidence basis: seed not drawn (source-only audit; fixed-seed public-dispatcher probe skipped per operator instruction — **runtime behavior not re-probed**) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks. Committed artifact evidence below is labelled **committed-artifact** and was not re-executed.

## Evidence matrix

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Second cycle / mode rotation | `spray_field` again with a different product; `scout_field` for a fresh gate | same single registrations, phase M/A/E | `sprayThresholdBlock`, `checkStandardSprayBlocks`, `applySprayLabelChecks`; resistance via `fieldMoaResistance` | second work order, resistance streak, annual rate accumulation | booking + scheduler | `sprayRateByProduct`, `weedResistance`, `sprayApplications` | `weedRisk` alerts, `RESISTANCE_LIMIT` | cash/expense per completed pass | `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision`; `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | source-verified |
| Recovery / rebooking | `activate_work_order` after capacity frees; `resume_work_order`; `scout_field` to clear SCOUT_REQUIRED | scheduler entries, M/A/E | `activateOperationWorkOrder` re-checks label context and resources | binds resources or refuses with enabling tool | activation/resume | order status | `paused_operator`, `needs_activation` notices | none until dispatch | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| Year boundary | clock/Night systems | scheduler + finance Night composer | `assertStateInvariants`, night sweeps | REI/plant-back day rollover in `applySprayWorkOrderCore`; **no annual-rate reset** | Night | `field.rei.untilYearIndex`, `plantBackAppliedYear` | year recap | settlement postings | `src/farmbench/engine/crop-operations.ts` (1140–1162); `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| NAV / outcome | no tool; scored at attempt end | scoring policy | `scoreFarmRun`, `computeNav`, `forcedLiquidationNav` | reads ledger balances | attempt/season | score cards | `get_nav_breakdown` | dual-basis NAV from ledger | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav` | source-verified |
| Reference profitability | `reference:year` / committed artifact, not a persona run | n/a | `scripts/check-reference-year.ts` recomputes | none here | n/a | `docs/reference/scripted-year-baseline.json` | published prose | three seed NAVs/profits | `docs/reference/scripted-year-baseline.json`; `lat.md/validity-evidence.md#Baselines` | committed-artifact |

## Trace and current findings

- **Technical support — partial (source-verified).** A legal second pass is structurally possible: scouting refreshes the gate, a different product changes the mode of action, and the scheduler/activation path re-checks labels at binding. Guard paths fail non-destructively: blocked bookings return before any violation or inventory change; `QUEUED` shortfalls do not create a chargeable order; `SAFETY_BLOCK` and `NOT_CERTIFIED` refuse activation without state mutation. No harness-crash or money-mint path was found in the label loop (source-verified).
- **Repeatability limitation — LAB-05 (Medium, source-verified).** Because `sprayRateByProduct` never resets, a second season inherits the first season's cumulative rate; `ANNUAL_RATE` becomes a run-lifetime cap. Within a single 365-day horizon this only matters for split applications, but it directly contradicts the documented "this season" semantics and breaks year-boundary durability (source-verified).
- **Economic viability — not verifiable.** No authorized fixed-seed 365-day dispatcher probe was run, so no persona-specific profit, yield, standing or penalty delta can be claimed. Generic reference profitability does not prove this persona: the committed artifact `docs/reference/scripted-year-baseline.json` records three fixed seeds as unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents in `lat.md/validity-evidence.md`), and none of those attempts is the label-lawyer strategy (**committed-artifact**, not re-executed). **runtime-probed: none.**
- **Label discipline is load-bearing but its sign cannot be established here (source-verified for the seam).** Compliance violations feed the Night inspection lottery; drift complaints debit neighbour standing and buyer terms; under-rate/streaky setup reduce efficacy and raise resistance; PHI at harvest docks grade. Whether a never-rejected spray program is *more profitable* than a reckless one over a full season is a runtime question this source-only audit must not answer.
- **Settled and durable — partial.** Cash, inventory and REI/plant-back stamps post once; the annual-rate accumulator is the one durable defect (LAB-05).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | public spray/scout/activate tools |
| Reachable | Pass | no hidden prerequisite for a second pass |
| Executed | Pass | real scheduler and completion path |
| Effective | Partial | LAB-05 annual-rate carryover; LAB-03 drift attribution |
| Observable and recoverable | Pass | block codes and enabling tools published |
| Settled and durable | Partial | LAB-05 |
| Repeatable and economical | **Not verifiable** | no authorized run; committed reference seeds unprofitable and not persona-specific |

No runtime success is claimed; source rows are **source-verified**, the reference figures are **committed-artifact**.
