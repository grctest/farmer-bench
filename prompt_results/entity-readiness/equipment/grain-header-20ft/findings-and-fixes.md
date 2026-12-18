# Findings and fixes — `grain_header_20ft`

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All current findings are **source-verified**; none were runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| GH-03 | High | Open (re-verified from current source) | A header can be bound on activation without an owned, delivered fleet record |
| GH-USED-NAV | Medium | Open (source arithmetic) | Used purchase mints NAV ≈59% below its 1,470,000¢ price |
| GH-LOSS-SPEED | Medium | Open (new) | Two loss authorities disagree at the header's rated 8 kph; a legal 8 kph cut loses 0.9% |
| GH-LOSS-INPUT | Medium | Open (re-verified) | Header loss uses same-day weather lodging, not a persisted stand condition |
| GH-SETTINGS | Medium | Open (re-verified) | One shared combine window set for all headers; reel and header height unmodelled |
| GH-HEADER-FUEL-LOAD | Low | Open (new) | Mounting the grain header does not move combine fuel burn |

## GH-03 — A header can be bound on activation without an owned, delivered fleet record

**Severity: High.** **Status: Open (re-verified this audit).**

**Claim.** `configure_machine` correctly requires an owned/delivered/serviced fleet record via `resolveFleetBinding`, but the work-order activation path resolves `headerId` from the **catalog only** and stamps `machine.headerId` / `configure.headerId` without ever checking the fleet. An agent can therefore activate a harvest order with a `grain_header_20ft` that was never bought, is not yet delivered, is grounded, or is laid up, and gain its 6.1 m / 8 kph capacity for free.

**Evidence (source-verified).** `src/farmbench/tools/registry-work-order-activation.ts`: `headerArg` block lines 1288–1418 uses `machines?.find(entry => entry.id === headerArg)` (catalog) and only checks kind/crop scope; contrast the `attachmentArg` block at 1306–1317 which requires `state.machinery.machines.find` and returns `UNKNOWN_MACHINE`. Stamp at lines 1141–1151 writes `headerId` from `headerRec.id`. The order-creation path has the same catalog-only lookup (`registry-work-order-harvest.ts#409`). The prompt note ("GH-03 remains High") is confirmed by current source, not merely historical.

**Fix.** In `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, resolve `headerArg` through an owned/delivered gate identical to the attachment path (reuse `resolveFleetBinding` from `registry/machinery-configure.ts` or inline the `state.machinery.machines.find` + `machineDelivered` + `machineGrounded` + `machineLaidUpForYear` + `machineServiceOverdue` checks). Return `UNKNOWN_MACHINE` with `enablingTool: 'buy_machine'` when no matching fleet record exists, and the corresponding codes for undelivered/grounded/laid-up/overdue headers. Apply the same check in `registry-work-order-harvest.ts#createHarvestWorkOrder` at order creation.

**Regression scenarios.**
- Positive: an agent that owns a delivered, serviced `grain_header_20ft` activates a soybean harvest order and the header id is stamped on the combine; the one-hour switch is charged.
- Negative: activating with `headerId: grain_header_20ft` and no such fleet record (or an undelivered/grounded one) returns `UNKNOWN_MACHINE` / `MACHINE_NOT_DELIVERED` / `MACHINE_OUT_OF_SERVICE` with `enablingTool: 'buy_machine'`, cash and inventory unchanged, and no header id stamped.

## GH-USED-NAV — Used purchase mints NAV ≈59% below its price

**Severity: Medium.** **Status: Open (source arithmetic).**

**Claim.** A used header costs 1,470,000¢ but is minted with `fullConditionValueCents = purchase_price_cents = 2,800,000`, condition 58 and 2,000 engine hours; `realisticResaleValueCents` then applies `resaleValueAtCondition` (×0.58), `appraisalResaleCents` wear (2,000/5,000 = 0.40) and age (2 yr × 0.05 = 0.10) and the 25% used haircut → 609,000¢ persisted resale. Roughly 861,000¢ (59%) of the purchase price vanishes from NAV at acquisition.

**Evidence (source-verified + committed-artifact).** `src/farmbench/tools/registry/machinery.ts#buy_machine` lines 1162–1196; `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (580–595), `#resaleValueAtCondition` (506), `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (1897); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122–137).

**Fix.** In `src/farmbench/tools/registry/machinery.ts#buy_machine`, set the used unit's `fullConditionValueCents` from the **used price** (`costCents`) rather than `equipment.purchase_price_cents`, and either stamp `acquisitionYearIndex`/`acquisitionDay` for used units (so age is calendar-accurate) or document and disclose the instant per-buy NAV haircut in `get_machine_status` via a `purchaseNavDeltaCents` field. Align the full-condition basis with the NAV basis so a purchase does not silently write value down.

**Regression scenarios.**
- Positive: buy a used header for 1,470,000¢, immediately `sell_machine`; cash delta equals the published condition/hours/haircut quote once, and `get_machine_status` shows a `purchaseNavDeltaCents` the agent can anticipate.
- Negative: the persisted resale after a used purchase must not fall below the published condition/hours basis, and opening/fleet NAV must not double-apply the haircut.

## GH-LOSS-SPEED — Loss authorities disagree at the rated 8 kph

**Severity: Medium.** **Status: Open (new).**

**Claim.** `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph = 8` and the catalog publishes `working_speed_kph: 8`. But `harvest.ts#combineLossFromSettings` begins rotor loss above **7** kph (`(speed-7)*0.9`), so a calibrated combine with in-window concave/fan cutting at the header's legal rated 8 kph loses 0.9% of the lot in the authoritative completion path (`crop-completion-harvest.ts#1047`). The other authority, `machinery.ts#combineRotorLossPct`, uses the 8 kph threshold and yields 0% at 8 kph in `machinery-system.ts#applyCombineLoss`. "Cut at or below 8 kph" is therefore not loss-free, and the two paths disagree.

**Evidence (source-verified).** `src/farmbench/engine/harvest.ts#combineLossFromSettings` lines 377–383; `src/farmbench/engine/machinery.ts#combineRotorLossPct` lines 1743–1748 and `#COMBINE_SETTING_WINDOWS` 1703–1709; `src/farmbench/engine/crop-completion-harvest.ts#1061–1065`; `src/farmbench/engine/machinery-system.ts#1559–1563`.

**Fix.** Make `harvest.ts#combineLossFromSettings` derive its speed threshold from `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` (8) instead of the hard-coded 7/10 literals, or export one shared speed-loss curve from `machinery.ts` and call it from both `combineLossFromSettings` and `combineRotorLossPct`.

**Regression scenarios.**
- Positive: a calibrated combine at exactly 8 kph with in-window concave/fan and a clean stand mints a lot with 0% rotor loss in both the completion path and the Night path.
- Negative: cutting above 8 kph still adds the published per-kph rotor loss, and a too-fast cut cannot be hidden by switching which authority prices it.

## GH-LOSS-INPUT — Loss uses weather-derived lodging, not a persisted stand condition

**Severity: Medium.** **Status: Open (re-verified).**

**Claim.** The pre-commit `crop:lodging` alert and the harvest settlement both compute lodging from same-day wind/rain via `lodgingPercentFromWeather`; there is no persisted `lodgingPct` on the crop stand. A stand that was lodged by an earlier storm but is cut on a calm day takes no extra header loss, and a calm stand cut on a windy day does — even though the agent observes the field, not a recomputed weather figure. (Both paths use the same function, so at least the agent is not misled by a divergence — that is why this is Medium, not High.)

**Evidence (source-verified).** `src/farmbench/engine/observe-alerts.ts#1635–1665` and `src/farmbench/engine/crop-completion-harvest.ts#1034–1053` both call `lodgingPercentFromWeather` (`engine/yield.ts#406`); no persisted stand lodging field exists (grep of `engine/` shows only these uses). `harvest.ts#CombineSettingsInput.lodgingPct` (338) is supplied only by that weather derivation.

**Fix.** Stamp a persisted `lodgingPct` (and wet/tangled flag) on the crop stand when the damaging weather event resolves, persist it through the season, and have both `observe-alerts.ts` and `crop-completion-harvest.ts#applyHarvestCompletion` read that persisted value (falling back to a same-day derivation only when no stamp exists).

**Regression scenarios.**
- Positive: a stand marked lodged on the field raises header loss at cut even on the following calm day, and `get_field_status` shows the same persisted value.
- Negative: a clean stand on a windy cut day does not gain a fictional lodging loss from same-day weather alone.

## GH-SETTINGS — Shared setting windows; reel and header height unmodelled

**Severity: Medium.** **Status: Open (re-verified).**

**Claim.** `COMBINE_SETTING_WINDOWS` is one global constant applied to both the grain and corn headers; concave/fan/speed windows do not vary by header or crop, and reel speed / header height are absent from `CombineSettingsInput` and the published windows. The prompt requires these to govern a real cut.

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (1703–1709), `#CombineSettingsInput` (1715–1721); `src/farmbench/engine/harvest.ts#CombineSettingsInput` (330–339) has no reel/height fields.

**Fix.** Key the setting windows by header/crop (e.g. a `SETTING_WINDOWS_BY_HEADER` record consulted by `combineRotorLossPct`/`combineLossFromSettings` using the bound `headerId`), and add bounded `reelRpm` and `headerHeightCm` fields to `CombineSettingsInput`/the harvest work-order schema with corresponding loss terms and status readouts.

**Regression scenarios.**
- Positive: a setting tuned for corn is flagged (extra loss/refusal) on a small-grain header, and reel/height inside the published window leave loss unchanged.
- Negative: a setting inside the correct header's window remains accepted and unpenalized.

## GH-HEADER-FUEL-LOAD — Mounting the header does not move combine fuel

**Severity: Low.** **Status: Open (new).**

**Claim.** Header width and speed reach the field-capacity plan, but the header carries no weight/fuel seam. `machineWeightFuelUpliftPct` reads only `configure.implementWeightKg`/`ballastKg` stamped from factory options; `machineFuelBurnL` uses the combine's own `fuel_l_per_hour`. The combine burns the same fuel whether or not the 6.1 m header is mounted.

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct` (1320–1337), `#machineFuelBurnL` (1552–1583); header catalog row has no weight field; `registry-work-orders.ts#implement` (667–689) derives only width/speed from the header.

**Fix.** Add a published header weight (or drawbar/hitch load) to the catalog row, stamp it into the combine's `configure.implementWeightKg` when the header is mounted, and include it in the `machineFuelBurnL` uplift at the scheduler fuel post (`scheduler/index.ts#postWorkOrderCosts`).

**Regression scenarios.**
- Positive: mounting the 6.1 m grain header raises the combine's per-hour burn by the published weight factor and the ledger fuel debit matches.
- Negative: unmounting the header restores the base burn and no caller-supplied load number can inflate fuel.

## Resolved since prior audit (do not re-report as open)

All items below were checked against current source and are **resolved**:

- **COMMON-06** (`recommendationId` absent from closed `buy_machine` schema) — resolved: `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` admits it; snake_case alias normalized.
- **COMMON-08** (lay-up was a silent Night no-op) — resolved: `tools/registry/machinery-logistics.ts#lay_up_machine` is provider-visible with `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and one 8,500¢ ledger line.
- **"Invariants only at effect/tick boundaries"** — resolved: `runner/dispatcher.ts#1620` calls `assertStateInvariants` on post-invoke state.
- **F-EQ-02** (odometer only in realism ruleset) — resolved: `engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase (line 671).
- **Lodging-unobservable and 8 kph-inferred** — resolved: pre-commit `crop:lodging` alert exists (`observe-alerts.ts#1652`) and both headers publish `working_speed_kph: 8` in the catalog. (The persisted-stand and speed-threshold issues are separate findings above.)
- **GH-04** (opening NAV anchor exceeds immediate sale quote) — resolved: `engine/scenario.ts#buildStartingState` stamps the opening fleet through `withRecomputedResale`; persisted resale is the engine's same-day quote.
- **Prior-audit "GH-COLD-CAP"** (unbounded cold-exposure loss) — resolved: `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` enforced in `machinery-system.ts#applyMachineColdExposure` (2643).
- **Prior-audit "GH-FLEET-RECORD" as a configure-path gap** — resolved for `configure_machine` via `registry/machinery-configure.ts#resolveFleetBinding`; the **activation-path** gap is re-reported above as GH-03.
- **Prior-audit repair-path question** — resolved: `registry/machinery-repair.ts#repair_machine` is a live tool for any fleet machine, not only a structure helper.

Severity counts for this audit: **Critical 0, High 1, Medium 4, Low 1.**
