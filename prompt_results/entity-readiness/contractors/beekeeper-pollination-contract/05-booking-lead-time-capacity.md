# 05 — Booking, lead time and capacity

## Scope

Offer-ID format and uniqueness, capacity from living unreserved colonies, `max_colonies` 30, positive-integer `hiveCount`, and one-contract-per-year/field with safe failure.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Offer ID format | `pollinationOffers`: `` `POLL-${yearIndex}-${window.fieldId}-${window.startDay}-${window.endDay}` `` and calendar `` `POLL-${yearIndex}-${startDay}-${endDay}` `` | source-verified |
| Offer identity key (year+field) | `src/farmbench/engine/apiary-booking-fee.ts#pollinationOfferKey` | source-verified |
| Capacity | `pollinationOffers`: `maxHives = state.apiary.filter(population>0 && healthPct>0 && !reserved).length` | source-verified |
| Apiary cap | `src/farmbench/catalog/data/apiary/apiary.json` `colony.max_colonies: 30` (enforced by establish) | source-verified |
| Positive integer | `manageApiaryContracts`: `Number.isSafeInteger(hiveCount) && hiveCount > 0` → `VALIDATION_ERROR` | source-verified |
| Over capacity | `hiveCount > offer.maxHives` → `OVER_CAPACITY` | source-verified |
| Under-supply | `colonyIds.length !== hiveCount` → `NO_LIVING_COLONIES` with `availableHives` | source-verified |
| Duplicate booking | `(apiaryContracts).some(id === offer.offerId) || hasLedgerOnceKey(pollinationDepositOnceKey(offer.offerId))` → `DUPLICATE_YEAR` | source-verified |
| One per year | `pollinationOffers` bumps `yearIndex` when any contract exists with that year; accept returns `DUPLICATE_YEAR` when an accepted contract exists for the current year | source-verified |
| Double-booking guard | contract reservation set excludes colonies already accepted for `offer.yearIndex`; invariant rejects overlapping accepted contracts sharing a colony (`assertApiaryContracts`) | source-verified |
| Unknown field / failed stand | `UNKNOWN_FIELD`, `PRECONDITION_FAILED` | source-verified |
| Capacity visibility | `offers` returns `maxHives`, `requiredHives`, `acres`, `observationOnly` | source-verified |

## Trace

`offers` → per-field `POLL-<year>-<field>-<start>-<end>` with `maxHives` derived from currently living, healthy, unreserved colonies. `accept_contract` re-derives the offer list (so a shifted window returns `STALE_OFFER` with a fresh id), validates positive integer `hiveCount`, rejects over-capacity, binds the first `hiveCount` eligible colonies, refuses a second contract for the same year, and refuses a duplicate offer id or a retained deposit once-key. Because the offer generation bumps `yearIndex` whenever *any* contract for that year exists, the effective rule is at most one contract per target year (stricter than per-field).

## Verdict

**Functional.** Uniqueness, integer and capacity gates are present and fail safely with specific codes.

## Findings

- **F-05 (Low)** — `manage_bees` has no conditional required-argument declaration; `accept_contract` with missing `offerId`/`hiveCount` is only caught in the handler, not at the schema boundary.
