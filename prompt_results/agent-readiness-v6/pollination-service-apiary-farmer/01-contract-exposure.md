# Stage 1 — Contract exposure

**Classification: fully functional.** `manageApiaryContracts` is reachable as the `manage_bees` action verbs `offers`, `accept_contract`, `inspect_contracts` and `cancel_contract`, with a single registry entry, provider-visible schema admitting the required arguments and aliases, and a live handler for every advertised verb. No finding at this stage.

## Complete trace

| Step | Current reality (exact symbol / line) | Evidence class |
| --- | --- | --- |
| Public tool / action | `manage_bees` with `action ∈ {offers, accept_contract, inspect_contracts, cancel_contract}`; registered by `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (order 82, domain `apiary`, action `manage`, phase `M/A/E`); handler `invokeApiaryTool` (`apiary.ts:13-38`) routes all four verbs to `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`registry-apiary-contracts.ts:212`). Description at `apiary.ts:50-51` explicitly names "list, accept and cancel_contract seasonal pollination offers." | source-verified |
| Exact schema | Generated closed schema from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`:1401-1420`) and `#toolArgSchema` (`:1841-1859`). `COMMON_TOOL_ARG_KEYS` (`:1199-…`) admits `offerId`, `hiveCount`, `contractId`, `fieldId`, `field_id`, `cropId`, `crop_id`, `action`, `standPlanId`; `TOOL_ARG_KEYS_BY_NAME['manage_bees']` additionally carries `contract_id` (committed JSON `input-schema-fallbacks.json`, key `tools.manage_bees`). `hiveCount` resolves to `{type:'number'}` via `NUMERIC_KEY_SUFFIX` (`count$`); the handler enforces safe-integer > 0. `TOOL_ARG_ALIASES` (`registry-types.ts:275-289`) maps `contract_id→contractId`, `field_id→fieldId`, `crop_id→cropId`. | source-verified + committed-artifact |
| Registration / availability | `TOOL_REGISTRY` assembled at `src/farmbench/tools/registry.ts:844` with `...apiaryToolEntries` at `:203`; `TOOL_BY_NAME` (`:908-913`) throws on duplicates, so exactly one `manage_bees` entry exists (the sibling `src/farmbench/tools/livestock/bees.ts#beesToolEntries` registers only `get_bee_treatment_guard`). `availableToolsForState` (`:1054-1088`) admits it in M/A/E with no `available`/`prerequisite` gate; `providerVisibleTools` (`:968`), `exportToolSchemas` (`:1157`) and `nonPlaceholderTools` (`:1091-1093`) expose it (not a placeholder). | source-verified |
| Handler | `manageApiaryContracts`: `inspect_contracts` → `{contracts: state.apiaryContracts ?? []}` (`:219-225`); `offers` → `pollinationOffers` (`:226-254`, `:59-208`); `cancel_contract` → once-keyed refund + seam release + contract removal (`:255-345`); `accept_contract` → validation, colony selection, seam stamping, deposit posting, contract append (`:346-579`). Unknown action → `VALIDATION_ERROR` (`:580`). | source-verified |
| Engine mutation | Offer generation reads calibrated fee (`calibratedPollinationFeeCentsPerHive()`, `:172-175`) and field bloom windows (`:71-135`); acceptance mutates `apiaryContracts`, `apiarySeams`, `ledger` and `finance.cashCents` (`:552-578`); cancellation mutates `apiaryContracts`, `apiarySeams`, `ledger`, `finance.cashCents` (`:319-344`). Handlers return replacement `FarmState`; the dispatcher commits after guards. | source-verified |
| Scheduler / Night caller | Not required for exposure: the tools are synchronous mutations. The Night consumer of the accepted contract is `src/farmbench/engine/bees.ts#createApiarySystem` (`:1559-1589`, `:1703-1876`), wired once through `src/farmbench/engine/systems.ts:186`. | source-verified |
| Persisted state / invariants | `apiaryContracts?: readonly ApiaryPollinationContract[]` (`engine/state/types.ts:486`); `assertApiaryContracts` (`invariants-livestock.ts:763-864`) runs from `assertStateInvariants` (`invariants.ts:165`) at every phase boundary. | source-verified |
| Observation / alert | `inspect_contracts` is itself the read route; `src/farmbench/tools/registry/diversification.ts:442-452` and `:694` publish `{id, status}` per contract in the apiary status slice; `get_field_status` pollination block (`registry/observability.ts:765-807`) publishes hive/factor detail. | source-verified |
| Ledger / NAV settlement | Deposit at acceptance posts `debit cash / credit custom_work` under `pollinationDepositOnceKey` (`registry-apiary-contracts.ts:520-540`); cash synced from `accountBalanceCents(ledger,'cash')` (`:561`). Cancellation reversal posts `debit custom_work / credit cash` under `pollinationDepositRefundOnceKey` (`:295-318`). Final settlement is the apiary system's once-keyed posting (`bees.ts:1912-1951`). | source-verified |

## Evidence matrix

| Claim | Check | Result | Class |
| --- | --- | --- | --- |
| Exactly one `manage_bees` registration | `apiaryToolEntries` spread once; `TOOL_BY_NAME` duplicate throw | Pass | source-verified |
| Correct phase/domain/provider visibility | `M/A/E`, `apiary`, `placeholder !== true`, no `available` gate | Pass | source-verified |
| All four verbs routed | `invokeApiaryTool` action set at `apiary.ts:20-27`; handler branches at `:219`, `:226`, `:255`, `:346` | Pass | source-verified |
| Schema admits offer id, field id, positive hives, contract id | `COMMON_TOOL_ARG_KEYS` + generated `manage_bees` keys + alias map | Pass | source-verified + committed-artifact |
| No placeholder/shadow registration | `beesToolEntries` registers `get_bee_treatment_guard` only | Pass | source-verified |

## Notes

- The provider schema for `manage_bees` uses the canonical camelCase `offerId`/`hiveCount`/`contractId` (plus `contract_id` alias); no snake_case `offer_id`/`hive_count` alias is exposed. The handlers read the canonical keys directly, so every advertised verb is expressible. This matches the documented "alias pairs expose one snake_case key" canonicalization in `CHANGELOG.md` and is **not** a gap.
- `inspect_contracts`, `offers`, `accept_contract` and `cancel_contract` all return non-destructive envelopes on bad input (`VALIDATION_ERROR`, `NOT_FOUND`, `STALE_OFFER`, `DUPLICATE_YEAR`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`, `INSUFFICIENT_FUNDS`, `POLLINATION_WINDOW_ELAPSED`); retry/recovery paths are named in the result data (e.g., `freshOfferId`, `enablingTool: 'sell_product'`).
