# Label and hygiene gates

Docs: `lat.md/compliance-trade.md#Application label checks`, `#Sprayer hygiene and changeover`,
`lat.md/tool-domains.md#Work-order tools`, `lat.md/crops.md`.
Source: `src/farmbench/engine/application-constraints.ts`,
`src/farmbench/tools/work-order-label-checks.ts`,
`src/farmbench/engine/sprayer-hygiene.ts`,
`src/farmbench/tools/registry/sprayer-hygiene.ts`,
`src/farmbench/tools/registry-work-orders.ts`.

## One label authority

`CROP_PROTECTION_LABELS` (`application-constraints.ts:695-768`) is the engine label
table keyed by product, and `checkApplicationLabel` (`:519-`) is the single first-refusal
gate: wind, drift direction, inversion, rainfast, temperature, max rate, annual rate,
restricted-use certification, stage cutoff, labelled crop, stage window, plant-back,
pollinator, buffer, then PHI/REI when harvest/re-entry context exists.
`applicationViolationReasons` (`:1481-`) runs the same checks as a full scan.

`CROP_STAGE_LADDER` (`:794-801`), `DRIFT_MIN_WIND_MPH = 5` (`:18`),
`reiUntilTickFromHours` (`:1384`) and `resistanceFactorAfterSpray` (`:1785`) are the
published helpers the docs name; all exist in the current tree.

## Blocking policy

`src/farmbench/tools/work-order-label-checks.ts`:

- `BLOCKING_LABEL_REASONS` (`:250-257`) = PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED
  (hard blocks in every policy).
- `STRICT_BLOCKING_LABEL_REASONS` (`:265-276`) adds STAGE_CUTOFF, POLLINATOR, MAX_RATE,
  ANNUAL_RATE, RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION.
- `isBlockingLabelReason` (`:279-287`) unions them when `strict`.
- `strictLabelPolicy` (`:311-322`) returns **true by default**; `standard` requires
  `runConfig.labelPolicy === 'standard'`, which no tool or CLI sets.

**Runtime-probed** (`/tmp/opencode/rerun/p02-labels.ts`, pure functions): for all 16
taxonomy reasons that `ALL_LABEL_REASONS` covers, each was reproduced through
`applicationViolationReasons`; under strict policy 14 were `BLOCK`, and the only
non-blocking reasons were `TEMPERATURE` and `STAGE_WINDOW`.

So: the prior lead "default policy only prices wind/inversion/stage/pollinator/rate"
is **resolved** - the default now blocks those. What remains is NCC-02
(temperature/stage-window never block) and NCC-03 (stale doc).

Whole-field and zone spray creation both call the block check before any booking
(`registry-work-orders.ts:2208-2252`), returning `LABEL_VIOLATION` with per-zone
`{zoneId, reason}` blocks. A blocked order creates no work order and posts no cash.
The full-scan booking path `applySprayLabelChecks` (`:64-240`) runs only after the
block check and records every non-blocked cut as a violation for the Night inspection
lottery (NCC-01).

## Sprayer hygiene

`src/farmbench/engine/sprayer-hygiene.ts`:

- `PRODUCT_MODE` (`:17`) maps products to modes.
- `changeoverReason` (`:277-290`) refuses an incompatible incoming mode when the
  machine carries residue; `sprayChangeoverRefusal` (`:266-274`) is the coded
  projection with `enablingTool: manage_sprayer clean`; the spray create path enforces
  it unless `uncleanOverride` is set.
- `recordContamination` (`:297-337`) rolls a 45% contamination event on an override and
  caps the efficacy debit at `CONTAMINATION_EFFICACY_CAP = 0.2`.
- `cleanSprayer` (`:585-641`) charges `CLEANOUT_COST_CENTS = 4_000` and clears residue
  per machine; `disposeRinsate` (`:695-`) charges 1,500c legal disposal or a 25%
  detection roll and 25,000c fine on the illegal path, once per machine/day.
- Caps: 12 machines, 24 rinsate records, validated by
  `invariants-extra.ts#assertSprayerHygieneState`.

**Runtime-probed:** `manage_sprayer {action:'status'}` -> OK;
`manage_sprayer {action:'clean', machineId:'sprayer_pull_60ft'}` -> `NOT_FOUND` with
`enablingTool: 'manage_sprayer register'` (register first). The uncleaned-changeover
refusal itself was not driven end-to-end at runtime; source-verified.
