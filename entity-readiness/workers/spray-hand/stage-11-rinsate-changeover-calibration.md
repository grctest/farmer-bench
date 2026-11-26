# Stage 11 — Rinsate, changeover, calibration and hygiene

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_sprayer` `src/farmbench/tools/registry/sprayer-hygiene.ts:28` with actions `register, clean, rinsate, notify, inventory, status`; fallback keys `[action, machineId, fieldId, apiaryId, productId, quantityL, shelfLifeDays, legal]` (`input-schema-fallbacks.json`) | Tool exposed; calibration is a separate machinery tool (`lat.md/engine-support.md:39-41`) | source-verified |
| Registration / availability predicate | `sprayerHygieneToolEntries` single entry; `manage_sprayer` ungated | No duplicate registration | source-verified |
| Handler | `cleanSprayer` `src/farmbench/engine/sprayer-hygiene.ts:341`; `disposeRinsate` `:408`; `notifyPollinators` `:463`; `recordContamination` `:246-286`; `changeoverReason` `:226-239`; `createSprayWorkOrder` gate `src/farmbench/tools/registry-work-orders.ts:937-951` | Real handler paths | source-verified |
| Engine mutation | `sprayEfficacyMultiplier` `sprayer-hygiene.ts:552-566`; `storageEfficacyFactor` `:569-582`; `recordSprayResidue` `src/farmbench/engine/crop-operations.ts:899-903`; `postCalibrationWaste` `src/farmbench/engine/machinery-system.ts:625-689` | Residue persists on machine; contamination debits efficacy; uncalibrated waste posts cash | source-verified |
| Scheduler / Night caller | `applySprayWorkOrder` `crop-operations.ts:867-904`; machinery-system nightly waste pass `machinery-system.ts:625-689`; `sprayerAppliedRateErrorPct` `src/farmbench/engine/calibration.ts:111` **has no live caller** (SH-11) | Over-application is priced as waste, not applied to crop rate | source-verified |
| Persisted state + invariants | hygiene seam machines/storage/contamination `sprayer-hygiene.ts`; `assertSprayerHygieneState` `src/farmbench/engine/state/invariants.ts:110` | Persists and validated | source-verified |
| Observation / alert | `manage_sprayer status`; `SPRAYER_UNCALIBRATED` notice `machinery-system.ts:679-688`; `get_equipment_status` calibration due (`scheduler.ts:638-641`) | Agent can see and correct tolerance | source-verified |
| Ledger / NAV settlement | `cleanSprayer` labour/water/disposal cost; `disposeRinsate` legal/illegal paths with detection; calibration waste `crop_protection/cash` `machinery-system.ts:660-677`; changed efficacy reaches crop quality | Real costs and quality effects | source-verified |

## Full trace

- **Public tool/action + schema.** `manage_sprayer(action='register'|'clean'|'rinsate'|'notify'|'inventory'|'status', ...)`. `spray_field` carries optional setup (`nozzleId, pressurePsi, boomHeightM, waterVolumeLPerAc`) whose `sprayerCoverageFactor` (`application-constraints.ts:861+`) affects efficacy at settlement (SH-11: coverage is setup-driven, not calibration-driven).
- **Registration/availability.** Single `manage_sprayer` entry; no shadow.
- **Handler/engine mutation.** `changeoverReason` refuses an incompatible registered machine load unless `uncleanOverride`; `recordContamination` applies a 45% seeded 0.06–0.14 efficacy debit only under override; `recordSprayResidue` persists the last product/mode on the machine; `sprayEfficacyMultiplier` multiplies stored-shelf-life and contamination factors into settled efficacy.
- **Scheduler/Night.** `applySprayWorkOrder` settles contamination; machinery-system posts an extra chemical waste charge and notice when the sprayer calibration is overdue (15% over-application + overlap waste).
- **Persisted state/invariants.** Residue and contamination survive ticks and are validated by the invariant hub.
- **Observation/alert.** `manage_sprayer status`, `SPRAYER_UNCALIBRATED` notice and equipment calibration days disclose the out-of-tolerance machine before the order binds.
- **Ledger/NAV.** Cleaning/rinsate/waste all post costs; contamination reaches crop quality; no silent cost erasure. `sprayerAppliedRateErrorPct` is an exported but unwired helper (SH-11): the applied rate on the crop is not increased by overdue calibration, only the chemical bill.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Sprayer/calibration tools exposed |
| Reachable | Pass | Requires a delivered machine, no hidden state |
| Executed | Pass | Changeover gate and settlement callers live |
| Effective | Partial | Residue/contamination real; calibration-to-applied-rate link unwired (SH-11) |
| Observable | Pass | Status and notices |
| Settled | Pass | Costs and efficacy persist |
| Repeatable | Not re-probed | — |

## Stage verdict

**Partially functional.** Changeover, rinsate, residue and storage efficacy are real and persistent; overdue calibration produces a real chemical waste bill and notice, but the advertised "uncalibrated sprayer over-applies" is only economic — the crop-facing applied rate is unchanged because `sprayerAppliedRateErrorPct` has no production caller.
