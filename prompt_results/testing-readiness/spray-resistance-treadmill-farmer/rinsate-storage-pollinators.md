# Rinsate disposal, contamination, storage and pollinators

Source of intent: `lat.md/compliance-trade.md` (Sprayer hygiene, Records and logbooks), `lat.md/environmental-systems.md` (Worker safety), `lat.md/crop-operations.md` (spray cleanup).

All values below were `pure-probe`d through the exported engine helpers, plus `runtime-probed` via the `manage_sprayer` tool surface where noted.

## Rinsate disposal

`src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`:

| Path | Cost | Fine / detection | Notes |
|---|---|---|---|
| `legal` | `RINSATE_DISPOSAL_COST_CENTS` = 1,500 c | none | recorded in `hygiene.rinsate` |
| `illegal` | 0 c base | seeded 25% roll (`RINSATE_DETECTION_PROBABILITY`), fine `ILLEGAL_RINSATE_FINE_CENTS` = 25,000 c | on miss returns `RINSATE_DISPOSED` with `detected: false`; on hit returns `RINSATE_ILLEGAL` + fine |
| `illegal` with the same-day reservoir already holding it | `ALREADY_CONTAINED` | none | idempotency guard |

Measured (`seed 1`, day 2): illegal disposal on a fresh day recorded `detected = false` (seeded roll); legal disposal cost 1,500 c and appended a record. Records are capped at `MAX_RINSATE_RECORDS` = 24.

## Contamination

`recordContamination` (`sprayer-hygiene.ts`):

- 45% seeded roll per call (`bernoulli(0.45, ...)`).
- When it hits, adds 0.06–0.14 (uniform × 0.08 + 0.06) to both `contaminationByField[fieldId]` and `contaminationByMachine[machineId]`.
- Capped at `CONTAMINATION_EFFICACY_CAP` = 0.2.
- Measured day 2: 0.118 on the field; a second pass would clamp at 0.2.
- Contamination is consumed as an efficacy multiplier by the spray path; the same contamination maps are also read by `recordContamination` guards and the observation alerts.

## Pollinator notice

- `notifyPollinators` writes a notice with `POLLINATOR_NOTICE_VALID_DAYS` = 30, capped at `MAX_POLLINATOR_NOTICES` = 12.
- `manage_sprayer` action `notify_pollinators` returns `OK`. Verified in dispatcher probe: notice stored and 30-day validity.
- `checkApplicationLabel` also emits an `INSECTICIDE_POLLINATOR` violation in standard mode (warn/priced) and a hard block in strict mode; the notice is the separate voluntary path.

## Storage shelf-life

`storageEfficacyFactor` (`sprayer-hygiene.ts`):

- Old stock degrades efficacy through `sprayEfficacyMultiplier`: while `now <= expiry` factor is 1.0; past expiry it decays linearly at `STORAGE_EFFICACY_HALF_LIFE_DAYS` = 180 until a floor of 0.5.
- It is advisory only: it never hard-blocks a spray.
- Measured: 10-day shelf stock at +30 days → 0.889; at expiry+180 → 0.5 floor.
- Storage records are priced at `PESTICIDE_STORAGE_CENTS_PER_L` = 1,200 c/L and capped at `MAX_STORAGE_RECORDS` = 24.

## Defect interaction

On the **default zoned completion path**, `applySprayWorkOrderCore` is never called, so:
- no `recordSprayResidue` / `recordContamination` write occurs (verified: `sprayerHygiene` stayed undefined on the seed-1 zoned pass),
- contamination therefore never reaches the field or machine,
- and the cleanout gate is never exercised on a sprayer that only sprays (unless the agent explicitly calls `manage_sprayer`).

The rinsate, contamination, pollinator-notice and storage helpers themselves behave as documented; the treadmill loses them because the zoned completion path skips their caller. See findings F-01 and F-02.
