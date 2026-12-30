# Stage 3 — Grazing

## Scope

`graze_cover_crop` (`M/A/E`) with `fieldId`/`field_id`, `herdId`/`herd_id`, integer `days` 1–30;
requires an existing herd and a ruminant species. Trace the 21-day rest, residual/forage floor,
`checkRotation`, `grazePaddock`, feed-reserve credit, manure return, labor cost and record cap.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed (registry) | one entry, order 152, domain `field_work`, phase `M/A/E`, `available: state => state.livestock.length > 0`, `prerequisite: 'livestock'` | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` | source-verified |
| Exposed (schema) | generated closed field_work schema admits `fieldId`/`field_id`, `herdId`/`herd_id`, `days`; `days` is a numeric arg; handler enforces integer 1..30 | `src/farmbench/tools/registry.ts#validationSchemaFor`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |
| Reachable (availability) | `availableToolsForState` gates on `hasDomain(state,'livestock')` (true when `livestock.length > 0`) and `state.livestock.length > 0`; opening `H-001` is a `layer` flock, so the tool is **offered but always rejects** `UNSUPPORTED_SPECIES` until a ruminant is bought | `src/farmbench/engine/active-domains.ts#activeDomains`; `src/farmbench/engine/intercropping.ts#RUMINANT_SPECIES` | source-verified |
| Reachable (standing cover) | field must have an active intercrop (or a `cover_mix` `cropStand`), `available > 800 kg/ha`, integer days 1..30, ≥21 days since the last graze record, herd present and head ≥ 1, ruminant species | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `#MIN_COVER_FORAGE_KG_HA` | source-verified |
| Executed (validation/normalization) | rejects `days` non-integer/out-of-range with `VALIDATION_ERROR`; reports `UNKNOWN_HERD` (`enablingTool: buy_livestock`), `UNSUPPORTED_SPECIES` (handler adds `enablingTool: buy_livestock`), `PRECONDITION_FAILED` (rest/floor/empty herd), `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/tools/registry/intercropping.ts` | source-verified |
| Executed (rest) | `since = (yearIndex - last.yearIndex)*365 + day - last.day`; refuses `< PADDOCK_REST_DAYS_REQUIRED` (21) with enabling `get_intercrop_status`; `coverPaddockFor` also rest-advances the paddock for `elapsed > 0` | `src/farmbench/engine/intercropping.ts#coverPaddockFor`; `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | source-verified |
| Executed (rotation/water) | `checkRotation(paddock, { tMinC: dailyWeather(seed, clock.day).tMinC })` → `rotationGate` refuses `FENCE_DOWN`, `WATER_FROZEN` (frozen share ≥ 0.5), `PASTURE_REST_REQUIRED` | `src/farmbench/engine/grazing.ts#checkRotation`, `#rotationGate`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |
| Executed (graze engine) | `grazePaddock` takes `dailyForageKgPerAu = round(consumedKgHa*areaHa*100/(head*auPerHead*days))/100`; `demandKg = head*auPerHead*dailyForageKgPerAu*days*waterShare`; `intakeKg = min(demandKg, standingKg)`; writes `forageKgHa`, `residualCm`, `parasiteLoad`, `forageCeilingKgHa`, `restDays: 0` | `src/farmbench/engine/grazing.ts#grazePaddock`; `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY` | source-verified |
| Effective (feed credit) | `addedFeedKg = consumedKgHa * areaHa`; `herd.feedReserveKg += addedFeedKg`; `herd.feedReserveValueCents += addedFeedKg * 30`; result reports `feedValueCents` | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` | source-verified |
| Effective (manure/N) | `manureKgHa = 12 * head * days * min(1, consumedKgHa / (25*head*days))`; soil gets `manureKgHa * 0.02` N (kg/ha); herd gets `manureKgHa * areaHa` kg | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `#MANURE_KG_PER_HEAD_DAY`; `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Effective (cost) | `costCents = max(1, round(consumedKgHa * 0.4))` debited to `labor` / credited to `cash`; **not** multiplied by `areaHa` | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `pay` | source-verified |
| Scheduler/Night | no work order, no capacity hours, no machine; the companion graze is a direct mutation. Night `pastureIntake` only eats fields with `pastureAcres > 0` and can share the same `field.forageKgHa` pool | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` | source-verified |
| Persisted state/invariants | records appended to `intercrop.grazing` (or `coverGrazingHistory` for a cover_mix stand); `coverGrazingPaddock` stored; invariants cap grazing records at `MAX_GRAZING_RECORDS` (8) and check record day/forage | `src/farmbench/engine/state/invariants-extra.ts`; `src/farmbench/engine/intercropping.ts#MAX_GRAZING_RECORDS` | source-verified |
| Observation/alert | `get_intercrop_status` returns graze record, `restDays`, `parasiteLoad`; alerts include the graze-floor message urging "wait for regrowth" | `src/farmbench/engine/intercropping.ts#intercropAlerts` | source-verified |
| Ledger/NAV | only the labor expense posts to the ledger; feed credit raises `feedReserveValueCents`, which `collectRawSums` adds to the `inventory` NAV bucket; no expense or revenue offsets the foraged feed | `src/farmbench/engine/scoring.ts#collectRawSums` (line ~858); `src/farmbench/engine/livestock.ts#updateLivestock` | source-verified |
| Durable | on consumption, `advanceHerdForTick` → `updateLivestock` reduces `feedReserveKg` and `feedReserveValueCents` proportionally without a cash/ledger entry | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock.ts#updateLivestock` | source-verified |
| Repeatable | after a graze, `coverPaddockFor` calls `restPaddockGrowth` with `rainMm: 0` and `nitrogenKgHa: 0` → `paddockGrowthKgHa` returns 0, so **no forage regrows** even after 21+ days | `src/farmbench/engine/intercropping.ts#coverPaddockFor`; `src/farmbench/engine/grazing.ts#restPaddockGrowth`, `#paddockGrowthKgHa` | source-verified |

## Source-derived arithmetic (source-verified, NOT runtime)

40-acre opening field (`16.187 ha`), clover (2400 kg/ha), 10 beef cows, `days = 30`:

- `consumedKgHa = min(2400 - 800, 25*10*30) = 1600` kg/ha taken by the *field*, so
  actual removal = `1600 × 16.187 = 25,899.9 kg`.
- `feedReserveKg += 25,899.9`; `feedReserveValueCents += 776,997 c (~$7,770)`.
- Herd intake = `10 × 12 kg/day × 30 = 3,600 kg`; `22,300 kg` (~$6,690) of un-needed reserve
  remains as NAV.
- Labor cost = `round(1600 × 0.4) = 640 c ($6.40)` — the same for a 4-acre or a 400-acre field.
- Herd `manureKg += 12 * 10 * 30 * 16.187 = 58,274 kg`, versus actual beef manure
  `10 × 25 kg/day × 30 = 7,500 kg` (a 7.8× overstatement).
- Soil N from grazing = `3,600 × 0.02 = 72 kg N/ha` (true value given the actual 3,600 kg/ha, but
  it should be the ~0.46 t/ha actually deposited).

## Gate result

**Not functional for the repeatable graze loop; Critical for settlement.**

- Exposed/reachable/executed: pass (once a ruminant herd is bought).
- Effective/observable: partial — the state changes and reads publish it, but the credits are
  mis-scaled.
- Repeatable and economical: fail — F-60-03 (no regrowth) and F-60-01 (NAV mint) mean a second
  productive graze and honest economics are impossible.

## Findings touched

- **F-60-01 (Critical)** — unit conflation and NAV mint in `grazeCoverCrop` (detail in
  `findings-and-fixes.md`).
- **F-60-03 (High)** — `coverPaddockFor` passes zero rain/N to `restPaddockGrowth`, so regrowth is
  always zero and the alert's "wait for regrowth" is impossible.
- **F-60-06 (High)** — a `cover_mix` stand's `forageKgHa` is overwritten by
  `createAgronomySystem` from `coverMixBiomassKgHa` each tick after a graze (the graze depletion is
  undone while the feed credit persists).
- **F-60-11 (Low)** — `dailyWeather(seed, clock.day)` ignores `yearIndex`/climate regime for the
  rotation gate.
- **F-60-07 (Medium)** — the alert omits `graze_cover_crop`, and the availability predicate admits
  a non-ruminant opening flock.

