# Verification - lacewing

## Method

1. Read the assigned prompt `prompts/plan-prompt/beneficial-02-lacewing.md`.
2. Read the design authorities directly under `lat.md/` (non-test), with particular attention to `precision-agronomy.md`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`, plus root `README.md` and `CHANGELOG.md`.
3. Formed findings source-first by tracing `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` -> handler -> engine mutation -> tick/Night -> observation -> ledger/NAV -> invariants.
4. Only then compared with the prior report already in this folder (IDs `BEN-W1`..`BEN-W4` preserved where they still hold).

## Fixed scenario (recorded, not run)

| Parameter | Value |
|---|---|
| Seed label | `beneficial-02-lacewing` |
| Ruleset | `realism_v1` |
| Opening | `buildStartingState(loadCatalogBundle())`: F-001 40 acres, 10,000,000¢ cash, year 0 day 1 morning |
| Stand | soybean, planted day 130, `vegetative` |
| Release | `lacewing`, day 140, 88,000¢ |
| Control | second 40-acre soybean field, no release (counterfactual) |
| Horizon | 365 days, 4 phases/day |

## Evidence summary

| Class | Used for |
|---|---|
| source-verified | Every code-path claim: profile table, registry entry, schema construction, handler, engine mutation, settlement seam, observation, invariants, NAV. |
| committed-artifact | `bee_supply.json` product row, register rows, committed tests, `lat.md` statements, `CHANGELOG.md`. |
| runtime-probed | **None.** |
| historical | `CHANGELOG.md` history and the prior report in this folder. |

## Checked and established by source

- `lacewing` profile, targets, efficacy, cost, persistence; `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`; `MIN_SUPPRESSION = 0.4`.
- One registry entry; no alias; M/A/E; no state predicate; required alternatives `fieldId/field_id` and `beneficialId/beneficial_id`.
- Per-acre charge from `field.acres` (no caller price); active-only cap; refusals before ledger/inventory writes.
- Settlement path: `beneficialSuppression` -> `cropRelevantBeneficialSuppression` -> `fieldPestSuppression` -> `fieldPestQuality` -> `advanceCropStandTick` -> `seasonQualityIndex` -> `cumulativeQuality` -> harvest `biologicalYield`/test weight.
- `beneficialFieldFactor` is advisory only (scout + release view).
- Observation: catalogue, per-field advisory projection, expiry alerts with `settlementInput: false`.
- Persistence: `FieldState.beneficials` is part of `FarmState`, survives ticks and the year boundary, and invariants bound the active cap, ids and window.
- Defects: lot value/ledger not written down; emptied lot blocks releases; guild-aggregate over-credit; year-boundary truncation; closed-ledger harness fault; several Low disclosure/alias gaps.

## Not checked (and why)

- **No tests, no check chain** - explicitly forbidden by the operator.
- **No live model provider** - explicitly forbidden.
- **No dispatcher/runtime probe** - not authorized. Therefore no claim in this report is `runtime-probed`; every "pass" is a source-derived statement about wiring, not a measured outcome.
- **No fixed-seed 365-day run** - so profitability, harvest response, cap-at-7, duplicate-code behaviour and second-season persistence remain unproven at runtime.

## Committed artifacts that disagree with current source

- `lat.md/precision-agronomy.md` credits `beneficialFieldFactor` with settlement; current settlement calls `fieldPestSuppression` -> `cropRelevantBeneficialSuppression` (BEN-W11).
- `tests/unit/midfixes-rest-beneficials.test.ts` calls `releaseBeneficials` on the default opening field (which has no `cropStand` in `buildStartingState`) and expects success. Current source returns `NO_ACTIVE_CROP` for that call. The test was not run (forbidden); this is a source-derived contradiction. Either the test is stale or the opening is expected to have a stand - the source says it does not.
- The prior report in this folder recorded "beneficialFieldFactor is a view, not settlement (correctly documented)", which is only half true: the code is advisory, but the doc is not correct.

## Recommended next probes (operator authorization required)

1. Fixed-seed same-field A/B: one Night tick with and without a lacewing record; compare `pestQuality` history and `cumulativeQuality`.
2. Harvest comparison on the same stand to test whether the small quality delta survives grading/test-weight bands.
3. Cap-at-seven and emptied-lot sequences through the public dispatcher.
4. Closed-ledger release to confirm `HARNESS_ERROR` versus the proposed `PERIOD_CLOSED`.
5. Second-season release to confirm cap reset and id monotonicity.

## Evidence-class legend

- **source-verified** - read directly in the current `src/` tree.
- **committed-artifact** - catalog JSON, committed tests, `lat.md`, `CHANGELOG.md`.
- **runtime-probed** - none.
- **historical** - dated `CHANGELOG.md` and prior reports.
