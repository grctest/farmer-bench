# Findings and fixes — `corn_header_8row` entity readiness audit

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change and a paired positive and negative regression scenario. All findings are **source-verified** from current files; none are runtime-probed. Prior report IDs are kept as historical leads only.

| ID | Severity | Status | Title |
|---|---|---|---|
| CH8-FLEET-RECORD | High | Open (re-verified, narrower) | A header can be bound at activation with a catalog id and no owned, delivered fleet record |
| CH8-USED-NAV | Medium | Open (re-verified) | Used purchase mints machinery NAV ~59% below the price paid |
| CH8-SETTINGS | Medium | Open (re-verified) | Setting windows are shared, not header-specific, and two loss formulas disagree at 8 kph |
| CH8-LOSS-INPUT | Medium | Open (re-verified) | Lodging/wetness loss input is generated weather, not a persisted stand condition |
| CH8-FUEL-LOAD | Low | Open | The header contributes no incremental fuel load to the combine's burn |
| CH8-INVARIANT-GROUNDED | Low | Open | `assertStateInvariants` does not check grounded/undelivered header bindings |

---

## CH8-FLEET-RECORD — header bound without an owned, delivered fleet record

**Severity:** High · **Status:** Open (re-verified; the prior finding is now narrowed to the activation path).

**Claim.** `configure_machine` was fixed: `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` (lines 46–141) requires a fleet record and refuses unknown, out-of-service, grounded, laid-up, undelivered and overdue-for-service units, and `configureMachineToolEntry` uses that binding before accepting a `headerId` (lines 288–294). But the live work-order activation path still resolves a caller-supplied `headerId` against the **catalog only**: `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` (lines 1288, 1388–1396) does `machines?.find(entry => entry.id === headerArg)` and returns `IMPLEMENT_INCOMPATIBLE` only for an unknown catalog row, never checking `state.machinery.machines` for an owned, delivered header. `resolveMachineBinding` is called from `activateOperationWorkOrder` at line 269, so the gap is on the provider-reachable activation path. By contrast the same function's `attachmentId` branch (lines 1305–1317) *does* require a fleet record. The result: a `corn_header_8row` that was never bought or not yet delivered (7-day lead) can be bound to a harvest order, and no header machine record accrues the header breakage/wear that `src/farmbench/engine/machinery-system.ts` applies only to fleet units (`isHeaderMachine`).

**Evidence.** Source-verified: `machinery-configure.ts#resolveFleetBinding`; `registry-work-order-activation.ts#resolveMachineBinding` lines 1288/1305–1317/1388–1396; caller at line 269; `registry-work-order-harvest.ts` header scope check at 399–438. Historical: prior report rated this High, "not re-verified"; this re-audit re-verified it and located the surviving path.

**Fix.** `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` — for the `headerArg !== undefined` branch, resolve through the same authority as `configure_machine`: export `resolveFleetBinding` from `machinery-configure.ts` (or extract it to a shared `machinery-binding.ts`) and call it with `label: 'headerId'` before the catalog lookup, returning `binding.code`/`binding.data` on failure. Then derive `attachmentEquipmentId`/`headerRec` from `binding.machine.equipmentId` rather than the raw arg. Keep the existing `headerCoversCrop` and `checkMachineConfigure` gates below it.

**Regression scenarios.**
- **Positive:** An owned, delivered, in-service `corn_header_8row` fleet record binds to a corn harvest order at activation and the order becomes runnable; the header's `switchHours` are charged.
- **Negative:** A catalog-only `headerId=corn_header_8row` with no fleet record, or a fleet record still inside its 7-day lead, or one that is grounded/laid-up/overdue, is refused with `MACHINE_NOT_DELIVERED` / `MACHINE_OUT_OF_SERVICE` / `MACHINE_LAID_UP` / `DUE_SERVICE` and a concrete `enablingTool`, with state unchanged.

---

## CH8-USED-NAV — used purchase mints NAV far below its price

**Severity:** Medium · **Status:** Open (re-verified arithmetic).

**Claim.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `buy_machine` mints a used header with `fullConditionValueCents = equipment.purchase_price_cents` (2,200,000c), `condition = USED_MACHINE_CONDITION` (58) and `engineHours = 2000` (lines 1162–1195), and stamps `resaleValueCents = realisticResaleValueCents(...)`. With `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (`wear = min(0.6, 2000/5000) = 0.4`, `aging = min(0.4, 2*0.05) = 0.10`, haircut `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`): `2,200,000 × 0.58 = 1,276,000`; `× (1 − 0.4 − 0.10) = 638,000`; `× 0.75 = 478,500c`. `src/farmbench/engine/scoring.ts#collectRawSums` (line 780) sums `machine.resaleValueCents` into the machinery NAV bucket, so buying a used header for 1,155,000c credits 478,500c of machinery NAV — about 59% of the cash paid vanishes from the headline NAV at acquisition. The ledger balances (equipment debit of the full 1,155,000c at lines 1250–1266), but the machinery NAV bucket does not read that account. The current comment ("used units mint at the engine's sale-quote basis from day 0") confirms this is deliberate; the defect is that the acquisition friction is invisible in NAV rather than posted as a disclosed loss line.

**Evidence.** Source-verified: `machinery.ts` (tools) lines 1162–1195 and 1250–1266; `engine/machinery.ts#realisticResaleValueCents` (580–595), `#USED_MACHINE_SALE_HAIRCUT_PCT` (1897); `engine/transaction-friction.ts#appraisalResaleCents` (122–137); `engine/scoring.ts#collectRawSums` (780–783). Historical: prior report had this as Medium/Open; current source confirms it remains.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` plus the `buy_machine` mint in `src/farmbench/tools/registry/machinery.ts` — either (a) add an acquisition-basis option so a freshly bought used unit's day-0 `resaleValueCents` equals the price paid and depreciation accrues only from subsequent wear/hours, or (b) if the 59% friction is intended, post an explicit `equipment_acquisition_discount` loss line equal to `pricePaid − realisticResaleValueCents` in the same `buy_machine` effect batch and expose it in the result data so NAV reconciles to cash. Do not simply change `USED_MACHINE_SALE_HAIRCUT_PCT`: it is also the resale quote authority.

**Regression scenarios.**
- **Positive:** Buy a used `corn_header_8row` for 1,155,000c and immediately `sell_machine`; the cash delta and NAV delta reconcile exactly once and the acquisition discount is visible in the receipt (under option (b)).
- **Negative:** The used purchase must not reduce NAV by an unexplained ~676,500c; a new-vs-used NAV comparison shows only the published condition/hours/haircut basis, and a second buy/replay mints no second asset or ledger line.

---

## CH8-SETTINGS — shared windows, no corn-header-specific settings, two disagreeing loss formulas

**Severity:** Medium · **Status:** Open (re-verified; includes the prompt's GH-01 caveat).

**Claim.** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (1703–1709) is a single constant (`concave 4–20 mm`, `fan 600–1200 rpm`, `maxGroundSpeedKph 8`) shared by every header: there is no snap-roll/head-height/reel/chains window keyed to `corn_header_8row` or to corn. Worse, two live loss authorities disagree: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` uses `src/farmbench/engine/harvest.ts#combineLossFromSettings` (354–412), whose thresholds are `concave <3 / >20`, `fan >1200 / <600 / >1300`, **speed >7 kph with `+0.9%/kph`**; while `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (1498–1598) uses `src/farmbench/engine/machinery.ts#combineRotorLossPct` (1724–1750) whose speed threshold is `>8 kph` (`+1.5%/kph`). At the header's own published 8 kph rating the live work-order path charges `(8−7)×0.9 = 0.9%` rotor loss, while the machinery-system path charges 0 — an agent cannot reconcile the two from the published windows. `hasCombineLossApplied` stamps the lot so the two paths do not double-charge, but the divergence remains materially misleading. `checkMachineConfigure` correctly refuses a combine header on a non-combine (`machinery.ts` 940–954), so the mount half of stage 4 is sound.

**Evidence.** Source-verified: `machinery.ts#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct`, `#crackedGrainDockPct`; `harvest.ts#combineLossFromSettings`, `#combineSettingsInBounds`; `crop-completion-harvest.ts` lines 1047–1065 and 1432–1433; `machinery-system.ts#applyCombineLoss` lines 1532–1564. Historical: prior report GH-01 "fixed setting windows, no corn-header-specific settings" — re-verified.

**Fix.** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` — make it a per-crop/per-header table keyed by `headerId`/`cropId` (e.g. a `corn_header_8row` entry with snap-roll gap, head height and concave/fan bands), expose a `settingsWindowFor(headerId, cropId)` resolver, and read it from persisted `machine.combineSettings` in both `combineRotorLossPct` and `combineLossFromSettings`. Optionally collapse the two formulas into one authority (`combineLossFromSettings`) and have `applyCombineLoss` call it, keeping the `hasCombineLossApplied` single-writer stamp.

**Regression scenarios.**
- **Positive:** A corn header in its published corn window at 8 kph takes no settings loss on a calibrated combine, and an out-of-window concave/fan takes a measurable integer-bushel loss on the lot.
- **Negative:** In-window settings stay accepted for both corn and grain headers (no false refusal), and a caller-supplied uncalibrated setting cannot be settled as calibrated because settlement reads `machine.combineSettings` plus the stamped order settings, not the caller's grade label.

---

## CH8-LOSS-INPUT — weather-derived rather than a persisted stand condition

**Severity:** Medium · **Status:** Open (re-verified; the prompt's GH-03 caveat).

**Claim.** The condition model is live but its inputs are regenerated at settlement, not read from the stand the agent observed. `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` computes `lodgingPct = lodgingPercentFromWeather({ windMs, precipMm, cropId, stage: 'mature', nitrogenKgHa })` from `dailyWeather(seed, completedClock.day)` at lines 1032–1043 and passes it into `combineLossFromSettings` (1047–1059); `stoneDockage` comes from `field.stoneLoad` at 1078. `src/farmbench/engine/machinery-system.ts#applyMachineWear` and `#applyMachineColdExposure` also derive `weatherWearMultiplier`/temperature from `weatherForRunDay`. `buildObservation` publishes a pre-commit `crop:lodging` alert from the same weather helper (`src/farmbench/engine/observe-alerts.ts` 1635–1665), so the agent can see the risk, but there is no persisted `standConditionPct`/`wetness` seam tying the alert to what settlement charges; a later weather draw can change the charged loss on an already-stamped stand.

**Evidence.** Source-verified: `crop-completion-harvest.ts` lines 1032–1078; `harvest.ts#combineLossFromSettings` `lodgingPct` branch (396–403); `observe-alerts.ts` 1635–1665; `engine/yield.ts#lodgingPercentFromWeather`. Historical: prior GH-03 — re-verified.

**Fix.** `src/farmbench/engine/harvest.ts#combineLossFromSettings` plus `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` — stamp a persisted per-field/per-stand `lodgingPct` and `wetnessPct` at the Night/agronomy pass (or at work-order booking) and have settlement read that persisted value first, using generated weather only as a fallback for legacy stands with no stamp. Make the `crop:lodging` alert read the same persisted field so observation and settlement share one authority.

**Regression scenarios.**
- **Positive:** A persisted lodged stand raises integer bushel loss on the harvested lot and a clean stand does not; the pre-commit alert names the same persisted percentage settlement uses.
- **Negative:** A later day's weather must not rewrite an already-settled lot — re-running settlement with different weather but the same persisted stand yields the same `combineLossApplied` lot quantity and value.

---

## CH8-FUEL-LOAD — no incremental fuel for the mounted header

**Severity:** Low · **Status:** Open.

**Claim.** `src/farmbench/engine/machinery-system.ts#fuelRateLPerHour` (766–786) reads only the bound machine's catalog `fuel_l_per_hour` or a kind fallback; the `corn_header_8row` catalog row has `fuel_l_per_hour: null`, and `machineWeightFuelUpliftPct` (machinery-system.ts 1002–1018) reads only `configure.implementWeightKg`/`ballastKg`. No header width, weight or power-take-off load reaches `machineFuelBurnL`. The combine's own catalog rate may already embed a nominal header, but a wide 6.1 m header and a narrow one burn identically, so the "combine-plus-header load" claim is only partially true.

**Evidence.** Source-verified: `machinery-system.ts#fuelRateLPerHour`, `#machineFuelBurnL` caller at 404–408; `machinery.ts#machineFuelBurnL` (1552–1583); `catalog/data/equipment.json` `corn_header_8row.fuel_l_per_hour = null`.

**Fix.** `src/farmbench/engine/machinery-system.ts#fuelRateLPerHour` — add an explicit `headerLoadUpliftPct` derived from the bound header's catalog `working_width_m` (e.g. `(widthM − 4.5) × 0.02`, clamped) and pass it into the existing `machineFuelBurnL` uplift argument; publish the basis in the work-order result so the operator sees it.

**Regression scenarios.**
- **Positive:** The same combine harvesting with the 6.1 m corn header burns more per hour than with no header, and the ledger fuel debit matches `machineFuelBurnL`.
- **Negative:** A caller cannot inflate burn by passing a header width label; the uplift is derived from the catalog row of an owned, delivered header only.

---

## CH8-INVARIANT-GROUNDED — invariants do not guard header bindings

**Severity:** Low · **Status:** Open.

**Claim.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (work-order loop 925–969) checks that an order's `machineId` exists, that an active/reserved order binds a machine and operator, and that duplicate ids/finite resale are rejected, but it does not refuse an active/reserved order whose machine is `outOfService === true` with a future `readyTick`, nor one whose `headerId`/`effectData.headerId` names an unowned or undelivered header. Runtime gates (`resolveFleetBinding`, `scheduler/capacity.ts#machineGrounded`, `machine-capability.ts`) stop these paths before they happen, so this is a defense-in-depth gap, not a currently exploitable mint. Dispatcher post-invoke invariants do run (`src/farmbench/runner/dispatcher.ts:1620`).

**Evidence.** Source-verified: `invariants.ts` 933–961 and 1356–1376; `dispatcher.ts:1620`; `scheduler/capacity.ts#machineGrounded` readers.

**Fix.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — in the work-order loop, reject `(status === 'active' || status === 'reserved') && machine.outOfService === true && (machine.readyTick ?? 0) > clock.ticks`, and reject an `effectData.headerId` that has no matching owned, delivered fleet record (carried from the activation stamp). Keep the check state-derived so a repair that clears `outOfService` immediately restores validity.

**Regression scenarios.**
- **Positive:** A normal bound header order survives `assertStateInvariants` and the dispatcher commit.
- **Negative:** An injected state with a grounded header machine still bound to an active order, or a sold header id in `effectData`, is rejected with a specific `TypeError` before cash or inventory moves.

---

## Resolved since prior audit (do not re-report as open)

All below are **source-verified** in current files; historical prior-report claims are superseded.

| Prior claim | Current resolution | Source |
|---|---|---|
| COMMON-06 — `recommendationId` absent from closed `buy_machine` schema | `fallbackArgKeysFor` admits it with snake_case alias normalization | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` 1365–1375 |
| COMMON-08 — lay-up a silent Night no-op | `lay_up_machine` is provider-visible with `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and one 8,500c ledger line | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` 1517–1703 |
| Invariants only at effect/tick boundaries | Post-invoke state is checked from the dispatcher | `src/farmbench/runner/dispatcher.ts:1620`; `engine/tick.ts#runTick` 116–118 |
| F-EQ-02 — odometer live only in realism ruleset | `applyMachineOdometer` runs unconditionally on every phase in every ruleset | `src/farmbench/engine/machinery-system.ts` (odometer night pass) |
| Lodging unobservable; 8 kph only inferred | Pre-commit `crop:lodging` alert; catalog publishes `working_speed_kph: 8` | `observe-alerts.ts` 1635–1665; `catalog/data/equipment.json` 818 |
| GH-04 — opening NAV anchor exceeds immediate sale quote | Opening fleet stamped through `withRecomputedResale`; invariant confirms persisted resale ≤ catalog anchor | `src/farmbench/engine/scenario.ts` 587–639 |
| CH8-COLD-CAP — no annual cap on cold-exposure loss | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` enforced per machine-year | `machinery.ts:1609`; `machinery-system.ts#applyMachineColdExposure` 2639–2643 |
| CH8-FLEET-RECORD (configure half) — bare attachment id accepted | `configure_machine` now routes headers through `resolveFleetBinding` | `machinery-configure.ts` 46–141, 288–294 |
