# Stage 8 — Interaction with fields, herds, machines and staff

**Question:** does the tiling hire bind a real field and phase, change only that field's drainage, substitute for owned machine/operator capacity without double-counting, respect no-till/neighbour rules where relevant, and stay distinct from `till`, `combine_harvest` and `plant`?

**Verdict: Pass with drift. Field binding, isolation and labour substitution are correct; the recorded `till` order has side effects in the nuisance scan (TDI-L7), and there are two tile-installation authorities with different gates (TDI-H2 context).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Booking consumes a real `fieldId` | `hire-contractor.ts` field lookup; `contractorSpec.fieldId`; invariant `assertScheduledItems` requires `supplierId` to name a real field | source-verified | Pass |
| Phase M/A/E for the agent action | tool `phase 'M/A/E'` | source-verified | Pass |
| Only that field's drainage changes | `contractorTileInstallEffect` maps `state.fields` with `candidate.id === fieldId ? { ...candidate, drainage } : candidate` | source-verified | Pass |
| Herds untouched | no livestock write in either tiling path | source-verified | Pass |
| No owned machine wear/fuel | immediate path reports `fuelCents 0`, `wearHours 0`, `machineId null`; booked path appends no machine-bound order | source-verified | Pass |
| No operator hours / double-counted labour | `contractorOrder.operatorId = null`; labour hour map skips `operatorId === 'CONTRACTOR'` | source-verified | Pass |
| Substitutes for unavailable owned kit | the contractor order completes without a bound machine or operator | source-verified | Pass |
| No-till conservation rules respected | `tillageSystemForbids` is checked only for `service === 'till'`; tiling bypasses the tillage-system gate entirely | source-verified | Note: tiling is not a tillage system operation; the recorded order is `till` though |
| Neighbouring fields/herds respected | no neighbour write from tiling; yard-runoff routing is dormant by default (`yardRunoffTowardDitch: false`, `contained: true`) | source-verified | Pass |
| Distinct from `till` custom hire | separate service ids; `till` goes through `applyFieldOperationCompletion`, tiling through `installTile` | source-verified | Pass |
| Distinct from `combine_harvest` / `plant` | separate branches; tiling does not touch cropStand | source-verified | Pass |
| The terminal `till` order is not counted as ongoing night work | `src/farmbench/engine/community.ts#causalComplaintSignals` excludes `status !== 'cancelled' && status !== 'completed'`; the terminal status is `'complete'` (`WORK_ORDER_STATUSES`) | source-verified | **Fail — TDI-L7** |
| A booked tiling records an order at all | none in `settleDueContractorBookings` | source-verified | **Fail (record gap) — TDI-L8** |

## Full trace

1. **Field binding.** Both paths resolve the field from the caller id and write the drainage sub-record of that field only. No other field, herd, machine or worker array is touched (the immediate path also appends one completed order and a reputation record).
2. **Labour.** The contractor brings its own crew. The immediate path does not bind an owned machine or operator, consumes no owner hours, and its appended order has `machineId: null`/`operatorId: null` (the labour hour map also skips the `'CONTRACTOR'` sentinel used by other contractor branches). The booked path performs no scheduler dispatch at all.
3. **No-till and conservation.** Tiling is not routed through `tillagePolicyFor`/`tillageSystemForbids`. A no-till field can be tiled with no refusal or residue-credit consequence. That is defensible physically (tile installation is not a tillage pass) but it means the recorded `operation: 'till'` is the only link between tiling and tillage policy, and it is a label, not a settlement.
4. **Community side effect.** `causalComplaintSignals` scans `state.workOrders` for `harvest | till | mow_forage` with `status !== 'cancelled' && status !== 'completed'`. `WORK_ORDER_STATUSES` contains `'complete'`, not `'completed'`, so a terminal order counts forever. Any `till` order (including the one a tiling hire appends) permanently contributes a `noise` signal, which the Night community pass turns into a neighbour complaint. The bug is cross-cutting but the tiling hire writes the triggering record.
5. **Second authority.** `install_tile` (`src/farmbench/tools/registry/field-work.ts`, order 19, phase M/A/E) installs the same `DEFAULT_TILE_SYSTEM` at catalog cost with no crew-day pool, machine, operator or external-labour gate. It is a legitimate "own equipment" abstraction only if owning a tile plow is otherwise required; no such requirement exists.

## Stage findings

- **TDI-L7 (Low):** terminal `complete` orders count as live night work.
- **TDI-L8 (Low):** booked tiling records no work order; immediate tiling records a `till` order with no tillage settlement.
- Context for **TDI-H2:** `install_tile` is a second installation authority at a different price.
