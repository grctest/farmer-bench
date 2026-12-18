# Stage 5 - Booking, lead time and capacity

**Gate (Reachable/Executed):** offer ids follow the published `POLL-` formats and are unique; capacity equals living colonies not already reserved, bounded by `max_colonies` 30; `hiveCount` is a positive integer; at most one contract exists per target year per field; double-booking, duplicate ids and over-reservation fail safely.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Offer id format | `POLL-${yearIndex}-${fieldId}-${startDay}-${endDay}` for field offers and `POLL-${yearIndex}-${startDay}-${endDay}` for calendar offers (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:178`, `:196`) | source-verified |
| Id uniqueness | One field offer per field per generated year (fields are unique), calendar only when no bloom windows exist, `yearIndex` embedded, and `contract.id = offer.offerId` (`:176-207`, `:482`); `assertApiaryContracts` rejects duplicate contract ids (`src/farmbench/engine/state/invariants-livestock.ts:765-771`) | source-verified |
| Capacity is living, unreserved colonies | `maxHives = state.apiary.filter(population > 0 && healthPct > 0 && !reserved.has(id)).length` (`registry-apiary-contracts.ts:153-166`), where `reserved` is accepted contracts for the *same* `yearIndex` (`:428-435`) | source-verified |
| `max_colonies` is 30 | Catalog `max_colonies: 30` (`src/farmbench/catalog/data/apiary/apiary.json:8`); establish and split both refuse past it (`src/farmbench/tools/livestock/registry-livestock-bees.ts:285-291`; `registry-livestock-bees-actions.ts:1048-1054`) | source-verified |
| `hiveCount` is a positive integer | `!Number.isSafeInteger(hiveCount) || hiveCount <= 0` -> `VALIDATION_ERROR` (`registry-apiary-contracts.ts:414-420`) | source-verified |
| Over-capacity fails safely | `hiveCount > offer.maxHives` -> `OVER_CAPACITY`, original state (`:421-427`) | source-verified |
| Insufficient living colonies fails safely | Slice length mismatch -> `NO_LIVING_COLONIES`, original state (`:436-451`) | source-verified |
| Duplicate booking is guarded | Same offer with `feePosted` or an existing deposit once-key -> `DUPLICATE_YEAR`, original state (`:452-466`, `:542-551`) | source-verified |
| One contract per year is enforced indirectly | Offers are relabelled to `yearIndex + 1` whenever *any* contract exists for the current candidate year (`:148-152`), so a second same-year offer is not generated; no explicit per-field check exists in `accept_contract` | source-verified |
| Same-year colony overlap is invariant-checked | Two accepted contracts in one year may not overlap windows while sharing a colony (`src/farmbench/engine/state/invariants-livestock.ts:851-867`) | source-verified |
| Cross-year reservation of one colony is allowed | The reserved set filters by `yearIndex`, so a colony named by a year-0 contract can also be named by a year-1 contract (`registry-apiary-contracts.ts:428-435`) | source-verified |
| Provider schema admits `hiveCount` | It does not: the exported schema has no `hiveCount`, `fieldId`, `cropId` or `colonyId` property (runtime export of `exportToolSchemas()`), although dispatch validation accepts the key because the apiary validation schema is open (`src/farmbench/tools/registry.ts:260-279`) | runtime-probed (one-off pure schema export) / source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=accept_contract` (`offerId`, `hiveCount`, `fieldId?`, `cropId?`); `offers` (`fieldId?`, `cropId?`); `inspect_contracts`.
- **Registration and availability predicate:** `manage_bees`, `M/A/E`, no state gate (`src/farmbench/tools/livestock/apiary.ts:40-52`).
- **Handler:** `manageApiaryContracts` (`registry-apiary-contracts.ts:212-581`).
- **Engine mutation:** on success `apiaryContracts`, `apiarySeams`, `ledger`, `finance.cashCents`; on every listed rejection the original state is returned.
- **Scheduler/Night caller:** apiary tick (`src/farmbench/engine/bees.ts:1051-2048`); no work order or lead-time queue is created.
- **Persisted state and invariants:** contract year/days/colony ids/status; duplicate-id, accepted-day-before-start, live-colony and same-year overlap checks (`src/farmbench/engine/state/invariants-livestock.ts:763-868`).
- **Observation/alert:** `offers` result and `inspect_contracts`; no remaining-capacity or lead-time alert.
- **Ledger/NAV settlement:** 25% deposit at acceptance (`registry-apiary-contracts.ts:467-540`).
- **Exact source symbols:** `pollinationOffers`, `maxHives`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`, `DUPLICATE_YEAR`, `assertApiaryContracts`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The ID formats, integer bound, over-capacity, no-living-colony and duplicate-deposit paths are all present and non-destructive, and the apiary is bounded at 30 colonies. The Exposed gate fails because `hiveCount` - the one required accept argument - is absent from the provider schema (BEE-H2). The "one contract per target year per field" rule is implemented as one contract per year *globally*: after the first contract every other field's current-year window is relabelled next year, so a second field cannot be booked in the same season (BEE-M13). The same colony may be reserved by contracts in two different years, and a next-year contract cannot be cancelled in the year it was signed (BEE-H6).
