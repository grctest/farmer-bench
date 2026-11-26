# Findings and fixes — beekeeper pollination contract

Ranked from current `src/` only. Every finding is **source-verified**; no runtime probe was run. Fix locations name the current owner of each symbol. Each finding carries a positive regression (fix holds) and a negative regression (old defect reproduced) scenario.

## Summary

| ID | Severity | Finding | Stages |
|---|---|---|---|
| BP-01 | **Critical** | In-bloom / calendar-season accept writes `acceptedDay >= startDay`; `assertApiaryContracts` throws at next validated (Night) tick → harness fault | 4, 8, 13 |
| BP-02 | **High** | Rented colonies are excluded from `effectiveHives`, so the contracted field gets no pollination benefit; the service does not change crop yield | 2, 7, 12 |
| BP-03 | **High** | Fee posts as **cash revenue** to the farm (`debit cash` / `credit livestock_sales`) — buyer-side pollination is inverted | 6, 10, 12 |
| BP-04 | **Medium** | `settlementRisk` is advisory-only: never persisted on the contract and never consumed by settlement | 4, 10 |
| BP-05 | **Medium** | No cancellation/release action; colonies free only when status flips at `endDay`; all failure codes are generic `VALIDATION_ERROR` | 8 |
| BP-06 | **Medium** | `requiredHivesPerAcre` never sizes the contract; offers expose no acres/requiredHives; full fee ignores coverage shortfall | 7, 2 |
| BP-07 | **Medium** | Pre-bloom calendar offers target `yearIndex + 1`, which never settles inside a single 365-day run | 3, 12, 13 |
| BP-08 | **Medium** | Discovery/reputation gaps: neighbour `kind`/name not in observation, no pollination opportunity, no `COUNTERPARTY.beekeeper`, contract moves no standing/reputation | 1, 11 |
| BP-09 | **Low** | Offer ID recomputed from live GDD/weather at accept → stale-offer race with generic rejection | 3, 5 |
| BP-10 | **Low** | Symbol-location drift: `pollinationOffers` is a private helper in the tool file, not `engine/bees.ts` as the prompt's §4 assumes | 3 |

---

## BP-01 — Critical — in-bloom accept corrupts state and crashes the next Night

- **Evidence (source-verified):** `pollinationOffers` sets `startDay = state.clock.day + (startOffset > 0 ? startOffset : -7)` at `tools/livestock/registry-apiary-contracts.ts:84-86`. When a stand is already flowering (GDD ≥ 0.5 target; `engine/phenology.ts:280-292`), `startOffset <= 0`, so `startDay = today - 7`. Calendar fallback uses `startDay = 60` (`:115`) while `calendarBloom` requires `today >= 60` (`:117-122`), so an in-season calendar accept has `acceptedDay >= 60 = startDay`. The handler writes `acceptedDay = state.clock.day` (`registry-apiary-contracts.ts:292`) and the same-year window, violating `assertApiaryContracts`' `acceptedYearIndex === yearIndex && acceptedDay >= startDay` throw (`engine/state/invariants-livestock.ts:441-447`). The dispatcher commits tool state without an invariant check (`runner/dispatcher.ts:1439-1459`); `endPhase` validates at Night (`engine/facade.ts:305-311`) and `runTick` validates (`engine/tick.ts:102-104`), so the next Night throws `TypeError`.
- **Fix:** in `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts#accept_contract`, reject any offer whose computed `startDay <= state.clock.day` with a specific `POLLINATION_WINDOW_ELAPSED` code and the fresh `offerId`/`startDay`; never emit an in-bloom offer from `pollinationOffers` (line 93-109) for acceptance — label it `observationOnly`. Alternatively clamp `startDay` to `acceptedDay + 1` and update the offer ID, but the reject path is safer. Add the same guard to `engine/state/invariants-livestock.ts#assertApiaryContracts` only as a backstop.
- **Positive regression:** seed with a live colony and a pumpkin stand at flowering; `offers` shows an in-bloom offer; `accept_contract` returns a structured rejection; the following `end_phase` to Night completes with `assertStateInvariants` green.
- **Negative regression:** current source — accept an in-bloom offer; the contract commits with `acceptedDay >= startDay`; the next Night `endPhase` throws `pollination contract … is invalid` (verify with `validateAlways` or Night transition).

## BP-02 — High — rented colonies produce no crop pollination benefit

- **Evidence (source-verified):** `activePollinationContractColonyIds` (`engine/bees.ts:559-575`) returns rented colony IDs; `effectiveHives(apiary, rentedColonyIds)` (`bees.ts:591-605`) **excludes** them. The crop pollination factor calls `effectiveHives` with those excluded IDs both in the flowering tick (`engine/agronomy.ts:656-661,722-733`) and at harvest (`engine/crop-completion.ts:1124-1137` via `canonicalPollinationFactor` `agronomy-field-weather.ts:8-30`). No code path adds the rented colonies to the contracted field's pollination; `apiarySeams.fieldId` is used only for drift, bloom-nectar on honey, and `bloomOverlapDays` (`bees.ts:857-961,1216-1219`).
- **Fix:** introduce a field-scoped hive contribution in `engine/bees.ts#effectiveHives` (or a new `pollinationCreditForField(state, fieldId)`) that counts rented colonies whose `seam.fieldId === fieldId`, and pass it as `effectiveHives` to `canonicalPollinationFactor` in `engine/agronomy.ts#createAgronomySystem` and `engine/crop-completion.ts#applyCropWorkOrderCompletion` for the contracted field — while keeping rented colonies excluded from the farm-wide honey pool. Update `stage-2-effect-vs-record.md`.
- **Positive regression:** fixed seed with one sensitive stand and a matched contract; flowering-day `pollinationFactor` for the contracted field is strictly higher than an otherwise identical no-contract control.
- **Negative regression:** current source — same paired run; contracted-field `pollinationFactor` is equal or lower (rented colonies removed from the aggregate), proving no yield gain.

## BP-03 — High — fee posts as revenue, not as a buyer cost

- **Evidence (source-verified):** settlement posts `{accountId:'cash', direction:'debit'}` / `{accountId:'livestock_sales', direction:'credit'}` (`engine/bees.ts:1428-1439`). `cash` is an asset and `accountBalanceCents` = debits − credits (`engine/ledger.ts:208-210`), so farm cash **increases** by the fee. `finance.cashCents` is refreshed from the ledger (`bees.ts:1511-1517`) and scored (`engine/scoring.ts:508`). The persona buys pollination from the neighbour, so the fee should be an outflow to a counterparty.
- **Fix:** in `engine/bees.ts#createApiarySystem` settlement, book the contract fee as a cost: debit a pollination expense (or `prepaid_expenses`/`accounts_payable`) and **credit cash**, and write the corresponding neighbour/COUNTERPARTY payable if the benchmark models the beekeeper as external; keep the ledger balanced via `engine/ledger.ts#postLedgerEntry`. If the intended model is that the farm *sells* pollination, change the tool description and audit scope instead of the ledger.
- **Positive regression:** accepted + delivered contract reduces `finance.cashCents` by `settlementCents` and increments a payable/expense; ledger still balances; `assertStateInvariants` holds.
- **Negative regression:** current source — cash increases by `settlementCents` and `livestock_sales` is credited (the defect).

## BP-04 — Medium — settlement risk string never persisted

- **Evidence (source-verified):** `settlementRisk` exists only on the tool-local `PollinationOffer` (`tools/livestock/registry-apiary-contracts.ts:30,103-108,163,176-178`) and is returned to the agent by `offers`. `ApiaryPollinationContract` (`engine/bees.ts:263-285`) has no such field; settlement recomputes `deliveryBasis` independently (`bees.ts:1401-1406`). Grep confirms no other `settlementRisk` consumer.
- **Fix:** add optional `settlementRisk?: string` to `ApiaryPollinationContract` (`engine/bees.ts:263-285`), copy `offer.settlementRisk` onto the contract at accept (`tools/livestock/registry-apiary-contracts.ts:284-296`), and have settlement compare the persisted string against the derived `deliveryBasis`, recording any mismatch in `settlementNote`. Surface through `inspect_contracts` and the apiary observation join (`engine/observe-views.ts:1831-1845`).
- **Positive regression:** a `calendar bloom fallback` offer accepted and settled keeps that string on the settled contract and `inspect_contracts` reports it.
- **Negative regression:** current source — settled contract has no settlement-risk field; only a free-form `deliveryBasis` that may disagree with the offered risk string.

## BP-05 — Medium — no cancellation action; generic rejections

- **Evidence (source-verified):** `manageApiaryContracts` accepts only `inspect_contracts`, `offers`, `accept_contract` (`tools/livestock/registry-apiary-contracts.ts:192,199,228,325`). Colonies are freed only when `status` becomes `settled` and the window closes (`engine/bees.ts:559-575`, `1387-1413`). All failures return `VALIDATION_ERROR` with a free-form `reason` (`:201-225,239-283`).
- **Fix:** add `cancel_contract {contractId}` to `manageApiaryContracts` that, for `status:'accepted'` before `endDay`, removes the contract, clears the colony seams, and records a defined cancellation fee outcome; add canonical codes (`NO_LIVING_COLONIES`, `OVER_CAPACITY`, `DUPLICATE_YEAR`,`POLLINATION_WINDOW_ELAPSED`) to `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and use them at the rejection sites.
- **Positive regression:** cancel an accepted contract before bloom; colonies return to `effectiveHives` and honey production the same day; a defined fee posts (or explicitly none).
- **Negative regression:** current source — no cancel action exists; agent must wait until `endDay` for release.

## BP-06 — Medium — per-acre hive requirement ignored

- **Evidence (source-verified):** `requiredHivesPerAcre` (`engine/bees.ts:476-478`) is called only by `pollinationFactor` (`bees.ts:515-517`); grep shows no caller in `registry-apiary-contracts.ts` or settlement. `PollinationOffer` has no `acres`/`requiredHives` (`registry-apiary-contracts.ts:21-31`). Settlement fee ignores coverage (`bees.ts:1371-1380`).
- **Fix:** in `pollinationOffers`, add `acres` and `requiredHives = Math.ceil(field.acres * requiredHivesPerAcre(stand.cropId))` to each offer; in `accept_contract`, validate `hiveCount` against `requiredHives` (allow a documented override) and echo any shortfall in the contract; in settlement, scale `feeFactor` by coverage `min(1, fulfilledColonies / requiredHives)`.
- **Positive regression:** 100-acre pumpkin offer shows `requiredHives:100`; a 30-hive accept is flagged short and settles at a reduced fee.
- **Negative regression:** current source — a 1-hive accept on 100 acres of pumpkin is accepted and, if delivered, pays the full `fee × 1 × feeFactor`.

## BP-07 — Medium — pre-bloom calendar offer never settles in one year

- **Evidence (source-verified):** with no projected bloom, `projectedThisYear = false` and `yearIndex = currentYear + 1` (`tools/livestock/registry-apiary-contracts.ts:123-125`). Settlement requires `contract.yearIndex === completedClock.yearIndex` (`engine/bees.ts:1316`); a one-year run covers only `yearIndex 0` (`engine/clock.ts:77`).
- **Fix:** in `pollinationOffers`, keep the current-year calendar offer when `today < startDay` (accept-before-bloom) and only roll to `currentYear + 1` when the current year's nectar window has already closed; ensure `acceptedDay < startDay` so BP-01 is not triggered.
- **Positive regression:** on day 30 with no sensitive stand, `offers` returns a `yearIndex 0` window `[60,240]`; accept succeeds; day-240 Night settles within the horizon.
- **Negative regression:** current source — day-30 offer is `yearIndex 1`; after 365 days the contract is still `accepted` and no fee posts.

## BP-08 — Medium — discovery and reputation seams are thin

- **Evidence (source-verified):** neighbour observation omits `kind`/`name` (`engine/observe-views.ts:1075-1081`); no pollination entry in `profit-opportunities.ts` or prompt cheat-sheet (`providers/prompt.ts` grep empty); `COUNTERPARTY` has no beekeeper (`engine/reputation.ts:18-28`); settlement makes no standing/reputation move (`bees.ts:1418-1460`).
- **Fix:** add `kind` and `name` to the neighbour projection; publish a `manage_bees action=offers` opportunity with `requires`; add `beekeeper: 'beekeeper'` to `COUNTERPARTY` and route delivered-contract settlement through `adjustReputation` / `postCustomWorkStanding` (`engine/community.ts:337-353`) so a delivered contract moves the relationship.
- **Positive regression:** observation shows `neighbour-apiary` kind `beekeeper`; a delivered contract increments the beekeeper counterparty score; an opportunity names `manage_bees`.
- **Negative regression:** current source — neighbour appears without kind/name and contract performance leaves standing/reputation untouched.

## BP-09 — Low — stale offer race

- **Evidence (source-verified):** `pollinationOffers` recomputes `startDay`/`endDay` from live weather/GDD at accept (`registry-apiary-contracts.ts:69-92`) and embeds them in the ID (`:155,170`); a phase change alters weather/GDD and therefore the ID, producing `pollination offer is unavailable` (`:239-244`).
- **Fix:** generate a stable `offerId` from `(yearIndex, fieldId, cropId)` and store the window on a persisted offer seam, or return a structured `STALE_OFFER` with the fresh `offerId` when a near-match is found.
- **Positive regression:** accept an offer whose window shifted between phases; handler returns the fresh ID and accepts on retry.
- **Negative regression:** current source — same scenario returns a generic unavailable error with no recovery hint.

## BP-10 — Low — stale symbol location in the prompt's §4

- **Evidence (source-verified):** the live `pollinationOffers` is a private helper in `tools/livestock/registry-apiary-contracts.ts:43`, not an export of `engine/bees.ts` as prompt §4 states; `engine/bees.ts:2-7` only re-exports calibrated apiary constants. `activePollinationContractColonyIds` is correctly in `engine/bees.ts:559`.
- **Fix:** this is a documentation/probe-target drift, not a behavior defect. Future audits should target `tools/livestock/registry-apiary-contracts.ts#pollinationOffers`; optionally export the generator from a dedicated engine module if a single source of truth is desired.
- **Positive regression:** an audit probe importing the generator from the tool file resolves it.
- **Negative regression:** a probe importing `engine/bees.ts#pollinationOffers` finds no such export.
