# Prompt: The transplant-chill establishment farmer

Audit report for `prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md`, re-derived from the current `src/` and `lat.md/` tree with fixed-seed (seed 1) dispatcher probes on 2026-12-29.

## Verdict

**Implemented and verified — the chill factor is previewed from the live climate/field microclimate, banked at hand-off (including queued orders), and accepted by both the default zoned settlement and the standard whole-field settlement.**

- Technical support: every prompt-cited source symbol resolves and the weather/health factor is real. The settlement blockers reported on 2026-12-29 are fixed: zoned `validateZonePlant` accepts cell-scaled transplant factors and whole-field `applyPlantCompletion` derives the expected population from the batch snapshot.
- Runtime evidence (implementation re-verification, 2026-12-30): targeted tests complete zoned and whole-field transplant orders with a chill-scaled stand; a queued hand-off consumes the batch, stamps the chill factor and promotes on explicit activation; the orientation card resolves persisted climate and field microclimate and publishes batch target/coverage.
- Economic result: the intended settlement formula is reachable end-to-end; the fixed-seed 1 cold-night counterfactual still shows a real yield-potential loss (basis-point bonus preserved), and the nursery card now exposes the per-crop plant target so batch sizing is observable.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol and logic read in the current tree plus matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher/engine probes, outputs in `probes/` | all stages |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-weather-factor.md](02-weather-factor.md)
- [03-hand-off.md](03-hand-off.md)
- [04-stage-consequence.md](04-stage-consequence.md)
- [05-profit.md](05-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | Build a greenhouse, raise a batch, inspect the nursery card before and after readiness, verify the 7-night window forecast | `probes/probe-orientation.seed1.out` |
| `probes/probe-weather-factor.seed1.ts` | Verify the step table, compare the preview/settlement resolver with persisted climate, raw weather and field microclimate | `probes/probe-weather-factor.seed1.out` |
| `probes/probe-handoff.seed1.ts` | Verify active-order batch consumption, effect-data factors and the queued/no-planter path | `probes/probe-handoff.seed1.out` |
| `probes/probe-settlement-blocker.seed1.ts` | Execute the settlement for the default zoned field and a standard whole-field clone; capture both throws | `probes/probe-settlement-blocker.seed1.out` |
| `probes/probe-profit-consequence.seed1.ts` | Same-day cold-vs-warm counterfactual over the intended yield/value formula and the per-crop bonus rounding | `probes/probe-profit-consequence.seed1.out` |

## Stage outcomes

| Stage | Exposed | Reachable | Executed | Effective | Settled | Observable |
|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | yes | partial (climate/microclimate mismatch; label says advisory) | n/a | yes (readiness, night min, 7-night forecast) |
| 2 Weather factor | yes | yes | yes | partial (step factors real; regime and rounding mismatches) | yes at hand-off | yes |
| 3 Hand-off | yes | yes | yes | **partial** — active order consumes one batch; queued order never consumes it | active path only | yes |
| 4 Stage consequence | yes | yes | yes | **blocked** — settlement throws in both zoned and whole-field paths | **no** | stand never created |
| 5 Profit | yes | yes | yes (counterfactual arithmetic) | **blocked end-to-end**; intended formula shows 10.88% yield loss | **no** | projected only |

> Audit note: the stage table above records the pre-fix 2026-12-29 audit. The implementation status table in [findings-and-fixes.md](findings-and-fixes.md) records the resolved settlement, hand-off and weather-resolution paths verified on 2026-12-30.

## Top findings

| # | Severity | Finding |
|---|---|---|
| 1 | Blocker | `crop-completion.ts#applyPlantCompletion` rejects every transplant order's cell-derived `populationFactor` as inconsistent seed data |
| 2 | Blocker | `crop-zones.ts#validateZonePlant` rejects transplant `populationFactor` below 0.2; `MAX_TRANSPLANT_CELLS` is 20,000, so no crop can pass on the default 40-acre / 20-acre-zone field |
| 3 | High | A queued hand-off order is never bound by `activate_work_order` (returns OK `alreadyScheduled` while staying `queued`); the batch is never consumed and the chill factor is never applied |
| 4 | Medium-High | The settlement weather factor is resolved without the persisted climate or field microclimate: 18/365 and 19/365 days disagree with the live field, and the frost gate reads raw `dailyWeather` as a third path |
| 5 | Medium | `transplantBonusPct` rounds to whole percentage points, erasing most of the 0.9/0.95 weather leg for several crops |
| 6 | Medium | The batch cap / seeds-per-acre comparison makes the nursery economics non-viable: a full 40-acre dry-bean stand needs 4.2M cells ($336,000) |
| 7 | Low | `plant_transplants` schema omits `fieldId` from `required`; no zone scope or failed-stand replant path |
| 8 | Low | The observation basis says the establishment estimate is "never a settlement input" although the same helper is used for settlement |

## Method

- Read the required non-test `lat.md` docs (notably `crops#Tillage strategy and field plans`, `crops#Planting timing and weather losses`, `weather#Daily weather`, `enterprise-economics#Ancillary income`) and `README.md`; excluded `plans/`, `deferred/`, `lat.md/tests/**` and `.cache`.
- Verified every prompt-cited source anchor and `lat.md` heading against the current tree (`verification.md`).
- Ran fixed-seed (1) dispatcher probes on the affected paths; runtime claims cite outputs in `probes/`.
- No source file, catalog, config, test or `lat.md` file was modified.
- Note: the prompt's `crop-operations.ts#applyFieldOperationCompletion` anchor resolves but does not handle planting; the live settlement is `crop-completion.ts#applyPlantCompletion` and `crop-zone-commit.ts#applyZoneDECommit`.
