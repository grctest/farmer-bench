# Stage 8 — Interaction with fields, herds, machines and staff

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, `grain_truck_25t`, owner only) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Partially functional.** Field identity and the no-field-effect boundary are correct; crew-day substitution for an unavailable truck/operator is not implemented at all.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 8.1 | A booking consumes a real `fieldId` | source-verified | `hire-contractor.ts` (285–288, 641–673); invariant re-checks `supplierId` against `state.fields` (`invariants-extra.ts:757-773`) |
| 8.2 | Phase `M/A/E` is enforced | source-verified | `hire-contractor.ts:205`; dispatcher (1178–1192) |
| 8.3 | The hire does not change the field's crop or soil state | source-verified | Recorded-only: `coop-system.ts#contractorBookingFieldEffect` (982–1000); immediate haul branch has no field write (`hire-contractor.ts:1211-1276`) |
| 8.4 | A billing hire cannot install tile, harvest, spray or till | source-verified | `hire-contractor.ts` (866–1210) branches on the service; `hauling` reaches none of them |
| 8.5 | Hired haul crew-days substitute for an unavailable owned truck/operator | source-verified | **No**: `hauling` is recorded-only, creates no work order the scheduler can run, and does not enter `capacityResourcesForState` (`scheduler/capacity.ts`); `haul_load` still requires a serviceable haul-capable truck (`logistics.ts:1108-1133`) and an operator for activation (1182–1228) |
| 8.6 | No double-counting of labour occurs | source-verified | Trivially true: the hire records no labour hours and no operator; it neither adds nor removes a hand from the scheduler |
| 8.7 | Livestock feed deliveries, bin drawdown and elevator receiving are touched only by the true delivery path | source-verified | The hire never calls `applyHaulWorkOrder`, `consumeInventoryQuantity` or livestock paths |
| 8.8 | The service stays distinct from `trucking`, `combine_harvest`, `tiling` and `baling` | source-verified | Distinct ids (stage 1); recorded-only set `{baling, hauling, trucking}`; combine/till/tiling have field-effect branches |
| 8.9 | The hire's synthetic completed `haul` order is not a real haul and cannot be replayed into one | source-verified | `WO-...-C` is inserted `complete` with `machineId: null`, `operatorId: null` and no `effectData` (`hire-contractor.ts:1227-1260`); `applyHaulWorkOrder` needs `effectData.kind='haul_grain'`; the scheduler only dispatches non-terminal orders |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor` with `field_id`; real path `haul_load` (truck binding), `schedule_delivery`, `settle_elevator`. |
| Registration and availability predicate | Machinery domain; `M/A/E`; external labour. |
| Handler | `hireContractorToolEntry`. |
| Engine mutation | Ledger + standing (+ inert order) immediate; `scheduled` future. |
| Scheduler/Night caller | `settleDueContractorBookings` at Night; the scheduler dispatch loop never sees the inert order. |
| Persisted state and invariants | Field must exist; booking fields validated structurally (HL-L9). |
| Observation/alert | Booking names field, week, crew-days, locked cost, `recordedOnly`, `nextEnablingTool`. |
| Ledger/NAV settlement | `contractor_expense`; no machine wear/fuel (comment in `hire-contractor.ts:1224-1226`). |
| Exact source symbols | `hireContractorToolEntry`, `contractorBookingFieldEffect`, `capacityResourcesForState`, `haulLoadGate`, `applyHaulWorkOrder`. |
| Evidence class | source-verified. |

## Detail

The hire is correctly scoped to a real field and leaves that field untouched. It also does not wear or fuel an owned machine, which is the documented intent for contractor work.

What is missing is the substitution the persona would expect. When the owned 25t truck is broken down or the owner is exhausted, a `hauling` hire adds neither a truck slot nor an operator to the scheduler; `haul_load` still refuses without a serviceable haul-capable machine. The only way to deliver grain remains the owned-truck path (or `sell_spot` with `scheduleHaul`, which also books a haul work order needing the truck). So the "hired crew" is not a crew in any engine sense; it is a ledger entry. The docs say exactly this ("recorded only"), so it is a design limitation rather than a hidden bug, but it is decisive for the economic verdict.

## Findings raised

- HL-H3 (High) — misleading capacity-shortfall hint.
- HL-M6 (Medium) — no durable record.
