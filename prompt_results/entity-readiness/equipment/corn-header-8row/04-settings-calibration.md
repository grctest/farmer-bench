# Stage 4 — Settings and calibration (concave, fan, speed, snap-roll/head height)

**Stage verdict: Partially functional** — settings are observable, persisted on the combine and charged through two live loss authorities, but the windows are shared rather than corn-header-specific and the two authorities disagree at the header's own 8 kph rating (CH8-SETTINGS, Medium, includes GH-01).

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| `COMBINE_SETTING_WINDOWS` published | Pass | `engine/machinery.ts#COMBINE_SETTING_WINDOWS` 1703–1709: concave 4–20 mm, fan 600–1200 rpm, maxGroundSpeedKph 8 | source-verified |
| Windows read from persisted config | Pass | `machinery-system.ts#applyCombineLoss` 1532–1551 merges `machine.combineSettings` with `order.effectData` fields; `crop-completion-harvest.ts` 1049–1053 merges `harvestMachine.combineSettings` with effect data | source-verified |
| Out-of-window speed/concave/fan → measured bushels | Pass | `harvest.ts#combineLossFromSettings` 354–412 (speed >7 kph `+0.9%/kph`, concave <3/>20, fan >1200/<600/>1300), `rotorLossPct` capped 25, cracked dock priced; `crop-completion-harvest.ts` 1061–1071 applies `combineQuantityFactor` and dockage to the lot | source-verified |
| Non-combine header mount rejected | Pass | `machinery.ts#checkMachineConfigure` 940–954; `application-constraints.ts#headerCompatibilityForCrop` 1444–1463 | source-verified |
| Settings observable through status tools | Pass | `configure_machine` result `hasCombineSettings`/`combineSettings` (machinery-configure.ts 827); machine status publishes `calibrationDays`/`combineSettings` | source-verified |
| Caller cannot submit uncalibrated setting as calibrated | Pass | `applyCombineLoss` requires `machine.calibrationDays || machine.combineSettings` (1515–1521), overdue combine still pays base rotor loss (1552–1563), and `hasCombineLossApplied` is the single-writer stamp (1570) | source-verified |
| Header-specific windows / one authority | **Fail (Medium)** | `COMBINE_SETTING_WINDOWS` is shared; `combineLossFromSettings` (speed >7) and `combineRotorLossPct` (speed >8) disagree; no snap-roll/head-height window keyed to `corn_header_8row` | source-verified |

## End-to-end trace

1. **Public tool / schema.** `configure_machine` accepts `combineSettings`-style fields via `input` (concave mm, fan rpm, ground speed, rotor, sieve); `registry-work-order-harvest.ts#parseHarvestSettingFields` carries per-order settings through whole-field and zoned harvest bookings; `calibrate_equipment` sets calibration clocks. **Class:** source-verified.
2. **Registration / availability.** Configure tool order 148 (machinery domain), harvest work-order tools in work-order domain; `tools/registry.ts#availableToolsForState` phase/state filters. **Class:** source-verified.
3. **Handler.** `configureMachineToolEntry.invoke` calls `checkMachineConfigure` and stamps `combineSettings` on the machine; `createHarvestWorkOrder` refusals for unknown/out-of-scope header and `mismatchOverride` acknowledgement (registry-work-order-harvest.ts 399–505). **Class:** source-verified.
4. **Engine mutation.** `crop-completion-harvest.ts#applyHarvestCompletion` computes `combineLoss` from merged persisted settings and `lodgingPct`, then mints `harvestToInventory` with `combineLossApplied: true` and integer bushels reduced by `combineQuantityFactor` (1421–1433). `machinery-system.ts#applyCombineLoss` is the Night single-writer for lots not already stamped. **Class:** source-verified.
5. **Scheduler / Night caller.** `applyCombineLoss` is called unconditionally at `machinery-system.ts:666`; harvest completion settles at order completion through the scheduler/crop-completion hook. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` finite bounds on lot quantity/value and machine resale; `combineLossApplied` is an optional boolean stamped once per lot id `L-<order.id>`. **Class:** source-verified.
7. **Observation / alert.** `COMBINE_SETTINGS_LOSS` notice (machinery-system.ts 1583–1595) reports rotor/dockage percentages; configure result echoes `combineSettings`. **Class:** source-verified.
8. **Ledger / NAV.** Loss lowers lot `valueCents`/`quantity` (graded sale prices less bushels), not a separate ledger entry; the combine's condition/hours are unaffected by settings themselves. **Class:** source-verified.

## Resolved since prior audit

- No prior resolution directly applies. The prompt's GH-01 caveat ("fixed setting windows, no corn-header-specific settings") was re-verified as still present and is reported as CH8-SETTINGS.
- The "combine settings" numeric constants were not caller-controlled in current source — this claim is resolved in favor of the engine, not a finding.

## Findings

- **CH8-SETTINGS** (Medium, Open) — shared windows, no corn-header-specific snap-roll/head-height window, and `combineLossFromSettings` vs `combineRotorLossPct` divergence (0.9% loss at the rated 8 kph in the live path vs 0 in the Night path). Fix: per-header/crop windows plus a single loss authority, keeping the single-writer stamp.

## Verdict rationale

All gates except "published, header-specific, internally consistent authoritative windows" pass. A caller cannot mint a calibrated setting out of thin air, and loss is charged as integer bushels once. Partially functional; no runtime probe performed.

Back to the [pack index](README.md).
