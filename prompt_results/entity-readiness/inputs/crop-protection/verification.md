# Verification — crop protection SKUs

## Configuration

- Persona: seed `1` (declared), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon (four phases/day, 1,460 ticks).
- Evidence classes used: **source-verified** (derived from current `src/` and non-test `lat.md/`), **committed-artifact** (dated files, not re-run), **runtime-probed** (none), **historical** (prior report in the same folder, leads only).
- Runtime behavior was **not re-probed**. No fixed-seed dispatcher probe was run (no explicit operator authorization). No `bun test`, check chain, CI, or live model provider was invoked.

## Read (design docs first)

All non-test Markdown directly under `lat.md/` was scoped; the current implementation map (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`) was read in full, along with `crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`, `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `simulation.md`, `invariants.md`, `compliance-trade.md`, `scheduler.md`, `catalog.md`, `state-model.md`, `core-primitives.md`, `lat.md`, and root `README.md` / `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status.

## Read (source anchors)

Product-catalog files: `catalog/data/products/crop_protection.json`, `catalog/products.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`; `engine/application-constraints.ts`, `engine/crop-operations.ts`, `engine/crop-completion.ts`, `engine/agronomy.ts`, `engine/pests.ts`, `engine/sprayer-hygiene.ts`, `engine/community.ts`, `engine/certifications.ts`, `engine/input-market.ts`, `engine/fertilizer.ts`, `engine/soil.ts`, `engine/soil-amendments.ts`, `engine/varieties.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`; `tools/registry/field-work.ts`, `tools/registry-work-orders.ts`, `tools/work-order-planning.ts`, `tools/work-order-label-checks.ts`, `tools/registry/inputs.ts`, `tools/registry/w3-read-tools.ts`, `tools/registry/observability.ts`, `tools/registry/community.ts`, `tools/registry/types.ts`, `tools/registry-types.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`; `runner/personas.ts`, `runner/lifecycle-drivers-environmental.ts`.

## Method

Started at `TOOL_REGISTRY`, followed `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `normalizeToolArgKeys`/`validateToolArgs` and `invokeTool`, then handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of each named helper and for duplicate registrations, caller-controlled economics, alias/units/integer handling, phase/horizon boundaries and persistence. Prior findings were used only as leads and re-derived from current source.

## Not done

No tests, test harness, check chain, live provider, or fixed-seed dispatcher probe. Committed artifacts were not treated as proof of today's runtime behavior. The economics gate (stage 8) is therefore **not verifiable** here; only source-derived cost bounds are reported.

## Result

- Overall: **Partially functional**.
- Technical support: fully functional stages 1, 2, 4, 5, 6; partially functional stages 3 and 7; stage 8 not verifiable.
- Economics: **not established** (no positive-profit delta evidenced for crop protection SKUs on the declared seed).
- Findings: 0 Critical, 0 High, 3 Medium (CP-1, CP-2, CP-3), 1 Low (CP-4).
