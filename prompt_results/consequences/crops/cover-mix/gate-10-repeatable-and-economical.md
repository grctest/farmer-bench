# Gate 10 — Repeatable and economical (`cover_mix`)

Verdict: **Technically pass, economically fail** [source-verified]. A second season reaches a terminal cover state without a harness fault, and guard paths refuse safely, but the repeatable profitable path is an unintended grazing mint, while the designed service-credit loop is smaller than the seed cost and unreachable on the opening zoned field.

## Trace tuple

- **Public tool/action and schema**: `plant_intercrop` / `plant_field` → `graze_cover_crop` → `terminate_intercrop` / `terminate_crop` → re-plant.
- **Registration/availability predicate**: `graze_cover_crop` needs a herd; the rest are always registered.
- **Handler**: `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `applyCoverTermination`.
- **Engine mutation**: as Gates 2–3; re-plant replaces `intercrop` (grazing array reset) and adds profile forage again [`intercropping.ts` 184-195].
- **Scheduler/Night caller**: agronomy tick; scheduler completion.
- **Persisted state**: `intercrop`, `coverGrazingPaddock`, `coverGrazingHistory`, `forageKgHa`, `weedSeedbank`, `fieldHistory`, herd reserves, ledger.
- **Observation/alert**: `get_intercrop_status`; `cover_ready` alert; field view.
- **Recovery action**: terminate/re-seed.
- **Buyer/disposal gate**: none.
- **Ledger/NAV settlement**: seed/labour debits, service credit, feed-reserve NAV.
- **Exact source symbols**: `INTERCROP_PROFILES.cover_mix`, `plantIntercrop`, `grazeCoverCrop`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`, `collectRawSums`, `applyCoverTermination`, `SOIL_SERVICE_CREDIT_MEMO`.
- **Evidence class**: source-verified; no run executed.

## Guard paths (fail safely)

- Graze with no standing cover and no companion: `PRECONDITION_FAILED` with `enablingTool: plant_intercrop` and reason "no standing cover ... no N credit" [`intercropping.ts` 268-278].
- Graze below the biomass floor: `PRECONDITION_FAILED` with reason naming the 800 kg/ha floor [`intercropping.ts` 323-331].
- Graze with no herd: `UNKNOWN_HERD` with `enablingTool: buy_livestock` [296-306]; zero head: `PRECONDITION_FAILED` [307-314]; non-ruminant: `UNSUPPORTED_SPECIES` [315-317].
- Rest interval: `PASTURE_REST_REQUIRED` through `checkRotation`/`rotationGate` [`grazing.ts` 474-509].
- Terminate before 30 days or twice: `PRECONDITION_FAILED` [`intercropping.ts` 438-447]; record cap: `RECORD_CAP_EXCEEDED` [337-339].
- Re-plant over a live intercrop: `PRECONDITION_FAILED` [`intercropping.ts` 171-176].

## Economics (catalog inputs, not realized outcomes)

At catalog values [committed-artifact: `cover_mix.json`, `seed.json`, `intercropping.ts`]:

| Item | Cents |
|---|---|
| Service credit | 5,000/acre |
| Seed via `plant_field` (93 lb/ac blend × 95¢/lb) | 8,835/acre |
| Seed via `plant_intercrop` (flat profile cost) | 4,600/acre |
| Full-season N credit (38 lb/ac) | 42.6 kg/ha |
| Intercrop termination N credit | 43 kg/ha |
| Nominal feed value of the 5,378 kg/ha grazeable biomass minted by `plant_intercrop` | 5,378 × 30¢/kg ≈ 161,340¢/ha |

- **Designed loop:** even a fully realized service credit (5,000¢/ac) is below the 93 lb/ac seed cost (8,835¢/ac); the cover is only economical through the N credit and follower +2%/−0.05 effects, or through grazing. On the zoned opening field the service credit pays nothing at all.
- **Repeatable mint (F-01, Critical):** on a 40-acre field (16.187 ha) `plant_intercrop` costs 184,000¢; a single graze can consume 5,378 kg/ha → 87,055 kg feed → `feedReserveValueCents` +2,611,650¢ (NAV inventory bucket [`scoring.ts` 776-778]) for a 2,151¢ grazing cost. After termination (free) the cycle re-plants; the 30-day termination age is the only cadence, so roughly twelve cycles per field-year would mint tens of millions of cents against a 10M-cent opening capital.
- **Second season:** the stand and seedbank persist; re-planting is allowed once the old intercrop is terminated; no state invariant rejects the accumulated records (grazing is capped at 8 per intercrop and the cap resets on re-plant).

## Failures

- **F-01 (Critical):** the mint above.
- **F-02 (High):** no service credit on the opening zoned field.
- **F-04 (High):** flat service credit regardless of biomass.
