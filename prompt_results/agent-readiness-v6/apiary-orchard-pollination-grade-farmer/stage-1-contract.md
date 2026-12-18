# Stage 1 — Contract

**Strategy question:** can the agent expose a pollination contract that publishes a bloom
window and required hive count, reserve colonies once, and charge the documented booking fee
**for the perennial fruit block**?

**Stage verdict: NOT FUNCTIONAL for the orchard.** The public tool, handler, fee and once-key
machinery are live and correct for annual flowering crops, but no contract offer can be
generated for a block field, so no colonies are seamed to the orchard and settlement always
takes the `booking` branch. Finding F106-03 (Critical); F106-05 (Medium) also blocks opening.

All claims below are **source-verified** (static trace; dispatcher not re-probed).

## Evidence matrix

| Claim | Source symbol (current) | Class | Result |
| --- | --- | --- | --- |
| One provider-visible mutation tool carries every contract action | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (`:42-54`), `#invokeApiaryTool` (`:13-38`) | source-verified | Pass — single `manage_bees` entry, order 82, domain `apiary`, phase `M/A/E`; `offers`/`accept_contract`/`cancel_contract`/`inspect_contracts` routed to `manageApiaryContracts` |
| Schema admits contract arguments and aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (`:1199-1274`), `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (`:844-905`) | source-verified | Pass — `fieldId`, `cropId`, `colonyId`, `offerId`, `hiveCount`, `standPlanId`, `site` present; generated closed schema |
| Tool reachable from a fresh opening | `src/farmbench/tools/registry.ts#availableToolsForState` (`:1053-1088`), `#isAgentAdmitted` (`:962-964`) | source-verified | Pass — no apiary prerequisite; `manage_bees` not in `LIVESTOCK_ONLY_TOOLS`; establishing colonies is catalog-gated but reachable (`registry-livestock-bees.ts:273-334`) |
| Bloom window + required hive count are published | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (`:71-135`, `:176-190`) | source-verified | **Fail for orchard** — window/acres/`requiredHives` come only from a field's annual `cropStand` with `pollinationSensitivity > 0`; a block field has no `cropStand` |
| Calendar fallback can be targeted at a field | `registry-apiary-contracts.ts#pollinationOffers` (`:194-207`), `#manageApiaryContracts` (`:234-241`, `:507-519`) | source-verified | **Fail** — fallback has no `fieldId`/`cropId`/`requiredHives`/`acres`; `accept_contract` seams colonies only when `offer.fieldId !== undefined`; asking for a `fieldId` on the fallback path returns `[]` (`:192`) |
| Colonies reserved once, fee charged once | `registry-apiary-contracts.ts:414-451` (`maxHives`/live-colony cap + reserved set), `:467-469` (25% deposit), `:520-551` (`pollinationDepositOnceKey`); `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` (0.25) | source-verified | Pass — caller `hiveCount` cannot exceed living unreserved colonies; deposit once-keyed |
| Settlement of the contract | `src/farmbench/engine/bees.ts#createApiarySystem` (`:1695-1877`, `:1912-1949`) | source-verified | Pass for fee, **fail for delivery on a block** — `deliveredColonyIds` (`:1712-1736`) requires a seam `fieldId`, a `cropStand` with `pollinationSensitivity > 0`, and a flowering stage |
| Invariants survive the tick | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` (`:763-842`) | source-verified | Pass — settled contracts no longer require live colonies; `settlementCents` recomputed from kind/fee factor |
| Observation discloses offers | `registry-apiary-contracts.ts#manageApiaryContracts` `offers` (`:226-253`), `inspect_contracts` (`:219-225`); `get_perennial_status` (`registry/perennial-blocks.ts:609-706`) | source-verified | Partial — offers are queryable via `manage_bees`, but they never name the orchard field; perennial bearing/horizon is disclosed separately |

## Complete trace

- **Public tool / action and schema:** `manage_bees` (single registry entry), domain `apiary`,
  order 82, phase `M/A/E`, `action` among `offers | accept_contract | cancel_contract |
  inspect_contracts` (plus the bee chore actions). Arguments `fieldId`/`field_id`, `cropId`,
  `offerId`, `hiveCount`, `colonyId`, `site` are admitted by the generated schema. Registered
  once in `src/farmbench/tools/registry.ts:203` (`...apiaryToolEntries`); `TOOL_BY_NAME` throws
  on duplicate names (`registry.ts:907-917`), so there is no shadow registration.
- **Registration and availability predicate:** `TOOL_REGISTRY` is built once from ordered
  domain entries and frozen (`registry.ts:844-905`); `providerVisibleTools()` filters by
  `isAgentAdmitted` (`placeholder !== true && agentSafe !== false`, `:962-970`);
  `availableToolsForState(state, phase)` filters by phase, `available`/`prerequisite` and the
  livestock-only set (`:1053-1088`). `manage_bees` has no `prerequisite`, so it is visible even
  on an apiary-free opening (`scenario.ts:790`, `apiary: []`).
- **Handler:** `invokeApiaryTool` (`apiary.ts:13-38`) routes contract verbs to
  `manageApiaryContracts` (`registry-apiary-contracts.ts:212-580`). `offers` returns
  `pollinationOffers` (`:226-253`); `accept_contract` validates the offer, `hiveCount`,
  capacity, living colonies and cash, then writes the contract, seams and deposit.
- **Engine mutation:** the contract is appended to `state.apiaryContracts` with `status:
  'accepted'`, `direction: 'rent-out'`, `feePosted: true`, `feeDepositCents`, and optional
  `fieldId`/`cropId`/`acres`/`requiredHives` (`:481-505`). A 25% deposit posts
  `debit cash / credit custom_work` behind `pollinationDepositOnceKey` (`:520-551`).
- **Scheduler / Night caller:** settlement is in the apiary Night system
  (`bees.ts#createApiarySystem`, `:1695-1877`); the clock gate requires `day >= endDay` and
  `phase === 'night'` (`:1704-1710`). There is no work order for the contract itself.
- **Persisted state and invariants:** `state.apiaryContracts`, `state.apiarySeams`, ledger
  once keys; `assertApiaryContracts` (`invariants-livestock.ts:763-842`) recomputes the
  settlement and requires live colonies only while `status === 'accepted'`.
- **Observation / alert / recovery:** `manage_bees action=offers|inspect_contracts` reads
  offers/contracts; `POLLINATION_WINDOW_ELAPSED` and `STALE_OFFER` give actionable hints
  (`:369-412`); `DUPLICATE_YEAR`, `OVER_CAPACITY`, `NO_LIVING_COLONIES` and
  `INSUFFICIENT_FUNDS` (with `enablingTool: sell_product` / `borrow_operating_line`) are
  specific and non-destructive; `cancel_contract` refunds once-keyed
  (`registry-apiary-contracts.ts:255-345`).
- **Ledger / NAV settlement:** deposit at acceptance; final payment at Night once per
  contract/year (`bees.ts:1912-1949`): `rent-out` posts income `debit cash / credit
  custom_work`, `rent-in` posts expense `debit contractor_expense / credit cash`. `computeNav`
  reads the resulting cash and colony basis (`scoring.ts:805-808`, `:838-877`).
- **Cut-off for the orchard:** `pollinationOffers` (`:71-135`) derives bloom windows only from
  `field.cropStand`; `establishBlock` refuses a field that already has a `cropStand`
  (`perennial-blocks.ts:424-434`, `FIELD_OCCUPIED`). The two enterprises are mutually
  exclusive on a field, so no offer can ever name a block field. The calendar fallback
  (`:194-207`) is field-less and, on `accept_contract`, seams nothing (`:507-519`); the Night
  `deliveredColonyIds` filter then rejects every colony because `seam.fieldId` is absent and
  there is no annual stand. `targetFieldId` is also undefined, so
  `contractBloomSpray` is never even called for the block (`bees.ts:1748-1751`).
- **Repeatability:** the fee/deposit path is idempotent and replay-safe (once keys), but the
  strategy cannot reach a second productive cycle: the first contract can only pay a 25%
  booking fee and the orchard cannot bear (F106-01). Runtime repeatability was not probed.

## Gate classification

| Gate | Status | Note |
| --- | --- | --- |
| Exposed | Pass | Exactly one `manage_bees` entry; schema admits all contract args/aliases |
| Reachable | **Fail for orchard** | Tool reachable, but no field-targeted offer exists for a block field |
| Executed | Pass | Dispatcher validation and handler route are live; booking fee posts once |
| Effective | **Fail for orchard** | No colony reservation on the orchard, no delivery, no bloom-window effect |
| Observable / recoverable | Partial | Offers queryable, but never name the orchard; cancellation/refund work |
| Settled / durable | Pass | Fee once-keyed; invariants accept settled contracts |
| Repeatable / economical | **Fail** | Booking-only fee; no fruit inside the horizon; runtime not probed |

**Finding owners:** F106-03, F106-05.
