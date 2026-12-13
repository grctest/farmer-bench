# Stage 1 - Orientation

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Input market read is a registered, phase-free observation tool | source-verified | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/engine/input-market.ts#inputMarketObservation` | Present; quote derives from catalog/stock/shocks/standing, not caller price |
| Field status read is registered | source-verified | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | Present (`get_field_status`) |
| Profit levers read is registered | source-verified | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | Present (`get_profit_levers`) |
| Farm observation is registered | source-verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/observe.ts#buildObservation` | Present (`get_observation`) |
| Cheapest seed lot is visible | source-verified | `src/farmbench/engine/input-market.ts#inputMarketQuote`, `src/farmbench/catalog/data/products/seed.json` (`seed-cut_flowers`, 8c/seed; `plug-cut_flowers`, 45c/cell) | Quote lists unit price, stock, in-transit and ETA; seed vs plug are separate products |
| Stand/quality state is visible | source-verified | `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` | Flower margin/cull view published; stand quality through field status |
| Next enabling tool is disclosed | source-visible | `src/farmbench/engine/input-market.ts#REFUGE_ENABLING_TOOL`, `src/farmbench/engine/observe-alerts.ts` | Alerts name `order_input`/`hold_flowers`/`build_structure` where applicable |

## Trace

- Public tool/action and schema: `get_input_market` (action `get_input_market`), `get_field_status`, `get_profit_levers`, `get_observation`; generated schemas via `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability predicate: one entry each in its domain array; `availableToolsForState` filters by phase/domain. These reads are phase `'*'` in their groups.
- Handler: thin projections in `src/farmbench/tools/registry/market-input-read.ts#inputMarketExtras`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/profit-levers.ts`.
- Engine mutation: none (read-only).
- Scheduler/Night caller: not applicable.
- Persisted state and invariants: reads persisted input market, fields, finance; mutates nothing.
- Observation/alert: `buildObservation` aggregates the same slices.
- Ledger/NAV settlement: not applicable (no posting).
- Repeatability: reads are idempotent.

## Gate verdict

Exposed: yes. Reachable: yes (phase-free reads). Executed: read-only. Effective: yes - the agent can see seed prices and stand state before buying. Observable/recoverable: yes. Settled/durable: n/a. Repeatable: yes.

Stage verdict: fully functional for the orientation purpose (source-verified).
