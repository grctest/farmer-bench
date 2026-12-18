# Verification and limits — option position

## Checked (source-first, current tree)

- Design docs: all non-test Markdown directly under `lat.md/` read, with focus on `finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`; plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/`/`deferred/` not used for status.
- Engine: `src/farmbench/engine/options.ts` (full file: premium quote/catalog floor/default volatility 20, standing factor, expiry series, open validation, intrinsic/time/mark helpers, exercise decision, settlement and cash-flow conversion, margin call, bounded helpers), `src/farmbench/engine/financial-lifecycle.ts` (auto-settlement and margin sweep), `src/farmbench/engine/market-system.ts` (Night mark/margin callers, `optionMarkOf`, `nightlyPositionMarks`, `futuresMaintenanceFloorCents`, `futuresMarginAssetCents`, market Night branch lines 549–558), `src/farmbench/engine/reputation.ts` (`COUNTERPARTY`, multipliers, `getReputationScore`, `adjustReputation`, `recordDefaultReputation`, `recordProcessorStanding`), `src/farmbench/engine/lender.ts` (covenant thresholds/day 306, `lienSaleGuard`, `lienSaleStatusForLot`), `src/farmbench/engine/tick.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts`, `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/catalog` option contract data and schema.
- Tool layer: `src/farmbench/tools/registry/advanced-systems.ts` (`get_options`, `open_option`, `settle_option`, `advancedSystemsToolEntries`), `quotes.ts#getOptionContracts`, `finance.ts` option deadlines, `registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`, required args), `schema-extras.ts#schemaWithExtraArgs`, `input-schema-fallbacks.ts` (option arg keys and echo disposition), `registry-types.ts#numberArg`, `tool-codes.ts`, `runner/dispatcher.ts#invokeToolCore`.
- Prior report in the target folder was read only as a historical lead; OP-01–OP-05 and prior OPT-A/OPT-B were re-derived from today's source (see "Resolved since prior audit").
- No repository file outside `prompt_results/entity-readiness/finance/option-position/` was written; no source, test, catalog, config or `lat.md/` file was modified.

## Not run

- No `bun test`, `npm test`, check chain, CI, linter or typecheck. Runtime behavior was **not re-probed** (no operator authorization for the fixed-seed dispatcher probe). No live model provider or LLM API was invoked. No subagents were spawned.
- Persona record remains seed `1`, default ruleset, standard opening scenario, 365-day horizon, used only to frame source-derived reasoning; no runtime evidence is claimed from it.
- Committed artifacts are dated evidence, not proof that today's source behaves identically, and none were used to establish a current finding.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All nine stage verdicts, all six findings, the resolved-item cross-check |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prior report (`04d291f4c`) and prompt caveats OP-01–OP-05, cross-checked only |

## Confidence

- High on the pricing/settlement math, once-only settlement, registration/uniqueness, observation surfaces and invariants: all are direct symbol reads.
- Medium on OPT-A's intended counterparty (docs describe a generic "counterparty", so the processor-key choice may be deliberate but is semantically misattributed) and on OPT-B's reachability (source arithmetic proves the rollover; no runtime probe confirmed a dispatcher call path).
- Low on economics: no authorized fixed-seed run, so neither technical support nor profitability is claimed for a specific seed beyond source arithmetic.
