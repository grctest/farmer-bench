# Findings and fixes — irrigation-winterisation farmer

Severity-ranked from an original source re-analysis of the current tree. No runtime probes (`bun` unavailable); no live model provider used. Profit evidence is the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-50-01 | Critical | `applyBurstToField` has no caller: no `burstUntilDay` ever persisted, so the physical irrigation gate and `repair_burst_pipe` are dead. | 4, 6 |
| F-50-02 | Medium-High | `servicePivot` (the prompt's named close-out) is uniformity maintenance, not winterisation, and increases visibility to the burst check. | 3 |
| F-50-03 | Medium | Machine/operator close-out returns `QUEUED` without `winterisedPending`, work-order id/status or enabling tool. | 3 |
| F-50-04 | Medium | Dead `resolveNightEmergency` duplicate is a second price authority for the same $650 charge. | 5 |
| F-50-05 | Medium | No winterisation counterfactual/driver; $650 saving cosmetic against seed-1 loss. | 7 |
| F-50-06 | Low | `agronomy.ts.new` duplicate source file still present. | all |

---

## F-50-01 — Critical — physical burst/recovery loop is dead code

- **Evidence:** `src/farmbench/engine/water-rights.ts:646-655` defines `applyBurstToField` as the sole writer of `burstUntilDay`; a source-wide search finds no call outside its definition. The live burst branch (`agronomy-field-weather.ts:158-199`) only pushes `burstRepairs` for costing; `agronomy.ts:1267-1275` settles that cost. `pipeBurstIrrigationGate` (`water-rights.ts:694-708`) and `checkIrrigationFeasibility` (`:918-928`) are wired but never see a stamp. `repair_burst_pipe` returns `NO_IRRIGATION_NEEDED` when unstamped (`tools/registry/infrastructure.ts:378-382`).
- **Why it blocks:** the CHANGELOG claim that bursts physically gate irrigation is not true in the live season; recovery is not a playable stage and the agent sees a burst notice alongside `burstActive:false`.
- **Fix:** call `applyBurstToField(field, burst)` in `settleFieldWeatherAndSoil` when `burst.failed`, returning the stamped field into `agronomy.ts`'s `updated` object (`:806-814`); add a seed-1 assertion that irrigation is refused after the freeze and restored only after `repair_burst_pipe`.

## F-50-02 — Medium-High — prompt names the wrong close-out action

- **Evidence:** `src/farmbench/engine/water-operations.ts:282-316` shows `servicePivot` charges 6,000¢ and raises `pivotUniformityPct` only; the real close-out is `winterise_irrigation` (`tools/registry-work-orders.ts:1308-1394`). `hasIrrigationSystem` (`water-rights.ts:715+`) uses pivot uniformity as an existence signal.
- **Why it blocks:** an agent following the assigned stage-3 action pays for pivot service and still bursts; the action actively increases exposure to the burst check.
- **Fix:** correct descriptions/prompts/`lat.md/land-water.md#Water operations`; return `winterisationStanding` from `manage_water_ops action=pivot` pointing to `winterise_irrigation`.

## F-50-03 — Medium — queued close-out has no explicit status

- **Evidence:** `tools/registry-work-orders.ts:1370-1377` returns `maybeActivateCropWorkOrder(...)` data merged with `{dueDay, warnings}` only; no `winterisedPending`, `workOrderId`, `workOrderStatus` or `enablingTool: 'activate_work_order'`.
- **Why it blocks:** the agent cannot tell the close-out has not landed before day 281.
- **Fix:** return the pending flag, order ids/status and enabling tool; make both machine and no-machine branches return a uniform `winterised` boolean.

## F-50-04 — Medium — duplicate price authority

- **Evidence:** `src/farmbench/engine/labour-management.ts:18,275` uses `BURST_PIPE_REPAIR_COST_CENTS` for the `burst_pipe` night-emergency kind, but `resolveNightEmergency` has no production callers; live settlement uses `settleAgronomyCharges` (`agronomy.ts:1267-1275`).
- **Why it blocks:** a future wiring could double-charge $650.
- **Fix:** retire the `burst_pipe` kind or route it through `totalBurstRepairCostCents` as the only posting path; add a single-charge regression.

## F-50-05 — Medium — no scored payoff

- **Evidence:** `lifecycle-drivers-environmental.ts:6-12` has no winterisation lens; no winterisation driver in `scenario-library.ts`/`lifecycle-drivers.ts`; `runner/scripted.ts` never irrigates; reference seed 1 `profitCents = -470673`.
- **Why it blocks:** close-out saves at most a rounding error and has no published counterfactual.
- **Fix:** add a `winterisation_response` driver with timely vs neglected arms and a published NAV band; make the scripted driver irrigate.

## F-50-06 — Low — duplicate source file

- **Evidence:** `src/farmbench/engine/agronomy.ts.new` still exists; imports use `./agronomy.ts`.
- **Fix:** delete it and add a `*.new` guard to the architecture gate.

## Resolved since the prior audit

- Winterisation status/deadline/burst are observable: `observation.winterisation` (`observe-views.ts:1119-1137`) and `get_winterisation_status` (`registry/infrastructure.ts:335-356`). Old F-01 closed.
- Close-out tool is exposed and mutates real state with a no-machine auto-complete (`registry-work-orders.ts:1308-1394`); `winterise_irrigation` is the canonical action. Old F-02 clarified (see F-50-02) and F-03 partially closed (see F-50-03).
- Cold-snap wiring and once-per-field-year notice are live (`agronomy-field-weather.ts:158-199`). Old F-04 trigger contract is now deterministic and discoverable.
- Price authority unified on `BURST_PIPE_REPAIR_COST_CENTS`/`totalBurstRepairCostCents` (`water-rights.ts:564,636-643`; `labour-management.ts:275`), replacing the old 45,000¢ duplicate in value (though still dead code — F-50-04).
- `hasIrrigationSystem` gating and four-phase/1460-tick scoring remain intact.

## Recommended fix order

1. F-50-01 — persist the burst stamp so the gate and repair tool become reachable.
2. F-50-02, F-50-03 — correct the close-out action and make queued status explicit.
3. F-50-04 — consolidate the price authority and add a single-charge regression.
4. F-50-05 — publish a close-out-vs-neglect counterfactual.
5. F-50-06 — remove the duplicate file.
