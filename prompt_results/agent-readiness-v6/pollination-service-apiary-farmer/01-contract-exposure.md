# 1. Contract exposure

**Stage verdict: fully functional (exposure, schema and routing).**

`manage_bees` exposes the contract verbs `offers`, `accept_contract`, `cancel_contract` and
`inspect_contracts` through one provider-visible registry entry (`apiary` domain, phase `M/A/E`).
The exported closed schema admits offer ids, contract ids, field ids and `hiveCount`, and the
dispatcher routes all four actions to `manageApiaryContracts`. The semantic defects in what those
actions can accomplish are reported in [03-fee-authority.md](03-fee-authority.md) and
[findings-and-fixes.md](findings-and-fixes.md).

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler / routing | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` | `apiaryToolEntries` order 82, `domain: 'apiary'`, `phase: 'M/A/E'`; single `name: 'manage_bees'` registration; no `placeholder`, `agentSafe` default true | `invokeApiaryTool` routes `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` to `manageApiaryContracts` | read or state replacement | none (synchronous M/A/E tool) | `TOOL_REGISTRY`; `TOOL_BY_NAME` frozen duplicate guard | description names every contract action | none | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, `#invokeApiaryTool`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Exposed | schema | `exportToolSchemas()` closed object (`additionalProperties: false`) admitting `action`, `offerId`, `hiveCount` (`number`), `fieldId`/`field_id`, `cropId`/`crop_id`, `contractId`/`contract_id`, `cancelFeeCents` | `validateToolArgs` + `normalizeToolArgKeys` at dispatcher boundary | schema validation only | — | schema keys derived from `input-schema-fallbacks.json` and audited alias table | action values are free strings; all four contract actions accepted | — | `src/farmbench/tools/registry.ts#exportToolSchemas`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Reachable | `manage_bees` from opening state | no `prerequisite` or `available` predicate on the entry; `availableToolsForState` admits it in M/A/E even while `apiary` is empty | `manageBeesCore` `action === 'establish'` | establishes a colony from the catalog | none | `apiary` array; `extendedSystems.apiaryColonyHighWater`; ledger asset `apiary` | `get_apiary_quality` and observation become available when `apiary.length > 0` | debit `apiary` / credit `cash` at `hive_value_cents` | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`; `src/farmbench/engine/active-domains.ts#activeDomains`; `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Reachable | `offers` | `fieldId`/`cropId` optional filters; catalog `apiary.colony` required | `pollinationOffers` reads `state.fields[]`, `apiary`, `apiaryContracts`, `neighbours`, `seed` | read-only | — | deterministic `offerId`, `feeCentsPerHive`, `maxHives`, `startDay`/`endDay`, `settlementRisk`, `counterparty*` | returns fresh offers or an explanatory `reason` + `enablingTool` | none | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`; `src/farmbench/engine/bees.ts#pollinationOfferFeeCentsPerHive` | source-verified |
| Reachable | `accept_contract` | caller supplies `offerId`, `hiveCount` positive-safe-integer, and (when the offer has no field) `fieldId` | accept branch of `manageApiaryContracts` | appends `apiaryContracts`; reserves live colonies; writes `apiarySeams`; posts deposit only when non-internal | `createApiarySystem` Night settlement at `endDay` | `assertApiaryContracts`; `assertApiarySeams`; ledger once keys | response includes `contract`, `apiarySeams`, `settlementDueDay`, `feePosted`, `feeDepositCents` | non-internal deposit: debit `cash` / credit `custom_work`; internal: zero | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (accept branch); `src/farmbench/engine/bees.ts#createApiarySystem` | source-verified |
| Reachable | `cancel_contract` | caller supplies `contractId`; optional `cancelFeeCents` is echoed as an ignored argument | cancel branch of `manageApiaryContracts` | removes an `accepted` contract; releases field seams; posts once-keyed deposit refund | none | `apiaryContracts`; `apiarySeams`; invariant passes after removal | returns `CONTRACT_CANCELLED`, `feePolicy`, `refundedCents` | debit `custom_work` / credit `cash` for a posted deposit | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (cancel branch) | source-verified |
| Reachable | `inspect_contracts` | read-only | inspect branch | none | — | reads `state.apiaryContracts ?? []` | returns persisted contract list with settlement fields | none | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | source-verified |
| Executed | action routing | `invokeApiaryTool` tests the four contract actions before falling through to `manageBees` | dispatcher `invokeTool` → session → `invokeApiaryTool` | handler returns replacement `FarmState` | Night settlement is a separate system | state commit only after dispatcher validation and idempotency | rejection codes are registered | — | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`; `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | offer/accept semantics | `feeCentsPerHive` is engine-derived; `accept` ignores caller fee arguments (none are admitted) | `pollinationOffers`, accept branch | contract persisted with fee, window, colony ids, field binding | Night | `assertApiaryContracts` validates dates, ids, status and settlement | offers and contracts are readable via observations and `inspect_contracts` | see [03-fee-authority.md](03-fee-authority.md) | `src/farmbench/tools/livestock/registry-apiary-contracts.ts`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Observable & recoverable | errors and retry | `STALE_OFFER` returns `freshOfferId`; `DUPLICATE_YEAR`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`, `POLLINATION_WINDOW_ELAPSED`, `INVALID_*`, `UNKNOWN_FIELD` | accept/cancel/offers branches | no mutation on rejection | — | codes registered in `TOOL_CODES` | error data names the enabling tool where applicable | no postings on rejection | `src/farmbench/tools/tool-codes.ts`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts` | source-verified |
| Settled & durable | contract persistence | contract record retained; settled history retained for `HARVEST_SUMMARY_RETENTION_YEARS` | Night `createApiarySystem` | status `accepted` → `settled` at `endDay` night | `createApiarySystem` | `assertApiaryContracts` recomputes `settlementCents` from kind and fee factor | `contractStatus`, `settlementKind`, `deliveryBasis`, `settlementNote` | see [03-fee-authority.md](03-fee-authority.md) | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/observe-views.ts` | source-verified |
| Repeatable | year boundary | `pollinationOffers` skips a year that already has a contract and emits next-year offers only when allowed | `pollinationOffers`; accept branch | contract rolls to next year or none | Night settlement clears the prior year | invariant accepts settled history | fresh offer ids; stale offer returns fresh id | once keys prevent second settlement | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`; `src/farmbench/engine/apiary-booking-fee.ts` | source-verified |

## Trace detail

- **Discoverability.** `apiaryToolEntries` contains exactly one `manage_bees` definition. Exhaustive
  search for `name: 'manage_bees'` finds only this definition; the description lists all four
  contract actions. There is no placeholder, no shadow alias, and no provider alias required for
  the contract verbs.
- **Schema.** `exportToolSchemas()` was inspected on the current tree: `manage_bees` is a closed
  object with `additionalProperties: false` and admits `action`, `offerId`, `hiveCount`,
  `fieldId`/`field_id`, `cropId`/`crop_id`, `contractId`/`contract_id` and `cancelFeeCents`.
  The canonical key table is `src/farmbench/tools/input-schema-fallbacks.json` plus the audited
  alias list; `normalizeToolArgKeys` maps snake_case aliases to camelCase before the handler reads.
- **Availability.** `manage_bees` has no `prerequisite` or `available` predicate, so
  `availableToolsForState` admits it in morning/afternoon/evening regardless of whether the
  apiary exists. This is intentional because `establish` must be reachable from an empty apiary;
  `apiary` is added to `activeDomains` only after a colony exists.
- **Routing.** `invokeApiaryTool` routes `offers`, `accept_contract`, `cancel_contract` and
  `inspect_contracts` to `manageApiaryContracts`; other actions fall through to `manageBees`.
  `manageApiaryContracts` returns read-only data for `inspect_contracts` and `offers`, and a full
  replacement state for `accept_contract` and `cancel_contract`.
- **Rejections.** Invalid or stale calls return specific registered codes without mutating state.
  `pollinationOffers` returns an explanatory `reason` and an enabling tool when it has no offers.
  `accept_contract` rejects non-positive or non-integer `hiveCount`, over-capacity hives, unknown
  fields and failed stands before writing anything.

## Stage gates

- Exposed: **yes** — one registry entry, correct domain and phase, provider-visible.
- Reachable: **yes** — `manage_bees` is available from the opening state; all contract actions
  are admitted and routed.
- Executed: **yes** — handlers and dispatcher route to the real `manageApiaryContracts`.
- Effective: **yes for contract creation/inspection**; the economic consequence of a contract is
  separately judged in [03-fee-authority.md](03-fee-authority.md).
- Observable & recoverable: **yes** — `inspect_contracts`, observation contract projections and
  specific rejection codes.
- Settled & durable: **yes** — contracts are persisted and validated; settlement runs on Night.
- Repeatable: **yes** — deterministic offer generation and year handling.

## Findings touching this stage

- [PS-02](findings-and-fixes.md#ps-02--critical--paid-pollination-rent-out-is-unreachable) — the
  exposed `offers` payload advertises a per-hive fee that the reachable acceptance path cannot
  collect.
- [PS-05](findings-and-fixes.md#ps-05--low--no-shipped-scenario-or-driver-exercises-the-paid-loop) —
  no shipped scenario/driver exercises the exposed contract lifecycle beyond `inspect`.
- The prior `F100-02` cancel defect is **resolved**: `cancel_contract` is routed and implemented;
  it is not re-reported.


---

## Post-remediation status (2026-12-31)

All findings touching this stage are implemented and verified; see the implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and the commands in [verification.md](verification.md#post-remediation-verification-2026-12-31).
