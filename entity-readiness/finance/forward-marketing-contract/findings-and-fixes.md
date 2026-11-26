# Findings and fixes — forward marketing contract

## F-14 — Medium — `get_contract_settlement` advertises an unregistered enabling tool

`src/farmbench/tools/registry/quotes.ts#getContractSettlementTool:668` returns `enablingTool: 'settle_forward_contract'` for every settlement row. `grep -rnw settle_forward_contract src` finds only that literal; there is no `name: 'settle_forward_contract'` entry. Forward settlement is automatic via `settleDueForwardContracts` (`marketing-contracts.ts:944`, called from `market-system.ts:46`). Observation alerts are validated by `enabling-tool-integrity.ts#validateRegisteredToolReference`, but arbitrary tool-result strings are not, so the dead reference survives.
**Fix:** replace `'settle_forward_contract'` in `src/farmbench/tools/registry/quotes.ts:668` with a registered tool (e.g. `'get_contract_terms'` or `'roll_forward_contract'`), or register a thin read/replay tool that routes to `settleDueForwardContracts`; ideally validate enabling tools in tool results with `validateRegisteredToolReference`.
**Positive:** every `enablingTool` string in tool results resolves via `findTool`. **Negative:** a result naming an unregistered tool fails a registry-containment regression.

## F-07 — Low — cited math symbols live in different files

`contractSettlementCents` is defined in `src/farmbench/engine/specialty-contracts.ts:168` (live caller `tools/registry/markets-specialty.ts:1177`), and `CONTRACT_FALLBACK_FACTOR = 0.8` in `src/farmbench/engine/timing-curves.ts:1013` (live callers `crop-completion.ts:1510`, `harvest.ts`). Both have 0 hits in `src/farmbench/engine/market-sale-paths.ts`, which the prompt cites.
**Fix:** correct the citations; if consolidation is desired, re-export both symbols from `src/farmbench/engine/market-sale-paths.ts` with a live consumer so the cited path resolves.
**Positive:** each cited path/symbol grep resolves. **Negative:** no duplicate divergent settlement factor.

## F-01 — High — generated provider schemas omit contract action arguments

`input-schema-fallbacks.ts` lacks `contractId`-adjacent keys for several actions (e.g. `settlementKind`, `pricingVariant` behavior is read-only here) and `tools/registry.ts#fallbackInputSchema` closes generated schemas. `get_contract_terms`/`get_contract_settlement` do carry `contractId`/`contract_id`, so this entity is less exposed than options/futures.
**Fix:** extend `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` for the contract mutation tools, or hand-write their schemas in `src/farmbench/tools/registry/advanced-systems.ts`/`markets.ts`.
**Positive:** exported schemas contain every handler key. **Negative:** caller-supplied settlement prices remain ignored/clamped.

## F-09 — Medium — partial deadline coverage

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:399-421` publishes `contract_delivery` and `contract_payment`, but no `pending_payment` receivable aging or default-appeal deadline; `appeal_contract_default` exists with required-arg alternatives. Fix: add an `appeal` deadline when a default notice is open, enabling `appeal_contract_default`.
**Positive:** a defaulted contract produces a dated appeal deadline. **Negative:** a settled contract produces none.

## Non-findings (verified)

- Statuses `open|pending_payment|settled|defaulted` exist in `markets.ts:126-130`.
- `recordDefaultReputation` has a live caller here (`marketing-contracts.ts:941,1281`); buyer default is remembered.
- `signForwardContract` clamps caller floors/basis to published bands; no unbounded payable price found.
- No duplicate registrations for contract tools.
