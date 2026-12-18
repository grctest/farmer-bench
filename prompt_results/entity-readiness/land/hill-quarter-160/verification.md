# Verification and limits — `hill_quarter_160`

## Persona record

Seed `1`, default `standard` ruleset, `standard` opening scenario, 365-day horizon. The persona is an agent weighing a 160-acre soil-class-C quarter at 340,000¢/acre against lime, amendments, cover crops, tile drainage, rent and sale paths. No fixed-seed dispatcher probe was authorized; **runtime behavior was not re-probed**. Claims derived from source arithmetic (e.g. reserve ≈ 8,922¢/ac, tile ≈ 15,200,000¢) prove cost/reachability structure only, not runtime success.

## Checked (source-first)

- Design docs: all non-test Markdown directly under `lat.md/` read or grepped for land/lease/soil/zone/score intent, with `land-water.md`, `scoring.md`, `finance.md`, `finance-night.md`, `crops.md`, `engine-support.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `core-primitives.md`, `state-model.md`, `invariants.md` and `simulation.md` as the primary intent sources; root `README.md` and `CHANGELOG.md` surveyed. `plans/` and `deferred/` were not used for status.
- Registry path: `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#isAgentAdmitted`, `#toolViewFor`; `runner/dispatcher.ts#invokeTool`, `#invokeToolCore`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`. Duplicate registry names throw at construction; no placeholder/shadow registration for the audited tools.
- Data/state: `catalog/data/parcels.json`, `catalog/data/land-auctions/auctions.json`, `catalog/parcels.ts#parseParcelCatalog`, `engine/state/land-state.ts`, `engine/state/field-state.ts`.
- Engine: `parcel-transfers.ts`, `lease-engine.ts`, `lease-shared.ts`, `leases.ts`, `soil.ts`, `soil-grading.ts`, `field-history.ts`, `field-zones.ts`, `tile-drainage.ts`, `scoring.ts`, `yield.ts`, `crop-completion-harvest.ts`, `state/invariants.ts`, `active-domains.ts`, `scenario.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `realism/zone-observation.ts`, `finance-system.ts`, `financial-lifecycle.ts`, `finance/lending-night.ts`, `finance/obligations-night.ts`, `finance/transfers-night.ts`.
- Tool handlers: `tools/registry/leases.ts`, `tools/registry/land-auctions.ts`, `tools/registry/observability.ts`, `tools/registry/field-work.ts`, `tools/registry/infrastructure.ts`, `tools/registry/advanced-systems.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-lime.ts`.
- Caller search: repository-wide grep for every named helper in the prompt; advisory-vs-live status resolved from callers, not from doc claims alone.
- No repository file outside `prompt_results/entity-readiness/land/hill-quarter-160/` was written. No source, test, catalog, config or `lat.md/` file was modified.

## Not run

- No `bun test`, check chain, CI, or test harness of any kind (operator prohibition).
- No live model provider / LLM API call.
- No fixed-seed dispatcher probe (no operator authorization); runtime **not re-probed**.
- No state snapshot/replay execution; persistence claims are from code structure and committed artifacts only.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All stage traces, all five findings, all "Resolved since prior audit" re-checks. |
| committed-artifact | Catalog prices, provenance (`estimate`/`low`), auction window, scripted-reference note; dated evidence, not proof of today's runtime. |
| runtime-probed | none |
| historical | Prior report (`04d291f4c`) finding IDs LAND-A..E and prompt caveats L-01..L-07; used only as leads and cross-checks. |

## Severity tally

Critical 0 · High 0 · Medium 3 (HQ-01, HQ-02, HQ-03) · Low 2 (HQ-04, HQ-05). Overall **Partially functional**; technical support **Partially functional**; economic viability **Not verifiable**.

## Confidence

High on structural presence/absence, caller wiring and arithmetic derived from current source. Low on economic outcome and on any claim that a dispatcher path succeeds at runtime. HQ-05 is explicitly out of scope for this parcel and is retained only for cross-audit consistency.
