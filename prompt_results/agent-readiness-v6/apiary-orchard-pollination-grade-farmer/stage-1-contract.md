# Stage 1 — Contract

**Scope:** the pollination contract exposes its bloom window and required hive count, reserves colonies once, and charges the documented booking fee.

Audit context: seed `apiary-orchard-audit-106`, ruleset `realism_v1`, default opening (`buildStartingState`, $100,000 cash, no apiary, no block), horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — fully functional for annual `cropStand` fields; not functional for a perennial orchard block.**

The contract machinery is exposed, reachable, executed and settled for annual pollination-dependent stands. The prompt's narrow strategy requires a *perennial block* contract; a dedicated block field has no `cropStand`, block fields cannot be planted (`BLOCK_FIELD_OCCUPIED`), and `pollinationOffers` skips any field without a `cropStand`. No bloom window, `requiredHives`, or `accept_contract` path can therefore originate for the orchard block. (F106-03)

## Gate evidence matrix

| Gate | Result | Evidence | Source (line) | Class |
|---|---|---|---|---|
| Exposed | pass (annual) | One registry entry `manage_bees`, order 82, domain `apiary`, phase `M/A/E`, `agentSafe` not false; actions `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` route to `manageApiaryContracts`; generated schema admits `action`, `offerId`, `hiveCount`, `fieldId`, `cropId`, `contractId` via `COMMON_TOOL_ARG_KEYS` | `src/farmbench/tools/livestock/apiary.ts:42`; `src/farmbench/tools/registry.ts:882`, `1006`, `1208`; `src/farmbench/tools/input-schema-fallbacks.ts:1392` (`offerId`, `hiveCount`) | source-verified |
| Reachable | **fail for block** | `pollinationOffers` maps `state.fields`, returns `[]` when `field.cropStand === undefined`; `establishBlock` rejects a field that has a `cropStand` (`FIELD_OCCUPIED`); `plant_field` rejects a block field (`BLOCK_FIELD_OCCUPIED`). The block therefore has neither a stand nor an offer. A calendar-fallback offer can still be accepted with an arbitrary existing `fieldId`, but it can never deliver on a block. | `src/farmbench/tools/livestock/registry-apiary-contracts.ts:61`; `src/farmbench/engine/perennial-blocks.ts:397`; `src/farmbench/tools/registry/field-work.ts:276`; `src/farmbench/tools/registry/perennial-blocks.ts:144` | source-verified |
| Executed | pass (annual) | `accept_contract` validates offer/window/capacity, allocates first `hiveCount` live unreserved colonies, writes `apiarySeams`, posts the once-keyed 25% booking deposit for a non-internal contract, and persists an `accepted` contract | `src/farmbench/tools/livestock/registry-apiary-contracts.ts:412-700`; `src/farmbench/engine/apiary-booking-fee.ts:4`, `31` | source-verified |
| Effective | partial | Offer publishes `startDay`/`endDay`/`requiredHives` from the stand's GDD bloom projection (50–70%) and `ceil(acres * requiredHivesPerAcre(cropId))`; accepted contract's colony IDs are excluded from farm-wide `effectiveHives` and count through `rentedHivesForField`. No offer exists for a block. | `registry-apiary-contracts.ts:61-230`; `src/farmbench/engine/bees.ts:826`, `876`, `904` | source-verified |
| Observable | pass (annual) | `inspect_contracts` returns `state.apiaryContracts`; colony observation publishes `contractId`, `contractFieldId`, `requiredHives`, `contractDaysRemaining`, `contractSettlementNotice`; spray work-order labels expose `POLLINATOR_ADJACENCY` | `registry-apiary-contracts.ts:240`; `src/farmbench/engine/observe-views.ts:6866-6960`; `src/farmbench/tools/work-order-label-checks.ts:225-250` | source-verified |
| Settled & durable | pass (annual) | `assertApiaryContracts` validates id uniqueness, window bounds, live colony ids for accepted contracts, one settlement recomputation, and no overlap of accepted contracts on a colony; deposit/settlement once keys make cash post once | `src/farmbench/engine/state/invariants-livestock.ts:761`; `apiary-booking-fee.ts:31`, `74` | source-verified |
| Repeatable & economical | partial | Only one offer/contract is generated per year-index slot (`contracts.some(yearIndex)` advances the year), so a second cycle cannot reuse the same year; `max_colonies` is 30 and each hive costs 25,000c. The strategy is economically impossible for the standard blocks because they cannot bear (F106-01). | `registry-apiary-contracts.ts:152-157`; `src/farmbench/catalog/data/apiary/apiary.json`; `perennial-blocks.ts:112-200` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `manage_bees` (`manage` action) with `action:'offers'` → `accept_contract`; schema derived from `COMMON_TOOL_ARG_KEYS` (contains `action`, `offerId`, `hiveCount`, `fieldId`, `cropId`) |
| Registration & availability | `apiaryToolEntries` order 82, domain `apiary`, phase `M/A/E`; no `available`/`prerequisite` predicate so it is provider-visible in `availableToolsForState` at M/A/E |
| Dispatcher path | `validateToolArgs` (`runner/tool-validation.ts:252`) → `normalizeToolArgKeys` (`tools/registry-types.ts:354`) → `invokeTool` (`runner/dispatcher.ts:961`) → `invokeApiaryTool` → `manageApiaryContracts` |
| Handler | `manageApiaryContracts` (`registry-apiary-contracts.ts:233`) → `pollinationOffers` (`:61`) and `accept_contract` (`:412`) |
| Engine mutation | `offer` is derived (no mutation); `accept_contract` appends a contract, upserts `apiarySeams`, posts 25% booking deposit (non-internal), updates `cash` |
| Scheduler / Night caller | Booking at acceptance; the apiary Night system (`bees.ts#createApiarySystem`) counts `bloomOverlapDays` while accepted and inside the window, and settles at `endDay` Night |
| Persisted state / invariants | `state.apiaryContracts`, `state.apiarySeams`, `state.ledger` once-keys; `assertApiaryContracts` checks accepted/settled shape, per-colony non-overlap, and settlement recomputation |
| Observation / alerts | `inspect_contracts`, colony observation contract fields, `POLLINATOR_ADJACENCY` work-order label, `BEEKEEPER_FALLOUT`, `APIARY_WINTER_LOSS`, `APIARY_CONTRACT_CANCELLED` |
| Ledger / NAV | Non-internal booking deposit: cash debit / `custom_work` credit 25% (`POLLINATION_BOOKING_FEE_SHARE`); internal (farm's own field) contract posts no deposit (`feePosted: false`); NAV values colonies in `apiary` |
| Exact source symbols | `pollinationOffers`, `manageApiaryContracts`, `pollinationOfferFeeCentsPerHive`, `POLLINATION_BOOKING_FEE_SHARE`, `pollinationDepositOnceKey`, `pollinationSettlementOnceKey`, `pollinationContractIsInternal` |
| Evidence class | source-verified; no runtime re-probe |

## Exact schema / public surface notes

- The handler accepts `action` values `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts`. The tool description renders these as `contracts (offers, accept_contract, cancel_contract, inspect_contracts)`; there is no `action: 'contracts'` branch.
- `pollinationOffers` returns field-specific offers only when `bloomWindows.length > 0`; otherwise it falls back to a calendar window offer with no `fieldId`, which `accept_contract` can bind to an existing `fieldId`. It does not verify that the bound field has a pollination-sensitive stand, so a calendar offer can be bound to a block or an empty field and reserve colonies for a delivery that cannot occur (folded into F106-03).
- Booking fee: `POLLINATION_BOOKING_FEE_SHARE = 0.25`; the fee is charged at acceptance on rent-out contracts only. The scenario's self-owned orchard + self-owned colonies is classified `internal` (`pollinationContractIsInternal`) and charges no booking fee/deposit by design (BEE-C1); its recorded `settlementCents` is book-only.

## Findings referenced

- F106-03 (Critical): no pollination contract path for perennial blocks.
- F106-01 (Medium): standard orchard blocks cannot bear in 365 days, so even a valid contract cannot reach a fruit lot.

