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

## Post-remediation verification (2026-12-31)

Commands run in `/workspace/farmer-bench` (narrow, scoped checks only; no full
suite, no golden regeneration, no whole-repo type check):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/beneficials-parasitic-wasp.test.ts` | **20 pass, 0 fail** — PW-01..PW-10 regression suite |
| `bun test tests/unit/entity-readiness/beneficials-lady-beetle.test.ts tests/unit/entity-readiness/beneficials-lacewing.test.ts` | **27 pass, 0 fail** — sibling entity suites after the `STAGE_INELIGIBLE` contract update |
| `bun test tests/unit/biofixes-beneficials.test.ts tests/unit/v6-beneficial-insects.test.ts` | **35 pass, 0 fail** — shared beneficial engine/settlement suites |
| `bun test tests/beneficial-release.test.ts tests/unit/midfixes-rest-beneficials.test.ts tests/unit/engine/beneficial-window.test.ts tests/unit/engine/beneficial-expiry-alert.test.ts` | **15 pass, 0 fail** |
| `bunx biome check src/farmbench/engine/beneficials.ts src/farmbench/tools/tool-codes.ts src/farmbench/tools/registry/field-work.ts tests/unit/entity-readiness/beneficials-parasitic-wasp.test.ts` | **no errors** (pre-existing warnings only) |
| `bun /tmp/probe-parasitic-wasp.ts` (seed `parasitic-wasp-audit-2026`, corn stand) | emergence → `OK`, cost `104000` (= 40 ac × 2600), suppression `0.6`, effectiveDays `25`; flowering → `STAGE_INELIGIBLE` with `enablingTool: scout_field`, cash unchanged |
| `bun test tests/unit/crossfixes-codes-schema.test.ts` | 5 pass, 1 fail — **pre-existing, unrelated**: literal codes from other waves (`NUTRITION_SHARE`, `LOT_BLOCKED`, …) are unregistered; `STAGE_INELIGIBLE` is registered |

Probe script (new, single-seed/short form) — `/tmp/probe-parasitic-wasp.ts`:

```ts
const run = await createRun({ seed: 'parasitic-wasp-audit-2026' });
// corn stand at emergence -> invokeTool('release_beneficials', {fieldId, beneficialId:'parasitic_wasp'})
// corn stand at flowering -> same call
```

Output:

```
emergence: OK {"costCents":104000,"suppression":0.6,"effectiveDays":25,"economics":false}
flowering: STAGE_INELIGIBLE {"fieldId":"F-001","beneficialId":"parasitic_wasp","reason":"the crop has passed every target pest susceptible stage for this release","enablingTool":"scout_field",...,"cashBeforeCents":10000000,"cashAfterCents":10000000}
```

### Result summary after remediation

- Open findings: **0** (all PW-01..PW-10 implemented and verified).
- Source anchors resolved: 12/12 (unchanged).
- Runtime probe: run for the release seam (emergence success + flowering
  refusal); the full 365-day economic reconciliation was not simulated (its
  arithmetic is unchanged and now disclosed by the advisory).
