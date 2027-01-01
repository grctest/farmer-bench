# Verification — lady beetle release

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was executed (operator authorization was not given).

## Method

- Every cited `src/...ts#symbol` was located in the current file and checked
  for export status and live callers.
- Every required loop gate (exposed → reachable → executed → effective →
  observable → settled → repeatable) was traced by reading source, not a
  previous report.
- `lat.md/` and `README.md`/`CHANGELOG.md` were read for intent; status claims
  came from current source.
- Committed tests and the reference tool snapshot were treated as
  `committed-artifact` evidence, not proof of today's runtime.
- `bun test`, the full check chain and live model providers were not run.
- No source, test, catalog, config or `lat.md/` file was modified.

## Probe coordinates (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `lady-beetle-audit-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks |
| Entity | `lady_beetle` |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Files referencing in `src/` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` | yes | yes | yes | 1 | source-verified |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | yes | 2 (advisory read only) | source-verified |
| `src/farmbench/engine/beneficials.ts#releaseBeneficials` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/agronomy.ts#fieldPestSuppression` | yes | yes | yes | 1 | source-verified |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | 1 | source-verified |
| `src/farmbench/tools/registry/field-work.ts#release_beneficials` | yes | yes | n/a (registry entry) | 4 | source-verified |
| `src/farmbench/tools/registry/field-work.ts#scout_field` | yes | yes | n/a (registry entry) | 4 | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 | source-verified |
| `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | source-verified |

## Cited source files

- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/clock.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/catalog/provisional.ts` — present
- `src/farmbench/catalog/source-register.ts` — present
- `src/farmbench/catalog/data/products/bee_supply.json` — present
- `src/farmbench/catalog/data/crops/soybean.json` — present

## lat.md references

| Reference | Resolved | Note |
|---|---|---|
| `lat.md/precision-agronomy.md` (#Beneficial insects, #Pest pressure) | yes | one stale line about `beneficialFieldFactor` as settlement (L-04) |
| `lat.md/tool-catalog.md` | yes | registry/group map |
| `lat.md/tool-plumbing.md` | yes | handler map |
| `lat.md/tools.md` | yes | dispatcher/observation model |
| `lat.md/tool-domains.md` | yes | schema fallbacks/result codes |
| `lat.md/crops.md` | yes | yield/harvest path |
| `lat.md/weather.md` | yes | weather timing context |
| `lat.md/enterprise-economics.md` | yes | economics context |
| `lat.md/finance-night.md` | yes | ledger footing |
| `lat.md/scoring.md` | yes | NAV/scoring |
| `lat.md/simulation.md`, `lat.md/invariants.md`, `lat.md/state-model.md` | yes | clock/invariant contract |
| `README.md`, `CHANGELOG.md` | yes | intent |

## End-to-end gate checklist

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | one registry entry, phase `M/A/E`, required alternatives, non-placeholder |
| Reachable | pass | no domain prerequisite; planted crop + cash; schema admits `fieldId`/`beneficialId`/`lotId` aliases |
| Executed | pass (source) | handler → `releaseBeneficials`; synchronous ledger + inventory + field write |
| Effective | pass (source) | `fieldPestSuppression` → `fieldPestQuality` → `pestQuality` → `cumulativeQuality` → yield |
| Observable | partial | scouting/observation disclose releases; pressure alerts do not name the release (M-01) |
| Recoverable | pass | specific codes; every refusal returns original state |
| Settled and durable | pass | one ledger posting, cash recomputed, invariants on commit/tick/snapshot, year rollover winter kill |
| Repeatable and economical | partial | second season clears cap; year-boundary truncation and lot/pricing drift not priced correctly; economics unprobed |

## Summary

- Anchors checked: 17
- Missing anchors: 0
- Unexported miscellaneous anchors: 0 (registry entries are not exports)
- Zero-caller anchors: 0
- Runtime probes: 0 (not authorized in this pass)
- open findings: 1 Medium, 8 Low (see `findings-and-fixes.md`)

## Post-implementation verification (2026-12-31)

All open findings were implemented and verified with targeted tests. No full
test suite, whole-repo type check, build, benchmark or golden regeneration was
run. Runtime fixed-seed dispatcher probes were still not authorized.

### Exact commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/beneficials-lady-beetle.test.ts` | 13 pass, 0 fail (54 `expect()` calls) |
| `bun test tests/unit/biofixes-beneficials.test.ts tests/unit/engine/beneficial-window.test.ts` | 21 pass, 0 fail (78 `expect()` calls) |
| `bun test tests/unit/engine/beneficial-expiry-alert.test.ts tests/beneficial-release.test.ts` | 6 pass, 0 fail (14 `expect()` calls) |
| `bun test tests/unit/entity-readiness/beneficials-lacewing.test.ts` | 14 pass, 0 fail (46 `expect()` calls) |
| `bun test tests/unit/midfixes-rest-beneficials.test.ts tests/unit/v6-beneficial-insects.test.ts` | 19 pass, 0 fail (59 `expect()` calls) |
| `bunx biome check src/farmbench/engine/beneficials.ts src/farmbench/engine/state/field-state.ts src/farmbench/engine/state/invariants-extra.ts tests/unit/entity-readiness/beneficials-lady-beetle.test.ts` | 0 errors, 4 pre-existing `noShadow` warnings |

### Regression coverage added

`tests/unit/entity-readiness/beneficials-lady-beetle.test.ts` covers every
original finding: M-01 (pressure alert offers `release_beneficials`; non-beneficial
pest does not) and L-01 through L-08 (truncated window fields, lot-credit pricing,
overlapping `marginalSuppression`, lat.md seam statement, actionable refusals,
settlement-accurate suppression readout, retained history + persisted targets,
and invariant bounds).

### Open findings after implementation

0 open findings (1 Medium and 8 Low originally flagged are implemented and
verified). Runtime economics remain source-derived and not runtime-probed.


