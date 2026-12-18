# Stage 3 — Purchase exposures

**Question:** are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` exposed, routed and real cash debits under `--seed 1`?

Docs: `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/precision-agronomy.md#Scouting` and `#Strip trials`, `lat.md/tool-plumbing.md#System tool groups#Information economy`, `lat.md/tool-domains.md#Registry groups`, `lat.md/tools.md#Tool registry`.

## What works

- **Exposed.** `src/farmbench/tools/registry.ts#orderedTools` spreads `...infoEconomyToolEntries` at L145 and `...infoValueToolEntries` at L146 into `TOOL_REGISTRY`. All four purchase tools are `domain: 'observe'`, `phase: '*'` (`info-economy.ts` L275–L280, L467–L474, L626–L633, L863–L870), so `availableToolsForState` applies no enterprise gate and they are callable in every interactive phase and reflection reads. Their names are in `#INFORMATION_DOMAIN_TOOL_NAMES` (registry.ts L221–L229), which the provider prompt uses to guarantee visibility.
- **Routed.** Live caller chain: provider/direct call → `src/farmbench/runner/dispatcher.ts#invokeTool` → `invokeToolCore` guards (round budget, schema via `runner/tool-validation.ts#validateToolArgs`, alias normalization via `registry-types.ts#normalizeToolArgKeys`) → `TOOL_BY_NAME` handler `.invoke` → replacement `FarmState` committed with `stateHash`. Handlers never write directly to the live run.
- **Real cash debits.** Each handler checks `state.finance.cashCents` and returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`; on success it calls `src/farmbench/tools/registry/info-common.ts#payCash` → `ledger.ts#postLedgerEntry` and recomputes `finance.cashCents` from `accountBalanceCents`. `buy_sensor` posts to `equipment` (a capitalized asset), the other three to `professional_fees`.
- Prices are catalog-owned, not caller-set: `subscribe` rejects caller `noiseMultiplier`; `buy_sensor` validates against `SENSOR_CATALOG` (`UNKNOWN_ID` + available list) and caps quantity 1–10; `scout_field_visit` validates focus to a closed five-value set; `run_strip_trial` validates 2–6 replicates and 1–3 years. Sensor residual is priced at or below purchase cost (`info-sensors.ts#sensorResidualCents`), so installing cannot mint NAV.

## What is broken / missing for an AI agent

- These mutations are in the `observe` domain, which `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` deliberately excludes from dry-run wrapping (see `lat.md/tool-domains.md#Dry run`). An agent cannot preview a purchase against cloned state to see the resulting cash/NAV delta before committing; it must rely on the static pricing read.
- No runtime A/B was executed here (operator constraint), so "real cash debit under `--seed 1`" is established by the handler/ledger chain, not by an observed transcript.

## How to fix

1. Do **not** add the whole `observe` domain to `DRY_RUN_DOMAINS` (that would make read tools accept `dry_run`, which the docs call a validation error). Instead wrap the four write entries individually with `src/farmbench/tools/dry-run.ts#withDryRun` so `dry_run: true` previews cost and state delta on a `structuredClone`.
2. When a fixed-seed probe is authorized, record the dispatcher calls for all four tools and assert `finance.cashCents` decreases by exactly the catalog price and that a `professional_fees`/`equipment` posting appears with a monotonic `POST-` sequence id.

No runtime probe was run; this stage is source-verified only.
