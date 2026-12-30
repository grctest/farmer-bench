# Verification

Static re-verification on 2026-12-28 against the current `src/`, `lat.md/`,
root `README.md` and `CHANGELOG.md` tree. No runtime probe, `bun test`, full
check chain or live model provider was run.

## Scope executed

1. Read all non-test Markdown directly under `lat.md/` (excluding
   `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
   `CHANGELOG.md`, before consulting any prior audit.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeTool` → handler → engine mutation → tick/Night → observation →
   ledger/scoring → invariants.
3. Inspected current source for `release_beneficials`, `beneficials.ts`,
   `agronomy.ts`, `pests.ts`, `phenology.ts`, `crop-completion-harvest.ts`,
   `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `tick.ts`,
   `invariants-extra.ts`, `input-schema-fallbacks.ts`, the catalog data and
   committed tests. Prior reports were read only after current findings.

## Probe coordinates (recorded, not executed)

- Seed: `parasitic-wasp-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `standard`
- Horizon: 365 days / 1,460 ticks

No fixed-seed public-dispatcher probe was authorized, so all runtime claims are
marked not re-probed.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Callers/live path |
|---|---|---|---|---|
| `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` | yes | yes | yes | handler, observation, plants grep |
| `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` | yes | yes | yes | `releaseBeneficials`, `beneficialCapSummary`, invariants |
| `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` | yes | yes | yes | `beneficialSuppression`, `beneficialFieldFactor` |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | yes | settlement seam + scouting read |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | `fieldPestSuppression`, release result |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | yes | one caller: `scout_field` (`field-work.ts:799`) |
| `src/farmbench/engine/agronomy.ts#fieldPestSuppression` | yes | yes | yes | `fieldPestQuality` (harvest + zone paths) |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | harvest/Night agronomy |
| `src/farmbench/tools/registry/field-work.ts#release_beneficials` | yes | yes | n/a (inline tool) | single registry entry |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | invariant validation after each tick |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | field observation + catalogue |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatcher commit + tick |

## Source files cited

- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/catalog/data/products/bee_supply.json` — present
- `src/farmbench/catalog/data/crops/corn.json` — present
- `src/farmbench/catalog/provisional.ts` — present
- `src/farmbench/catalog/source-register.ts` — present

## lat.md references read

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Committed test artifacts consulted (not executed)

- `tests/beneficial-release.test.ts` — per-acre price basis and cost math.
- `tests/unit/biofixes-beneficials.test.ts` — cap reset, sixth-active refusal,
  unique ids, lot consumption, crop gate, single-guild suppression, observation
  view, provenance, truncated window.
- `tests/unit/midfixes-rest-beneficials.test.ts` — provisional/source register
  rows and observation provenance.
- `tests/unit/engine/beneficial-expiry-alert.test.ts` — expiry alert severity.
- `tests/unit/crossfixes-codes-schema.test.ts` — empty `release_beneficials`
  call is a `VALIDATION_ERROR`.

## Checks deliberately not run

- No fixed-seed dispatcher probe (not authorized).
- No `bun test` / full check chain / live provider.
- No source, test, catalog, config or `lat.md/` edits; `prior/` and `probes/`
  were not present and were not touched.

## Result summary

- Source anchors resolved: 12/12
- Missing anchors: 0
- Zero-caller settlement helpers: 0
- Stale documentation claims found: 1 (PW-07)
- Open findings: 0 Critical, 0 High, 3 Medium (PW-01..PW-03), 7 Low
  (PW-04..PW-10)
- Runtime-probed claims: none
