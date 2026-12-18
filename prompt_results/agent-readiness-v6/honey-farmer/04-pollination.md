# Stage 4 - Pollination

**Verdict: Partially functional** (source-verified; not runtime-probed).

Offers are discovered from bloom-timed field windows (or the nectar-season fallback), `hiveCount` is bounded by live unreserved colonies, `requiredHivesPerAcre` sizes the required hives, accepting reserves colonies and stamps their field seams, the night settlement prices delivery from persisted evidence, and cancelling reverses the deposit once. Two economic defects remain: settlement never claws back an over-paid deposit, and the deposit/settlement cash has no paying counterparty in state.

## Evidence matrix

| Gate | Finding | Source | Evidence class |
|---|---|---|---|
| Exposed | `offers`, `accept_contract`, `inspect_contracts`, `cancel_contract` route through the single `manage_bees` entry to `manageApiaryContracts` | `src/farmbench/tools/livestock/apiary.ts:19-27`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts:212-581` | source-verified |
| Reachable | offers exist for any pollination-sensitive stand (`pollinationSensitivity > 0`), `requiredHives = ceil(acres × requiredHivesPerAcre)`, and `maxHives` counts live healthy unreserved colonies; accept needs a future window, cash ≥ 25% deposit and enough unreserved hives | `registry-apiary-contracts.ts:59-208,346-481` | source-verified |
| Executed | accept posts a once-keyed deposit and persists the contract plus seams; cancel posts a once-keyed refund and removes it | `registry-apiary-contracts.ts:452-578,255-345` | source-verified |
| Effective | the night tick settles at `endDay` from `deliveredColonyIds` (seam field flowering + bloom overlap + live colony), `forageScale`, `coverage` and `settlementRiskFactor`; booking-only contracts pay 25% | `src/farmbench/engine/bees.ts:1703-1877,1910-1951` | source-verified |
| Effective | `requiredHivesPerAcre` is the same table used by `pollinationFactor` at flowering and harvest | `bees.ts:617-649,688-713`; `src/farmbench/engine/agronomy-field-weather.ts:17`; `src/farmbench/engine/crop-completion-harvest.ts:230` | source-verified |
| Effective | `effectiveHives` is health/placement-weighted and excludes rented colonies; it is not used when sizing offers (raw colony count is) | `bees.ts:780-795`; `registry-apiary-contracts.ts:161-167` | source-verified |
| Observable | `inspect_contracts` returns contracts including `settlementKind`, `bloomOverlapDays`, `deliveryBasis`; observation publishes per-colony contract fields | `registry-apiary-contracts.ts:219-225`; `src/farmbench/engine/observe-views.ts:4472-4489` | source-verified |
| Recoverable | stale offer → `STALE_OFFER` with `freshOfferId`; window elapsed → `POLLINATION_WINDOW_ELAPSED`; reserved colony → `CONTRACT_REVIEW_REQUIRED` with `cancel_contract`; cancel before endDay refunds the deposit once | `registry-apiary-contracts.ts:360-413,273-345`; `src/farmbench/engine/bees.ts:2085-2091,2149-2155` | source-verified |
| Durable | `assertApiaryContracts` pins settlement arithmetic, live colonies for accepted contracts and no overlapping accepted contracts on one colony | `src/farmbench/engine/state/invariants-livestock.ts:763-868` | source-verified |

## Trace

- **Public tool/action and schema.** `manage_bees` `action=offers|accept_contract|cancel_contract|inspect_contracts` with `offerId`, `hiveCount`, `fieldId`, `cropId`, `contractId`.
- **Availability predicate.** Phase `M/A/E`; `offers` needs the apiary catalog.
- **Handler.** `invokeApiaryTool` → `manageApiaryContracts`.
- **Engine mutation.** `apiaryContracts[]`, `apiarySeams[]` (contracted colonies pointed at the offer field), ledger deposit/refund.
- **Scheduler/Night caller.** `bees.ts#createApiarySystem` settles at `endDay` Night, increments `bloomOverlapDays` per overlapping tick, reconciles contracts after colony loss, and re-derives buyer standing.
- **Persisted state and invariants.** Contract ids unique, `acceptedYearIndex <= yearIndex`, accepted contracts carry no settlement data, settled ones recompute `settlementCents`, accepted contracts name live colonies, no same-season overlap.
- **Observation/alert.** Contract basis and `settlementRisk` are published; a lost colony emits `APIARY_CONTRACT_CANCELLED`.
- **Ledger/NAV.** Accept: `cash` debit / `custom_work` credit (`fee × hives × 0.25`). Settlement: `cash` debit / `custom_work` credit for the remaining `max(0, settlement - deposit)`. Cancel/colony loss: `custom_work` debit / `cash` credit.
- **Repeatable/economical.** One offer identity per year+field; one accepted contract per year is the practical limit because offers roll to the next year once a contract exists (`registry-apiary-contracts.ts:148-152`).

## Gaps

- **HNY-10 (High):** when a delivered contract's `settlementCents` is below the posted deposit, `nightPayableCents = max(0, settlement - deposit)` silently keeps the excess instead of reversing it (`bees.ts:1815-1818`). A 10-hive deposit is 2.5× the annual per-hive fee; delivering one weak hive still leaves the farmer the full deposit.
- **HNY-11 (High):** acceptance and settlement debit `cash` and credit `custom_work` with no payer, contract counterparty or matching crop-enterprise expense in state; offers are generated from the farm's own fields (`registry-apiary-contracts.ts:520-551`; `bees.ts:1912-1951`). Each accepted contract mints at least 25% of `fee × hives` into cash.
- **HNY-16 (Medium):** `derivedApiaryBuyerStanding` counts every settled contract as a delivered contract, including booking-only settlements with `pollinationDelivered: false` (`src/farmbench/engine/specialty-contracts.ts:140-148` vs `bees.ts:1788-1853`), inflating buyer standing.
- **Observation (Low):** `maxHives` uses raw healthy colony count rather than `effectiveHives`, so a weak apiary can be offered more hives than it can service.
