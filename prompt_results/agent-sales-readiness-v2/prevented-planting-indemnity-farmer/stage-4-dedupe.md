# Stage 4 - Dedupe

Question: does `preventedPlantingClaimKey` allow one indemnity per policy, event and year
across a multi-day event?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Claim identity | `preventedPlantingClaimKey(policyId, eventId, yearIndex)` | `pp_claim:<policy>:<event>:<year>` | `src/farmbench/engine/insurance-engine.ts:438` | source-verified |
| Filing guard | `claim_prevented_planting` | refuses `ALREADY_FILED` if the scheduled id exists or `funds[claimKey] > 0` | `src/farmbench/tools/registry/insurance.ts:697` | source-verified |
| Claim stamp | same handler | writes `funds[claimKey] = 1` when the item is scheduled | `src/farmbench/tools/registry/insurance.ts:721` | source-verified |
| Item id | same handler | `PP-<policy>-<event>-<year>-<day>` | `src/farmbench/tools/registry/insurance.ts:691` | source-verified |
| Per-pass dedupe | `preventedPlantingDedupeKey` | strips the trailing day/year from the item id | `src/farmbench/engine/insurance-engine.ts:398` | source-verified |
| Persisted paid marker | `preventedPlantingPaidKey` | `pp_paid:<policy>-<event>-<year>`, stamped with the posting | `src/farmbench/engine/insurance-engine.ts:425` | source-verified |
| Settlement | `settleDuePreventedPlanting` | in-pass set + persisted marker; duplicate is dropped with a notice | `src/farmbench/engine/insurance-engine.ts:447` | source-verified |
| Night caller | `settlementSweepsNight` | first sweep | `src/farmbench/engine/finance/lending-night.ts:126` | source-verified |

## What works

- A replay or crafted duplicate for the same policy/event/year cannot pay twice: the filing path
  stamps the claim key and settlement checks a persisted `pp_paid:` marker.
- A multi-day event does not pay on every day: the identity omits the filing day.
- Duplicate settlement is observable (`PREVENTED_PLANTING_DUPLICATE` notice).

## What is broken or missing

- **The dedupe unit is per event, not per policy-year.** Two different eligible events in the
  same year (e.g. `flood` and `drought`) produce different claim keys and each pays a full
  indemnity on the same acres. RMA prevented planting is a per-crop-year coverage, so this is
  stacking.
- The paid marker uses a different encoding (raw `-` join) from the filing claim key
  (`encodeURIComponent` segments). They agree only while ids contain no separator collisions; a
  single identity function would be safer.

## Fixes

- Key prevented-planting payment by `policyId + yearIndex` (or track claimed acres per policy
  year and cap the total at filed/insured acres) so a second event cannot re-pay the same acres.
- Build the paid marker from `preventedPlantingClaimKey` directly.
