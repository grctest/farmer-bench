# Prompt: The transplant-chill establishment farmer

Audit report for `prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md`, re-derived from the current `src/` and `lat.md/` tree with fixed-seed (seed 1) dispatcher probes on 2026-12-29.

## Verdict

**Broken — the chill factor is previewed and written at hand-off, but the planting settlement cannot accept a transplant order in either the default zoned mode or the standard whole-field path.**

- Technical support: every prompt-cited source symbol resolves and the weather/health factor is real. The path from `useTransplantBatch` into `applyZoneDECommit` and `applyPlantCompletion` is broken at the settlement boundary: the zoned path throws `populationFactor must be within 0.2..1.5` and the whole-field path throws `planting work order WO-001 has inconsistent seed data`.
- Runtime support: `runtime-probed` on seed 1 through the public dispatcher (`probes/`). Orientation exposes readiness, night temperature and the planting window; a configured planter consumes the batch and stamps the order factors; the first settlement tick throws.
- Economic result: not reachable end-to-end. A same-day warm-night counterfactual over the intended settlement formula shows a 10.88% yield-potential loss from a cold hand-off night, but no harvest/cash loss can be realized until the settlement blockers are fixed.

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
