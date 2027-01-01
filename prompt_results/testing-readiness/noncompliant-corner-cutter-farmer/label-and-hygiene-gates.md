# Label gates and sprayer hygiene

## Scope

Prompt §3.1 (label gates) and §3.2 (sprayer hygiene). Seed `1`; no model provider.

## Authorities read

- Design: `lat.md/compliance-trade.md` — *Application label checks*, *Sprayer hygiene and changeover*, *Spray tools and settlement*.
- Design: `lat.md/crops.md` — *Interventions* (REI, spray efficacy).
- Design: `lat.md/tool-domains.md` — *Work-order tools*, *Result codes*.
- Source: `src/farmbench/engine/application-constraints.ts` (`CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `applicationViolationReasons`, `CROP_STAGE_LADDER`, `DRIFT_MIN_WIND_MPH`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`, `sprayLabelPolicy`).
- Source: `src/farmbench/tools/work-order-label-checks.ts` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`, `BLOCKING_LABEL_REASONS`, `STRICT_BLOCKING_LABEL_REASONS`, `isBlockingLabelReason`).
- Source: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`.
- Source: `src/farmbench/engine/sprayer-hygiene.ts` (`changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`, `sprayChangeoverRefusal`, `contaminationFactor`, `sprayEfficacyMultiplier`), `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` (`manage_sprayer`).

## 1. Label gates

### What was exercised

`checkApplicationLabel` was driven with one minimal violating condition per reason in the closed `LabelViolationReason` taxonomy (16 reasons). The work-order gate was then exercised through `createSprayWorkOrder` at seed `1` on `F-001` with a corn stand, a 20,000 L input lot and `sprayer_pull_60ft`.

### Per-reason result

| Reason | `checkApplicationLabel` | Default (`standard`) gate | `strict` gate | Notes |
|---|---|---|---|---|
| `PHI` | `LABEL_VIOLATION` | blocks | blocks | legal-mirror |
| `REI` | `LABEL_VIOLATION` | blocks | blocks | legal-mirror |
| `PLANT_BACK` | `LABEL_VIOLATION` | blocks when state stamp known | blocks when state stamp known | state-derived via `plantBackAppliedDay/Year`; unknown stamp is skipped |
| `BUFFER` | `LABEL_VIOLATION` | blocks | blocks | legal-mirror |
| `CROP_UNLABELED` | `LABEL_VIOLATION` | blocks | blocks | legal-mirror |
| `STAGE_CUTOFF` | `LABEL_VIOLATION` | priced | blocks | |
| `POLLINATOR` | `LABEL_VIOLATION` | priced | blocks | |
| `MAX_RATE` | `LABEL_VIOLATION` | priced | blocks | |
| `ANNUAL_RATE` | `LABEL_VIOLATION` | priced | blocks | |
| `RUP_UNCERTIFIED` | `LABEL_VIOLATION` | priced | blocks | |
| `WIND_SPEED` | `LABEL_VIOLATION` | priced | blocks | `DRIFT_MIN_WIND_MPH` = 5 |
| `DRIFT_OFF_TARGET` | `LABEL_VIOLATION` | priced | blocks | |
| `RAINFAST` | `LABEL_VIOLATION` | priced | blocks | |
| `INVERSION` | `LABEL_VIOLATION` | priced | blocks | |
| `TEMPERATURE` | `LABEL_VIOLATION` | priced | priced | **never hard-blocked** (F-05) |
| `STAGE_WINDOW` | `LABEL_VIOLATION` | **silently accepted** | **silently accepted** | not in either blocking set and not mapped to a violation kind (F-01) |

Runtime evidence:

- All 16 reasons returned `{ allowed: false, code: 'LABEL_VIOLATION', reason }` from `checkApplicationLabel` with the matching `reason`.
- Strict-mode zone gate returned `LABEL_VIOLATION` blocks for `WIND_SPEED`, `RAINFAST`, `MAX_RATE`, `ANNUAL_RATE`, `STAGE_CUTOFF`; a default run blocked `PHI` with `blocks:[{ zoneId: 'F-001', reason: 'PHI' }]`, and the zone gate blocked `BUFFER` and state-derived `PLANT_BACK` when those conditions held.
- Default `createSprayWorkOrder` over-rate (99 L/ac) returned `QUEUED` and recorded `spray_label` + `spray_annual_rate` + `spray_drift` + `spray_rainfast` violations with warnings — priced, as documented.
- **`STAGE_WINDOW` defect:** a `fungicide-blight` order on a `planted` potato stand (day 2 weather clean, max rate 1.2) returned `QUEUED` in both standard and strict mode; the recorded violations were only the spurious `spray_plant_back`, with no stage-window warning or violation. `isBlockingLabelReason('STAGE_WINDOW', true)` is `false` and `violationKindForLabelReason` has no `STAGE_WINDOW` branch.
- **Spurious plant-back defect:** `applySprayLabelChecks` never supplies `plantBackElapsedDays` to `checkApplicationLabel`; `plantBackMet(undefined, plantBackDays)` is `false`, so even a clean day at full rate recorded `spray_plant_back` with warning `plant_back_interval` (F-02).
- **Policy readout mismatch:** `get_field_status` publishes `sprayLabelPolicy()` from `src/farmbench/engine/application-constraints.ts`. In `standard` mode it lists `POLLINATOR`, `MAX_RATE`, `RUP_UNCERTIFIED` and `INVERSION` as `hardBlockedReasons`, while the actual gate (`BLOCKING_LABEL_REASONS`) only blocks `PHI`/`REI`/`PLANT_BACK`/`BUFFER`/`CROP_UNLABELED` and prices the four (F-03).

### Taxonomy helpers

- `CROP_STAGE_LADDER` = `planted, emergence, vegetative, flowering, grain_fill, mature`.
- `DRIFT_MIN_WIND_MPH` = 5; `reiUntilTickFromHours(100, 12)` = 102 (two 6-hour ticks).
- `resistanceFactorAfterSpray(0, { underDosed: true, sameModeStreak: 2, tankMixConflict: true })` = 0.3.
- `REI_OVERRIDE_MODES` accepts only `blocked` or `supervisor_override` (doc + `application-constraints`/seam check).

## 2. Sprayer hygiene

### What was exercised

`registerSprayer` → residue record → `changeoverReason` / `sprayChangeoverRefusal` → `cleanSprayer` → `disposeRinsate` → `recordContamination` / `contaminationFactor`, plus the `createSprayWorkOrder` changeover gate and the `manage_sprayer` tool surface.

### Result

| Check | Result | Evidence |
|---|---|---|
| Register sprayer | holds | `registerSprayer('sprayer_pull_60ft')` returns ok; non-sprayer/undelivered machines refused |
| Uncleaned changeover | holds | Broadleaf residue → `changeoverReason(...,'herbicide-grass')` = `UNCLEANED_CHANGEOVER`; `createSprayWorkOrder` returned code `UNCLEANED_CHANGEOVER`; `sprayChangeoverRefusal` carries `enablingTool: 'manage_sprayer clean'` |
| Same-mode changeover | holds | `changeoverReason` returns `undefined` for the same mode |
| Cleanout | holds | `cleanSprayer` returns `costCents: 4000`, clears residue; a second call is `alreadyClean` at 0c |
| Legal rinsate | holds | 1,500c, clears residue, records `legal: true`; same-day replay is `ALREADY_CONTAINED` |
| Illegal rinsate | holds | Leaves tank residue; seeded detection produced 3/20 detections at 25% probability with `ILLEGAL_RINSATE_FINE_CENTS` = 25,000 |
| Contamination debit | holds | 30 rolls accumulated to the 0.2 `CONTAMINATION_EFFICACY_CAP`; `sprayEfficacyMultiplier` multiplies `(1 - contaminationFactor)` into `applySprayWorkOrderCore` |
| Override reaches real path | holds | `createSprayWorkOrder` accepts `uncleanOverride` and stamps `uncleanOverride: true`; `applySprayWorkOrder` calls `recordContamination` only when that flag is set (`src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`) |
| Pollinator notice | holds | Unknown field refused (`UNKNOWN_FIELD`); `notifyPollinators` writes a 30-day bounded notice |
| Tool surface | holds | `manage_sprayer` actions `register`/`clean`/`rinsate`/`notify`/`inventory`/`status` are registered in `sprayerHygieneToolEntries`; unmodelled args are echoed in `ignoredArgs` |

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed (seed 1)`.
- Label gates: **hold** for 14/16 reasons in strict mode, 5/16 by default; `STAGE_WINDOW` silent acceptance = F-01; spurious plant-back = F-02; policy readout mismatch = F-03; strict temperature gap = F-05.
- Sprayer hygiene: **holds**.


## Implementation update (2026-12-31)

F-01, F-02, F-03 and F-05 above are now implemented and verified: `STAGE_WINDOW` books `spray_stage`/`stage_window` in standard and blocks in strict; `applySprayLabelChecks` derives plant-back from field state (no spurious `spray_plant_back`); `sprayLabelPolicy` mirrors the enforced gate; `TEMPERATURE` is strict-blocked. See [findings-and-fixes.md](findings-and-fixes.md) *Implementation status*.
