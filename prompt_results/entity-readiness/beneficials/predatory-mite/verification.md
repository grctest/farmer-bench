# Verification

Re-derived on 2026-12-28 against the current `src/`, `lat.md/`, catalog and
`docs/reference/` tree for the `predatory_mite` beneficial-release loop.
Evidence classes: `source-verified` and `committed-artifact` only. **No runtime
probe, no `bun test`, no full check chain and no live provider were run.**

## Fixed coordinates (recorded, not executed)

| Setting | Value |
|---|---|
| Seed | `predatory-mite-audit-2026` |
| Ruleset | `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (`buildStartingState(catalog)`; `F-001` = 40 ac) |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | **not performed** (no operator authorization) |

## Source symbol anchors

| Anchor | File | Symbol present | Exported | Result |
|---|---|---|---|---|
| `beneficials.ts#BENEFICIAL_PROFILES` | yes | yes | yes | `predatory_mite`: 0.25, 2,000¢, 28d, `two_spotted_spider_mite` |
| `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` | yes | yes | yes | `6` |
| `beneficials.ts#MIN_SUPPRESSION` | yes | yes | yes | `0.4` |
| `beneficials.ts#beneficialSuppression` | yes | yes | yes | floored `max(0.4, 1 - efficacy)` |
| `beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | settlement path helper |
| `beneficials.ts#beneficialFieldFactor` | yes | yes | yes | scouting read only |
| `beneficials.ts#beneficialProvenanceId` | yes | yes | yes | `beneficial-predatory-mite-release-band` |
| `beneficials.ts#releaseBeneficials` | yes | yes | yes | handler engine entry |
| `beneficials.ts#consumeBeneficialLot` | yes | yes | no (internal) | decrements quantity only (P-01) |
| `agronomy.ts#fieldPestSuppression` | yes | yes | yes | settlement adapter |
| `agronomy.ts#fieldPestQuality` | yes | yes | yes | applies `withBeneficials` |
| `pests.ts#profileForCropState` | yes | yes | yes | settlement profile authority |
| `pests.ts#pestProfileIdsForPressure` | yes | yes | yes | pressured-guild ids |
| `pests.ts#pestObservationAlerts` | yes | yes | yes | `enablingTool: 'spray_field'` only (P-07) |
| `field-work.ts#fieldWorkToolEntries` | yes | yes | yes | contains `release_beneficials` (24.6) and `scout_field` (17.5) |
| `registry.ts#REQUIRED_TOOL_ARGS["release_beneficials"]` | yes | yes | yes | `fieldId`/`field_id`, `beneficialId`/`beneficial_id` |
| `observe.ts#buildObservation` | yes | yes | yes | `catalogues.beneficials` + field projection |
| `observe-alerts.ts#fieldDecisionProjection` | yes | yes | yes | `beneficialReleases`, cap, eligibility, strongest |
| `observe-alerts.ts#beneficialExpiryAlerts` | yes | yes | yes | wired at `observe-views.ts:7614` |
| `invariants-extra.ts#assertCropAnimalCareState` | yes | yes | yes | release cap/ids/window |
| `invariants.ts#assertStateInvariants` | yes | yes | yes | calls `assertCropAnimalCareState` |
| `tick.ts#runTick` | yes | yes | yes | calls invariants; no beneficial writer |

## Source files cited

- `src/farmbench/engine/beneficials.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/field-state.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/input-market.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/catalog/provisional.ts`
- `src/farmbench/catalog/source-register.ts`
- `src/farmbench/catalog/data/products/bee_supply.json`
- `src/farmbench/catalog/data/crops/soybean.json`

## Committed artifacts consulted

- `docs/reference/tools/field-work-14.json` — committed provider schema for
  `release_beneficials` (`field_id`, `beneficial_id`, `lot_id`; required
  alternatives in `allOf`).
- `docs/reference/tools.json` — tool schema index.
- `tests/beneficial-release.test.ts` — per-acre price basis, acreage × rate.
- `tests/unit/biofixes-beneficials.test.ts` — cap, ids, lot consumption, crop
  gate, provenance, duplicate refusal.
- `tests/unit/engine/beneficial-window.test.ts` — 28-day inclusive window,
  spider-mite target.
- `tests/unit/engine/pest-profile-pressure-ids.test.ts` — pressured-guild ids.
- `tests/unit/engine/beneficial-expiry-alert.test.ts` — expiry alert window.
- `tests/unit/crossfixes-observation.test.ts` — observation exposure.
- `tests/unit/crossfixes-codes-schema.test.ts` — empty-call validation.
- `tests/unit/midfixes-rest-beneficials.test.ts` — provisional provenance.

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` (#Beneficial insects) | yes (doc drift P-03) |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/state-model.md` | yes |

## Boundary checks performed (source)

- **Duplicate registration:** exactly one `name: 'release_beneficials'` in
  `src/` (`field-work.ts:1876`).
- **Visibility/availability:** `providerVisibleTools()` admits it
  (`agentSafe !== false`, not a placeholder); `availableToolsForState` passes
  it in `morning`/`afternoon`/`evening` (phase `M/A/E`), excludes it at night.
- **Argument normalization:** `beneficial_id → beneficialId` and
  `lot_id → lotId` are in `TOOL_ARG_ALIASES`; the validation schema
  (`validationSchemaFor('field_work', true)`) is a closed schema over
  `VALIDATION_ARG_KEYS`; the committed provider artifact carries the snake_case
  properties and required alternatives.
- **Caller-controlled economics:** none — `costCents` is derived from
  `field.acres × profile.costCentsPerAcre`; no price/quantity/cost arg is read.
- **Integer quantities / units:** `costCents` rounded; lot quantity decremented
  by 1 (`each`); lot `valueCents` not touched (P-01).
- **ID uniqueness:** `uniqueBeneficialReleaseId` over all fields' releases.
- **Phase/horizon boundaries:** window clamped to 365 (P-05); year-index gate
  makes a prior-year release inactive.
- **Rollback:** every rejection returns the original state; the ledger is only
  built after all gates (`beneficials.ts:186-218`).
- **Settlement reach:** `beneficialSuppression` → `cropRelevantBeneficialSuppression`
  → `fieldPestSuppression` → `fieldPestQuality` → `pestQuality` →
  `cumulativeQuality` → harvest grade/yield.
- **Invariants:** active cap, unique ids, valid beneficial id, `untilDay` in
  `[releasedDay, 365]`; beneficial lot `quantity >= 0`.

## What was not verified (and why)

- **Runtime dispatch success.** No fixed-seed public-dispatcher probe was
  executed (operator authorization was not supplied). This report does not claim
  that a live call returns `OK`.
- **Fixed-seed profitability.** No 365-day run was executed; stage 8 gives a
  source-derived arithmetic band only.
- **Repository tests.** Not run (prompt forbids `bun test` and the full check
  chain). Test files are cited as committed artifacts, not as today's results.

## Prior stub note

The previous contents of this folder were a shallow anchor-only stub that
recorded `release_beneficials` as "unexported" (it is a tool name, not an
exported symbol). That record is not carried forward; it was not a defect.

## Summary

- Anchors checked: 22; missing: 0; unexported expected-internal helpers: 1
  (`consumeBeneficialLot`, intentionally module-private).
- Open findings: 10 (1 High, 1 Medium, 8 Low).
- Runtime probes: 0.
- No source/test/catalog/config/`lat.md/` file modified during the audit.

---

# Post-implementation verification (2026-12-31)

All ten findings were re-checked against current source and verified with
targeted runtime tests. Original audit evidence above is retained unchanged.

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/beneficials-predatory-mite.test.ts` | **pass** — 19 pass, 0 fail (80 expects) |
| `bun test tests/unit/biofixes-beneficials.test.ts tests/beneficial-release.test.ts` | **pass** — 20 pass, 0 fail |
| `bun test tests/unit/engine/beneficial-window.test.ts tests/unit/engine/beneficial-expiry-alert.test.ts` | **pass** — 7 pass, 0 fail |
| `bun test tests/unit/entity-readiness/beneficials-lady-beetle.test.ts` | **pass** — 13 pass, 0 fail (shared-code regression check) |
| `bunx biome check src/farmbench/engine/beneficials.ts src/farmbench/engine/pests.ts src/farmbench/tools/registry/field-work.ts src/farmbench/catalog/source-register.ts tests/unit/entity-readiness/beneficials-predatory-mite.test.ts` | **pass** — no errors (only pre-existing style warnings) |
| `bunx tsc --noEmit -p <scoped tsconfig covering touched files>` | **pass** — exit 0, no diagnostics |

## Finding verification

| ID | Status | Regression test (all in `tests/unit/entity-readiness/beneficials-predatory-mite.test.ts`) |
|---|---|---|
| P-01 | Implemented and verified | `P-01 consumed lot value is written down` (3 cases) |
| P-02 | Implemented and verified | `P-02 target metadata matches the profile` (3 cases) |
| P-03 | Implemented and verified | `P-03 documentation names the settlement seam` |
| P-04 | Implemented and verified | `P-04 one economic price at the lot path` |
| P-05 | Implemented and verified | `P-05 truncated window is reported` (2 cases) |
| P-06 | Implemented and verified | `P-06 settlement-accurate suppression readout` (2 cases) |
| P-07 | Implemented and verified | `P-07 threshold alert offers the biological alternative` (3 cases) |
| P-08 | Implemented and verified | `P-08 actionable refusals` (2 cases) |
| P-09 | Implemented and verified | `P-09 expired release history is retained` |
| P-10 | Implemented and verified | `P-10 invariant bounds` |

## Remaining limits

- No full 365-day fixed-seed dispatcher run was executed (out of targeted
  verification scope). The public `release_beneficials` tool was invoked
  directly through `findTool('release_beneficials').invoke` with the loaded
  catalog and a fixed seed.
- Golden/reference artifact comparability was not recomputed (per scope
  guardrail).
