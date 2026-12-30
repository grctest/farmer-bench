# Verification

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree, plus a fixed-seed runtime probe.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` | yes | yes | no (module-local) | Offer generator; reached via `manageApiaryContracts` |
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | yes | yes | yes | Dispatcher for offers/inspect/accept/cancel |
| `src/farmbench/engine/bees.ts#ApiaryPollinationContract` | yes | yes | yes | Contract shape persisted in `state.apiaryContracts` |
| `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | yes | yes | yes | Reserves contracted colonies for the crop-year day |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | Night settlement + overlap accrual |
| `src/farmbench/engine/bees.ts#POLLINATION_BOOKING_FEE_SHARE` | yes | yes | yes | Re-exported from `apiary-booking-fee.ts` (0.25) |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | Flowering band is 0.5–0.7 of `gddTarget` |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | Authoritative stage (vernalization/flower-cut aware) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | Publishes `ApiaryObservation` contract fields |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | Referenced by remediation notes |

Notes:

- The prompt's `nextPollinationOffer` name is now published as an exported alias over the
  module-local `pollinationOffers` in `registry-apiary-contracts.ts`; the offer generator remains
  module-local.
- `POLLINATION_BOOKING_FEE_SHARE` lives in `src/farmbench/engine/apiary-booking-fee.ts` (value
  `0.25`) and is re-exported from `bees.ts` for engine and tool callers.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md` (§ Apiary, § Pollination booking-fee fallback) | yes |
| `lat.md/events-markets.md` (§ Contracts and futures, § Events) | yes |
| `lat.md/crops.md` (§ Crop development, § Observation and advisory views) | yes |
| `README.md` | yes |

## Runtime probe (fixed seed)

Seed `pollination-timing-probe`. Engine runtime: `buildStartingState` → `manageBees establish` →
pumpkin stand injected at day 1 (gddTarget 1100, base 10 °C) → `manageApiaryContracts offers` /
`accept_contract` → `createApiarySystem` per phase with weather-driven GDD. Field acres reduced to
1 so 1 hive fully covers `requiredHives`.

| Scenario | Offer accepted | Settlement | Overlap days | Settlement kind | `settlementCents` | Cash moved |
|---|---|---|---|---|---|---|
| Aligned (accept day 77, window 92–112) | `POLL-0-F-001-92-112` | day 112 | 15 / 15 | `delivery`, fulfilled 1 | 4,824 (feeFactor 0.65) | 0 (internal) |
| Stand fails after accept (day 95) | `POLL-0-F-001-92-112` | day 112 | 20.25 recorded | `booking`, fulfilled 0 | 1,855 (25%) | 0 (internal) |
| Day-1 projection accepted immediately | `POLL-0-F-001-182-254` | day 254 | 0 | `booking` | 1,855 | 0 (internal) |

Observations:

- The offer window is recomputed from the current stand GDD every time `offers` is read.
  On day 1 the projection used that day's cold-weather GDD rate and predicted 182–254; the actual
  stand flowered around days 90–110. Re-projection converged on the true bloom near accept time.
- `manage_bees action=offers` returns a field-less nectar-season offer (`POLL-0-60-240`) until a
  sensitive stand is planted, and a field-bound crop-timed offer once one exists.
- `accept_contract` before `startDay` succeeds; after the window starts it returns
  `POLLINATION_WINDOW_ELAPSED`.

## Evidence classes

- `source-verified` — every anchor and wiring claim above.
- `runtime-probed` — the fixed-seed settlement rows and offer behavior above.

## Implementation verification (2026-12-30)

Targeted commands run after implementing F-01..F-07 and the report's non-numbered gaps:

| Command | Result | Proves |
|---|---|---|
| `bun test tests/unit/runner/pollination-contract-timing-readiness.test.ts` | 9 pass / 0 fail | Stable offer ids, day-by-day GDD projection, `stageForStandGdd` classification, hive-move stress, paid rent-out acceptance, fee/coverage breakdown, coverage-shortfall notice, early at-risk notice, pre-flowering `pollinationPlanning` |
| `bun test tests/unit/runner/apiary-contract-tools.test.ts` | 5 pass / 0 fail | Stable fallback offer id (`POLL-0`/`POLL-1`), field-bound offer acceptance, field-less rent-out acceptance, honey suppression during a contract |
| `bun test tests/unit/w1-honey-pollination.test.ts` | 2 pass / 0 fail | Booking-fee fallback settlement and delivered settlement pass state invariants |
| `bun test tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts -t "BP-07"` | 3 pass / 0 fail | Accepted-contract countdown and at-risk settlement notice semantics |
| `bunx biome check <touched files>` | 0 errors | Formatting/lint on touched files (only pre-existing non-null-assertion warnings in tests) |

Intentional value/behavior changes recorded instead of regenerating golden hashes:

- Published offer ids: `POLL-0-60-240` → `POLL-0`, `POLL-1-60-240` → `POLL-1`, fielded offers
  `POLL-<year>-<field>-<start>-<end>` → `POLL-<year>-<field>` (legacy ids remain canonicalised by
  `pollinationOfferKey`).
- Accepting a field-less offer with no `fieldId` now creates a `direction: 'rent-out'` contract
  with the 25% booking deposit posted, rather than returning `VALIDATION_ERROR`.

Pre-existing unrelated failures observed and left untouched (see findings-and-fixes.md):
`contractors-beekeeper-pollination-contract.test.ts` BP-04 negative/BP-04b/BP-06 positive,
`tests/apiary-economics.test.ts` settlement-risk factor test, and
`tests/unit/engine/enh-apiary-deposit.test.ts` reaccept after refunded cancellation.
