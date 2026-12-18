# Stage 6 — Tool route

Question: do `open_option` and `settle_option` dispatcher actions mutate real state and post cash?

## What the docs say

- `lat.md/tools.md` (Dispatcher sessions): `invokeToolCore` validates, then a handler returns a replacement `FarmState` that the dispatcher commits only after validation and idempotency checks; a mutation is the sole path to state change.
- `lat.md/tool-catalog.md` (Water and advanced systems): `advanced-systems.ts#advancedSystemsToolEntries` adds negotiation, options, ecosystem markets and supply shocks.
- `lat.md/tool-domains.md`: the provider-facing `inputSchema` is the closed per-tool schema; the dispatch-only `validationInputSchema` is the broad per-domain key set Ajv enforces at invoke time.

## What the code does

- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` registers `#optionsTool` (`get_options`), `#openOptionTool` (`open_option`) and `#settleOptionTool` (`settle_option`), all phase `*`, none availability- or prerequisite-gated.
- `open_option` (`#openOptionTool`): resolves the contract from the catalog, validates side/quantity/strike, resolves the listed expiry series (`optionContractExpirySeries`), caps a requested expiry to the series, prices from the engine close, posts premium (`marketing`/`cash`, sign by side) and short margin (`margin`/`cash`), posts an exchange fee with `onceKey option-exchange-fee:<id>:open`, and returns a new state with `options.positions` plus cash from `accountBalanceCents(ledger, 'cash')`. It rejects with `INSUFFICIENT_FUNDS` when `cash + cashDelta − fee < 0`.
- `settle_option` (`#settleOptionTool`): refuses an unknown or already settled position, refuses an open short before expiry, re-derives exercise from engine moneyness, ignores caller `underlyingPriceCents`/`exercise`, posts the settlement cash delta and the margin release, posts the settle-side exchange fee, and replaces the position with the settled one.
- Dispatcher chain: `src/farmbench/runner/dispatcher.ts#invokeToolCore` → `findTool` → `isAgentAdmitted` → phase gate → `validateToolArgs` → `tool.invoke` → `assertStateInvariants` / `assertNoCatalogReferences` → commit. Both option tools are real mutations, not no-ops or notices.

## Provider-schema findings (schema-probed, live `exportToolSchemas()`)

1. **`open_option` cannot express `contractId`.** Its top-level `properties` contain `contract_id` but not `contractId`, while `additionalProperties: false`. Its own `allOf` requires `contractId` *or* `contract_id` with inline `properties`, but `additionalProperties` does not see inside `allOf`, so a strict provider validator rejects the camelCase key it advertises. The snake_case key works because `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` maps `contract_id → contractId` at the invoke boundary. (`settle_option` is fine: `positionId` is in its top-level properties.)
2. **`get_option_contracts` cannot express its own handler inputs** (`cropId`, `strikeCentsPerUnit`, `daysRemaining`) under `additionalProperties: false`; see stage 1. It advertises `contract_id`, which the handler never reads.
3. Both schemas are otherwise reachable: `quantity`, `strikeCentsPerUnit`, `side`, `expiresDay`, `expiresYearIndex`, `positionId` are expressible, and `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts` enforces the required alternatives at dispatch.

## Fixes

- Project required-alternative keys into top-level `properties` in `src/farmbench/tools/registry.ts#withRequiredArgs` (or drop `additionalProperties: false`), so the schema does not contradict its `allOf`.
- Add the missing `get_option_contracts` keys and remove the unused `contract_id`.
- Keep `open_option`'s pre-trade `INSUFFICIENT_FUNDS` check; mirror an equivalent guard (or payable route) on the margin/settlement postings (stage 5).
