# Stage 7 - Tools and price

Call `diversificationToolEntries` entries through the dispatcher; confirm a caller-supplied price is rejected and the engine-derived quote is used.

## Design intent

- `lat.md/tools.md#Tool contracts and perception` - provider schemas derive from handler keys and filter caller-price aliases from `IGNORED_SALE_PRICE_ARGS`; `lat.md/tool-domains.md#Result codes` and `#Schema fallbacks#Ignored argument policy` - every declared argument is honoured, echoed in `ignoredArgs`, or rejected with `unsupportedArgs`.
- `lat.md/tool-catalog.md#Info, compliance, and systems#Community, events, and diversification` - `diversificationToolEntries` registers the diversified-enterprise tools.

## Live trace

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`:148`) is spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:195`).
- All entries are phase `M/A/E` (status read `'*'`) with no `available` predicate or `prerequisite`, so they are exposed whenever the phase matches.
- Generated schemas come from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and the per-tool table in `input-schema-fallbacks.json`; dispatch validation is `src/farmbench/runner/tool-validation.ts#validateToolArgs` (`:252-327`).
- `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` (`:157-184`) appends attempted `REJECTED_PRICE_ARG_KEYS` to `ignoredArgs` after a successful handler.

## Probe (seed 1 and schema-only)

Registry/schema probe:

```
{"name":"build_digester","registered":true,"phase":"M/A/E",
 "providerSchemaKeys":["action","collateralValueCents","collateral_value_cents","guardianHerdId",
 "guardian_herd_id","herd_id","offFarmHours","structure_id","unitStructure","verb","dry_run"]}
{"name":"settle_biogas_revenue","registered":true,"phase":"M/A/E",
 "providerSchemaKeys":["action","benchmarkRevenueCentsPerAcre","contract_id","dueYearIndex",
 "fromDay","verb","year","yearIndex","dry_run"]}
{"name":"apply_digestate","registered":true,"phase":"M/A/E",
 "providerSchemaKeys":["action","field_id","nitrogenForm","nitrogenTiming","residueViolation",
 "soilMoistureMm","soilNSupplyLbAc","soilTempC","verb","dry_run"]}
```

Dispatch validation (`validateToolArgs`):

```
{"name":"settle_biogas_revenue","args":{"benchmarkRevenueCentsPerAcre":999999},"ok":true,"unsupportedArgs":[]}
{"name":"settle_biogas_revenue","args":{"dueYearIndex":5,"yearIndex":5},"ok":true,"unsupportedArgs":[]}
{"name":"build_digester","args":{"herd_id":"H-001","structure_id":"ST-1"},"ok":true,"unsupportedArgs":[]}
{"name":"apply_digestate","args":{"fieldId":"F-001","soilNSupplyLbAc":500},"ok":true,"unsupportedArgs":[]}
```

Price alias through the live dispatcher:

```
{"tool":"settle_biogas_revenue","args":{"priceCents":777},"ok":true,
 "data":{...,"revenueCents":1000000,"flatCashCents":1000000,
         "digestateCoproductCents":2000,"ignoredArgs":["priceCents"]}}
```

## Verdict

**Exposed and reachable; price authority is engine-owned, but the declared argument surface over-promises.**

## What works

- `build_digester`, `settle_biogas_revenue`, `apply_digestate` and `get_enterprise_status` all resolve through the dispatcher.
- A caller `priceCents` cannot change the settlement: the engine constants are used and the attempted key is echoed in `ignoredArgs`.
- The settlement amount is not a caller input anywhere in the handler.

## What is broken or missing

1. **Silent ignored arguments** (BR-09): the provider schemas advertise `benchmarkRevenueCentsPerAcre`, `dueYearIndex`, `yearIndex`, `contract_id`, `herd_id`, `structure_id`, `soilNSupplyLbAc`, `nitrogenForm`, `nitrogenTiming` and more. `validateToolArgs` accepts them (`ok: true`, no `unsupportedArgs`), the handlers never read them, and the results never echo them. `benchmarkRevenueCentsPerAcre` is especially misleading: it looks like a revenue authority. The policy only catches these under `FARMBENCH_STRICT_SCHEMAS=1` because the default handler surface is the same fallback key set (`input-schema-fallbacks.ts#handlerArgSurfaceFor` `:680-698`).
2. No tool-level `enablingTool` in the schema tells an agent what a successful digester build unlocks; the descriptions are one line.
3. `get_enterprise_status` has no `action` key and ignores every filter it advertises.

## Fix

- Either trim `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` for these tools to keys the handlers read, or have each handler echo supplied-but-unread keys in `ignoredArgs` (matching `assertSourceDerivedArgs`).
- Add explicit descriptions: "caller price/quantity/benchmark arguments are ignored; the flat contract and state-derived digestate quantity are authoritative".
- Add `enablingTool`/`nextTool` hints to the digester tool descriptions.
