# 106 Stage 1 — Contract

**Stage verdict: PARTIAL.** Offers/exposure exist for annual stands and the
generic nectar-season fallback, and the booking fee posts once — but no
fielded offer is ever generated for a pure perennial block, and the only
public creator hard-codes `direction: 'rent-out'` from the farmer's own
colonies (F106-03/F106-04).

## Evidence matrix

| Gate | Evidence (source-verified) | Exact symbol |
|---|---|---|
| Exposed | One `manage_bees` registry entry, domain `apiary`, phase `M/A/E`, order 82; no hand-written schema (fallback vocabulary governs). Contract sub-actions routed by `action`. | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (`manage_bees`), `invokeApiaryTool` |
| Exposed (offers) | `offers` action lists offers with `offerId`, window, fee, `maxHives`, and (for fielded offers) `fieldId`/`cropId`/`requiredHives`. Caller `fairPriceCents`/reserve are not read. | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`, `#manageApiaryContracts` |
| Reachable | Fielded offers require `field.cropStand !== undefined` **and** `pollinationSensitivity(stand.cropId) > 0`; both fail for pure blocks and for grape/peach/cherry/strawberry. Generic fallback offer exists only when no `fieldId`/`cropId` filter is passed. `maxHives` counts only own live, unreserved colonies. | `pollinationOffers` (stand/sensitivity filters); `CROP_POLLINATION` in `src/farmbench/engine/bees.ts#pollinationSensitivity` |
| Executed | `accept_contract` refuses already-started windows, caps `hiveCount ≤ maxHives`, slices live unreserved colonies, blocks duplicate fee posting, posts 25% booking deposit once (debit `cash`, credit `custom_work`), writes `apiarySeams` onto the offered field, contract `status:'accepted'`, `direction:'rent-out'`. | `manageApiaryContracts` accept branch; `POLLINATION_BOOKING_FEE_SHARE` in `src/farmbench/engine/apiary-booking-fee.ts` (re-exported from `bees.ts`) |
| Effective | Reservation is real for the annual/generic path: colonies named in the contract are excluded from later offers (`reserved` set) and from farm-wide honey crediting at harvest (`effectiveHives` exclusion set). For a block field the seam is written, but no consumer pays the orchard back (Stage 3/5). | `activePollinationContractColonyIds`, `effectiveHives`, `rentedHivesForField` in `bees.ts` |
| Observable | `inspect_contracts` returns persisted contracts; `cancel_contract` releases seams (`CONTRACT_CANCELLED`, fee policy `none`); stale windows return `STALE_OFFER` with `freshOfferId`, started windows `POLLINATION_WINDOW_ELAPSED`. No block-bloom offer means nothing to observe for the orchard persona. | `manageApiaryContracts` |
| Settled/durable | Deposit posts once at acceptance (`feePosted`, duplicate guard `DUPLICATE_YEAR`); Night settlement deducts `depositAppliedCents` from the final payable (Stage 5). Contract invariant re-derives `settlementCents` from kind/fee factor and rejects overlapping colony reservations. | `src/farmbench/engine/state/invariants-livestock.ts` pollination-contract validation |
| Repeatable/economical | One accepted contract per year per offer path; a second cycle needs a fresh offer/year. Economically the deposit is 25% of `feeCentsPerHive × hiveCount` — recoverable only if Stage 3 delivery is ever recorded. | `manageApiaryContracts`; Night settlement in `bees.ts#createApiarySystem` |

## Trace

`manage_bees action=offers|accept_contract|inspect_contracts|cancel_contract`
→ `invokeApiaryTool` → `manageApiaryContracts` → `pollinationOffers`
(catalog `apiary.colony` rules + own colonies + annual stands) →
persisted `state.apiaryContracts` + `state.apiarySeams` → Night
`createApiarySystem` settlement (Stage 5) → ledger `cash`/`custom_work` →
invariants. Registry chain: `TOOL_REGISTRY` → `availableToolsForState`
(phase `M/A/E`) → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`.

## Caller-forgery check

`hiveCount` cannot inflate colonies: it is capped by `offer.maxHives` and by
the live-colony slice length (`NO_LIVING_COLONIES`). Fee per hive is
catalog-calibrated (`calibratedPollinationFeeCentsPerHive` × seeded bid
factor 0.9–1.1), not caller-supplied.
