# Stage 7 — Tools and price

The agent needs `diversificationToolEntries` to expose build and settlement through the public dispatcher, and it must be impossible to override the engine's price with a caller-supplied one. Both hold. All five biogas/diversified mutation tools plus `get_enterprise_status` are registered in the canonical registry, gated to interactive phases, and route through `invokeToolCore`, which validates arguments and commits returned state. The biogas handlers read no price argument, so the engine-derived flat quote is always used; the general crop sale path separately rejects caller marks in `settledLotPriceCents`.

## What works

- `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:30-416`) declares `build_digester` (order 133), `settle_biogas_revenue` (134), `apply_digestate` (135), `get_enterprise_status` (136), `retire_enterprise` (137), plus agritourism/energy tools. It is spread once into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:168`; no duplicate names were found for these tools. [[lat.md/tool-catalog#Tool catalog#Info, compliance, and systems]]
- Dispatcher reachability is complete: `findTool` → `TOOL_BY_NAME` (`registry.ts:411-448`), phase `'M/A/E'` maps through `isToolAvailableInPhase` (`registry-types.ts:108-126`), night mutations are blocked with `PHASE_NOT_ALLOWED` (`src/farmbench/runner/dispatcher.ts:1001-1022`), args are validated at `:1148-1171`, and `tool.invoke` runs at `:1308-1318` with `result.state` committed at `:1368`. Unregistered result codes fail closed at `:1337-1350`.
- `apply_digestate`'s `fieldId`/`field_id` argument is expressible through the generated schema: `fieldId` and `field_id` are in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:264-268`) merged by `fallbackArgKeysFor` (`registry.ts:338-342`). `build_digester` and `settle_biogas_revenue` need no arguments, so their no-arg handlers are appropriate. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Caller price cannot override the engine quote.** The biogas handlers ignore all args (`diversification.ts:153,178`), so a `priceCents` key — accepted by the broad generated validation schema (`registry.ts:214-231`; key listed at `input-schema-fallbacks.ts:342`) — never reaches `settleBiogasRevenue`, which posts the fixed 400,000 cents (`diversified-enterprises.ts:771-779`). For crop sales the rejection is explicit: `settledLotPriceCents` documents that "neither input can be set by a sale caller, so no caller mark can mint money" (`src/farmbench/engine/market-sale-paths.ts:101-107`) and clamps lot values to the graded market quote (`:154-186`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- Dry-run support is safe: domain `markets` is in `DRY_RUN_DOMAINS` (`registry.ts:191-202`), so `withDryRun` (`src/farmbench/tools/dry-run.ts:60-68`) clones state only when `dry_run === true`; normal calls mutate live state.

## What is broken or missing for an AI agent

- **Caller price is ignored, not rejected.** A provider that passes `priceCents: 999999999` to `settle_biogas_revenue` gets a successful `OK` with the engine quote, not a `VALIDATION_ERROR` or an explicit "caller price ignored" field. The outcome is safe but unobservable: the agent cannot tell from the acceptance whether its price was honored. Add a `ignoredArgs: ['priceCents']` note or reject the key for these tools.
- **No quote-before-sale read for biogas.** Crop sellers can inspect market prices; `get_enterprise_status` returns `annualRevenueCents` only for existing digesters (`diversification.ts:236-240`), and the published `energyEconomics` block covers solar/wind only (`:252-260`). Before building, the agent must read the digester opportunity label or source constants to learn the 400,000-cent terms.
- The phase declaration `'M/A/E'` excludes night and reflection; settlement cannot be scheduled as a Night close, so an agent that runs out of interactive rounds before calling it forfeits the year. No alert warns of this (Stage 4).
- `retire_enterprise` accepts a caller-supplied `enterpriseId` target string and silently removes assets with no cash; combined with the ignored-price behavior, the mutation/notice boundary is blurrier than for graded sales.

## How to fix

- In `settle_biogas_revenue` and `build_digester` handlers, reject or echo any caller-supplied `priceCents`/`revenueCents` with `code: 'VALIDATION_ERROR'` or `data.ignoredArgs`, making engine-price authority auditable.
- Add a `biogasQuoteCents` and `digesterCapitalCents` read to `get_enterprise_status` (or `get_profit_levers`) so the agent can price the contract before building, and emit a pre-sale deadline alert.
- Document in [[lat.md/tool-domains#Tool domains#Result codes]] that domain rejections such as `SCALE_NOT_MET`, `PRECONDITION_FAILED` and `ALREADY_SETTLED` map to `rejected` status, so providers can distinguish them from harness errors.

## Evidence

Source-verified: `diversification.ts:30-416,153,178,236-260`; `registry.ts:168,191-202,214-231,338-342,411-448`; `registry-types.ts:108-126`; `dispatcher.ts:1001-1022,1148-1171,1308-1350,1368`; `input-schema-fallbacks.ts:264-268,342`; `dry-run.ts:60-68`; `market-sale-paths.ts:101-107,154-186`; `diversified-enterprises.ts:771-779`. The seed-1 dispatcher/driver probe succeeded but called only crop/livestock tools; reachability and price authority are therefore established by the verified caller chain and unit tests (`diversified-enterprises.test.ts:101-116`), not by a runtime biogas price-injection attempt.
