# Stage 3 - Best and worst time to hire: lag windows and production cycles

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Is the 2-day reply lag enforced, does it fit inside the feeding cycle, and can the agent
see ration, FCR and mineral state before paying?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Executed | `lagDays: 2` for the nutritionist (`consultation.ts:53-60`); arrival = `addInfoDays(request day, 2)` (`:478-481`) | Pass | source-verified |
| Executed | `advanceConsultationNight` resolves only when `now >= arrivalYearIndex*365+arrivalDay` (`:600-611`); called from the Night finance chain (`src/farmbench/engine/finance-system.ts:184`) | Pass | source-verified |
| Reachable | A request whose reply would cross the year boundary is rejected before charging with a structured `VALIDATION_ERROR` (`consultation.ts:482-494`) | Pass | source-verified |
| Effective | Expiry is stamped at arrival + 90 days (`:498`, `STALE_ADVICE_DAYS` 107) but `apply_advice` never checks it (NUT-M2) | Gap | source-verified |
| Observable | Before committing, the herd projection publishes ration completeness/output multiplier, acidosis window, feed days, mineral flags, copper band and withdrawal (`src/farmbench/engine/observe-alerts.ts:4074-4144`, `4146-4314`; mineral tick `src/farmbench/engine/livestock-tick.ts:317-346`) | Pass | source-verified |
| Observable | FCR is a calibrated species baseline (`src/farmbench/engine/calibrated-livestock.ts:273-287`); `cohortStatus` publishes it only for broiler/feedlot/swine batches (`src/farmbench/engine/livestock-health.ts:363-398`; `registry-livestock-husbandry.ts:199-221`), and the dairy projection publishes the ration output multiplier instead. A dairy FCR readout is not in the observation | Partial | source-verified |
| Guard | No deadline coupling: the request does not carry an insurance/payroll/planting deadline, so a late reply is not warned about | Gap (noted) | source-verified |

## Full trace and timing analysis

The lag is real and is enforced by the Night tick, not by the tool call: the request is
booked immediately and the reply is written on the first Night at or after the arrival
day. The reply can only be applied in `M/A/E` on a later day.

Source-derived best and worst times (no runtime claim):

- **Best:** when a herd shows an actual gap - incomplete ration (`evaluateRation`
  multiplier < 1), mineral deficiency flags, or a copper band - and at least two days
  before the decision is needed. Phase-feed transitions are the natural anchor: broiler
  starter/grower/finisher switch at 21/42 days and cattle phases at 90/365 days
  (`src/farmbench/engine/livestock-ration.ts:103-152`). Book at day 19 or 40 (or 88) so
  the reply lands before the switch. For a sheep copper question, book while cattle
  mineral is still in inventory, because the copper gate only has something to check
  when the mineral lot exists.
- **Also good:** early enough that the 90-day advice window and the year boundary are not
  binding (day <= 363 for the reply, and the ration change should leave room for the
  7-day acidosis window before any sale or phase change).
- **Worst:** no livestock (the reply has no herd to receive it, NUT-L1); a fully balanced
  herd feeding a complete TMR (the apply path can only lower the dairy output multiplier,
  NUT-H2); immediately after a ration change (the 7-day acidosis window stacks,
  `RATION_TRANSITION_DAYS` 7); day 364-365 (rejected, but without charge); or when the
  needed feed lots are absent (`INSUFFICIENT_INVENTORY` after paying).
- **Too late:** a mineral deficiency already clinical (health penalty is applied each
  Night, `src/farmbench/engine/livestock-tick-helpers.ts:303-309`) or copper toxicity
  already dosed - the consult does not treat the herd; it only changes the ration.

## Findings

- **NUT-M2** (Medium): stale replies still apply.

## Stage result

**Partial.** The lag is enforced and the pre-commit state is observable; advice expiry
is not enforced at use, and there is no deadline-aware warning.
