# Verification — `organic_transitional`

Audit date 2026-12-18. Prompt:
`prompts/plan-prompt/certification-02-organic-transitional.md`.

## Fixed context recorded

| Knob | Value |
|---|---|
| Seed (recorded; not evaluated) | `organic-transitional-audit-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Spatial / livestock | 1 m cells, zones + grid; `individual` detail |

## Checked (source-first)

- Design docs: all non-test Markdown directly under `lat.md/` that bear on this entity,
  including `compliance-trade.md`, `information-programs.md`, `marketing-channels.md`,
  `events-markets.md`, `finance-night.md`, `finance.md`, `scoring.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `catalog.md`, `catalog-domains.md`,
  `catalog-loaders.md`, `architecture.md`, `simulation.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `enterprise-economics.md`, `tools.md`, `error-model.md`,
  `season-workflows.md`, `design-decisions.md`, `invariants.md`, `state-model.md`,
  `state-seams.md`, `persistence.md`, `persistence-formats.md`, `provenance-integrity.md`,
  `validity.md`, `validity-evidence.md`, `glossary.md`, `agent-memory.md`, `testing.md`,
  `public-api.md`, `api-barrels.md`, `cli-and-operations.md`, `cli-commands.md`,
  `core-primitives.md`, `environmental-systems.md`, plus root `README.md` and `CHANGELOG.md`.
- Catalog: `src/farmbench/catalog/data/certifications/certifications.json`,
  `src/farmbench/catalog/data/crops/corn.json`.
- Engine: `src/farmbench/engine/certifications.ts` (all 1,223 lines),
  `src/farmbench/engine/state/compliance-state.ts`,
  `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`,
  `src/farmbench/engine/observe-views.ts#salesView`,
  `src/farmbench/engine/observe-alerts.ts#namedDeadlines`,
  `src/farmbench/engine/compliance.ts#complianceRequirements` + `#recordViolation`,
  `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`,
  `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/systems.ts`,
  `src/farmbench/engine/scoring.ts` NAV bucket, `src/farmbench/engine/markets.ts#marketCrop`
  and `#sellSpotLot`, `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`,
  `src/farmbench/engine/marketing-contracts.ts` forward delivery,
  `src/farmbench/engine/lease-engine.ts#settleDueCropShare`,
  `src/farmbench/engine/labour-management.ts#applyCertificationInspection`,
  `src/farmbench/engine/programs.ts#programStackingConflict`.
- Tools: `src/farmbench/tools/registry/certification.ts` (all 508 lines),
  `src/farmbench/tools/registry/compliance.ts#reinstate_certification`,
  `src/farmbench/tools/registry/labor.ts` (records-filing and audit packet),
  `src/farmbench/tools/registry/markets.ts`,
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts`,
  `src/farmbench/tools/registry/markets-specialty.ts`,
  `src/farmbench/tools/registry/market-channels.ts`,
  `src/farmbench/tools/registry/logistics.ts`,
  `src/farmbench/tools/livestock/registry-livestock-sales.ts`,
  `src/farmbench/tools/registry/community.ts`,
  `src/farmbench/tools/registry/advanced-systems.ts`,
  `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines`,
  `src/farmbench/tools/input-schema-fallbacks.ts`.
- Committed artifacts: `docs/reference/tools/certification.json`,
  `docs/reference/tools/compliance.json` (`reinstate_certification` entry).
- Tests were **read** for intent only (not run):
  `tests/unit/entity-readiness/contractors-certification-auditor.test.ts`,
  `tests/unit/admin-fixes-certification.test.ts`.
- Prior report ids in the target folder were read only to preserve ids; no prior report was
  used to establish current status.

## Not checked / not run

- **No tests, no `bun test`, no check chain, no lint/typecheck.**
- **No live model provider** and no dispatcher/engine probe; no fixed-seed 365-day run.
- Runtime behavior is therefore **not re-probed**: seeded audit draws, actual premium cash
  deltas, persistence across a second season and farm-level profitability are unproven.
- The 730-day second-season path was not executed (the scored horizon is 365 days).
- Web/operator UI surfaces were not audited beyond their documented read paths.

## Evidence classes

- **source-verified** — read from current source in this pass (most findings).
- **committed-artifact** — `docs/reference/tools/certification.json`,
  `docs/reference/tools/compliance.json`; dated evidence, not proof of today's runtime.
- **runtime-probed** — none.
- **historical** — carried finding ids (CER-01..09); never used as current status.

## What a source-only audit can and cannot establish

It can establish defects and impossibilities: a missing call site, a per-sale cap with no
cumulative state, a marker prefix misclassified as a program, a duplicate record satisfying
a count, or the arithmetic showing one sale cannot recover the fee. It cannot establish
that a dispatcher path succeeds or that the seeded draws behave as expected; no such claim is
made here.
