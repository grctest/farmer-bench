# Findings and fixes — The forage cutter/mower (`forage_cutter`)

Ranked Critical / High / Medium / Low. Every finding names the exact file/symbol to change and a paired positive and negative regression scenario. All findings are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| FG-MOWER-SETTINGS | High | Open | Mower cutting-height/conditioner consequence is unreachable and undisclosed before cutting |
| FG-FORAGE-STORAGE | Medium | Open (carried forward) | Full storage blocks bale intake, not the mow/rake order |
| FG-WINDROW-WIDTH | Low | Open | `windrowWidthM` is declared but never consumed |

---

## FG-MOWER-SETTINGS (High)

**Status:** Open. **Evidence class:** source-verified.

**Claim.** The mower calibration/settlement seam is dead from every public action and is not disclosed before acreage is cut. `MowerSettings` is declared with `cuttingHeightMm`, `conditionerEngaged` and settlement constants (`MOWER_CUTTING_HEIGHT_TARGET_MM = 70`, `TOLERANCE_MM = 20`, `MOWER_MAX_QUALITY_LOSS_PCT = 8`), and `applyCalibrationConsequences` calls `mowerCutQualityLossPct(machine.mowerSettings)` at Night to deduct windrow quality and emit `MOWER_UNCALIBRATED`. But a whole-source search finds **no writer of `machine.mowerSettings`** in `src/` (`calibrate_equipment {kind:'mower'}` only stamps `calibrationDays.mower`; `configure_machine` binds an attachment/header but does not set settings). Therefore `mowerCutQualityLossPct(undefined)` always returns 0: no public path can create a genuine tolerance breach, and the only disclosed consequence is a nightly notice after the cut whose loss is always zero. A bad setting is never shown to the agent before the machine cuts acreage.

**Source evidence.**
- `src/farmbench/engine/calibration.ts#MowerSettings` (line 98), `#MOWER_CUTTING_HEIGHT_TARGET_MM` (111), `#mowerCutQualityLossPct` (118).
- `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (line 1215, mower branch 1367–1405).
- `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (line 109; stamp at 277–284 — no `mowerSettings` write).
- `src/farmbench/engine/observe.ts#buildObservation` ( forage block 568–595 — no pre-cut mower-setting projection).

**Exact fix.**
1. `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`: accept and validate `cuttingHeightMm`, `conditionerEngaged` and `windrowWidthM` (bounded, state-derived target from `MOWER_CUTTING_HEIGHT_TARGET_MM`), and persist them to `machine.mowerSettings` for a `kind: 'mower'` calibration (or add the same write to `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`). Disclose the accepted settings in the result.
2. `src/farmbench/engine/observe.ts#buildObservation`: publish a pre-cut mower-setting readout (current height/conditioner/windrow, projected `mowerCutQualityLossPct`, and `enablingTool: 'calibrate_equipment'`) so a bad setting is visible before acreage is cut, not only as a post-cut quality loss.
3. Keep the Night deduction in `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` as the single settlement site; it becomes effective once (1) writes the seam.

**Regression scenarios.**
- **Positive:** calibrate a mower with `cuttingHeightMm: 120` (50 mm from target, 30 mm beyond tolerance) and `conditionerEngaged: false`, observe a projected quality loss of 7% (6 from height + 1 from conditioner, under the 8% cap) before any mow order; run a mow + bale and confirm the windrow/lot quality and value drop exactly that published amount once, with a `MOWER_UNCALIBRATED` notice.
- **Negative:** calibrate to target (70 mm, conditioner on) and confirm zero loss; a caller-supplied raw quality/price number or an out-of-range settings argument is refused by validation and cannot inflate forage value; re-running the same calibration id is idempotent.

---

## FG-FORAGE-STORAGE (Medium)

**Status:** Open (carried forward from the prior audit; source re-verified, not re-probed). **Evidence class:** source-verified.

**Claim.** An agent can mow and rake forage into a full store because `storageCapacityAvailable` gates bale intake in `baleForage`, while mow/rake orders carry no storage gate. Hours and fuel can be spent cutting forage that cannot be stored. The refusal is specific and non-destructive (`STORAGE_FULL` with a next-storage or `sell_forage` enabling tool, windrow left intact), so the blast radius is bounded — but the order is not blocked up front.

**Source evidence.**
- `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (line 762).
- `src/farmbench/engine/forage.ts#baleForage` capacity gate (lines 1080–1117) and `#applyForageWorkOrderCompletion` (line 1310).
- `src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout` — explicitly discloses bale/grain intake is capacity-gated while mow/rake are not.
- `src/farmbench/tools/registry-work-order-forage.ts` mow scheduling (lines 66–123) has no storage check.

**Exact fix.**
- `src/farmbench/tools/registry-work-order-forage.ts` `schedule`/mow branch: project the cut quantity (`acres × FORAGE_CROPS[crop].yieldKgHa × 0.85` scaled by stand fitness) against `storageCapacityAvailable` summed over non-depleted forage lots for the intended storage before creating the mow order; return `STORAGE_FULL` with `nextStorage`/`enablingTool: 'manage_forage'` and no work-order id when there is no headroom. Mirror the check for `rake_forage` in the follow-up branch, using the windrow's recorded `cutAcres`.
- Keep `src/farmbench/engine/forage.ts#baleForage` as the settlement-side backstop so a later store-full still leaves the windrow intact.

**Regression scenarios.**
- **Positive:** with a full barn and no alternate store, `manage_forage {operation:'mow_forage'}` returns `STORAGE_FULL`, creates no work order, and spends no fuel/operator hours; with a free bunker it schedules the cut and the later bale succeeds.
- **Negative:** a store with room accepts both mow and rake; a full store mid-season still refuses bale intake with the windrow intact and no inventory/ledger half-apply; `assertStateInvariants` holds across both failures and the retry.

---

## FG-WINDROW-WIDTH (Low)

**Status:** Open. **Evidence class:** source-verified.

**Claim.** `MowerSettings.windrowWidthM` is declared in the public engine shape and module augmentation, but no settlement or observation code reads it (`mowerCutQualityLossPct` ignores it; no other `src/` reference exists). It is a localized schema/helper drift: a provider/agent can hold a windrow-width value that changes nothing, misleading the agent about a controlled setting.

**Source evidence.**
- `src/farmbench/engine/calibration.ts#MowerSettings.windrowWidthM` (line 101) with zero consumers.

**Exact fix.**
- `src/farmbench/engine/calibration.ts#mowerCutQualityLossPct`: consume `windrowWidthM` with a published target/tolerance (e.g. a bounded deviation penalty folded into the existing 8% cap), and expose the projected value through the stage-5 pre-cut readout from FG-MOWER-SETTINGS; if the simulation deliberately does not model windrow width, remove the field from `MowerSettings` and any tool schema that advertises it instead.

**Regression scenarios.**
- **Positive:** a windrow width outside the published band lowers projected forage quality loss; a within-band width does not; the readout shows the width and its effect before cutting.
- **Negative:** a caller cannot set an arbitrary width to raise forage value; an omitted width stays neutral and preserves existing no-op behaviour.

---

## Resolved since prior audit (not open)

- **FG-COLD-CAP** — resolved: `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` and the early-return at `machinery-system.ts#applyMachineColdExposure` (line 2643) cap charged cold-exposure nights per machine-year; `machineColdExposureLossPct` still caps 8%/night.
- **FG-USED-NAV** — resolved: `buy_machine` now stamps `resaleValueCents` with `realisticResaleValueCents` at mint (machinery.ts lines 1175–1195), so the used unit's NAV does not fall after acquisition; the remaining haircut is intentional.
- **COMMON-06 / COMMON-08 / post-invoke invariants / F-EQ-02 / COMMON-03 / lead-window / CROP_SCOPE_MISMATCH** — resolved as recorded in `verification.md#Resolved since prior audit`.

Back to the [pack index](README.md).
