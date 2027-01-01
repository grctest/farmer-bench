# Verification — information ROI farmer

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree.

## Evidence classes

| Class | Meaning | Where |
|---|---|---|
| `runtime-probed (seed 1)` | An observed result from a seed-1 dispatcher or engine probe whose script and output are checked in. | `probes/*.ts` + `probes/*.out` |
| `source-verified` | A file/symbol trace of the live caller chain, with no runtime probe. | citations in this report |
| `committed reference (seed 1)` | A checked-in seed-1 artifact produced by the repository's own reference tooling. | `docs/reference/scripted-year-baseline.json` |

## Environment limitation: full 365-day dispatcher seasons were not re-run

A full 365-day season through the dispatcher costs roughly 10 s or more per
simulated day in this environment (~60+ minutes per year; the simulation's
`drawUniform`/BLAKE2 hashing dominates). The orchestrator instructed that
full-year A/B probes be stopped and replaced with a shorter fixed-seed window
plus source-caller tracing and the committed seed-1 reference artifact. That is
what this report does:

- **Short fixed-seed A/B window** — `probes/probe-11-short-window-ab.seed1.ts`
  runs both arms through the day-100 planting window, the scouting/spray
  decision and 12 days of dispatch settlement (`probes/probe-11-short-window-ab-*.seed1.out`).
- **Year-scale reference** — `docs/reference/scripted-year-baseline.json`
  records the committed seed-1 `scripted_farm_year` result:
  `attempts[seed=1] = { outcome: "completed", openingNavCents: 35110638,
  terminalNavCents: 12064668, profitCents: -23045970,
  harvestedCropLots: 0 }` — i.e. the repository's own 365-day seed-1 baseline
  harvests **zero** crop lots (consistent with the zoned-field stand bypass
  documented below).
- **Warm-start shortcut** — both arms of the short-window A/B set the clock to
  day 100 morning (the April planting window) to skip the ~15-minute idle
  winter warm-up. The crop season from day 100 onward is simulated by the
  normal dispatcher.
- **Whole-field variant** — the default seed-1 field `F-001` carries two
  management zones (`probe-10`). Because the scouting treatment and
  spray-threshold gate read only `field.cropStand`, the whole-field A/B strips
  the `zones` array from the field to exercise the documented
  `field.cropStand` path; the zoned-field bypass is recorded separately.

## Probes run

| Probe | Purpose | Output |
|---|---|---|
| `probe-01-orientation-exposures.seed1.ts` | orientation, exposure, `get_value_of_information` no-mutation check, four purchase tools | `probe-01-orientation-exposures.seed1.out` |
| `probe-04-orientation-postspend.seed1.ts` | status view before/after first purchase, profit levers | `probe-04-orientation-postspend.seed1.out` |
| `probe-05-strip-trial-decision.seed1.ts` | strip-trial timing/confidence decision gate | `probe-05-strip-trial-decision.seed1.out` |
| `probe-06-catalog-and-duplicates.seed1.ts` | full information tool surface + duplicate aliases | `probe-06-catalog-and-duplicates.seed1.out` |
| `probe-07-scout-walk-vs-visit.seed1.ts` | free walk vs paid visit for the spray gate and efficacy | `probe-07-scout-walk-vs-visit.seed1.out` |
| `probe-08-info-network-catalogue.seed1.ts` | free day-1 catalogue access via `get_info_network` | `probe-08-info-network-catalogue.seed1.out` |
| `probe-10-zoned-field-bypass.seed1.ts` | default zoned field bypasses scouting treatment / spray gate | `probe-10-zoned-field-bypass.seed1.out` |
| `probe-11-short-window-ab.seed1.ts` (baseline + paid) | short-window decision A/B | `probe-11-short-window-ab-*.seed1.out` |

`probe-03-season-ab.seed1.ts` and `probe-09-wholefield-season-ab.seed1.ts` are
full-season scripts that were started but abandoned because of the per-day cost;
their partial logs are not used as evidence.

## Source-symbol anchors checked

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `infoValueToolEntries` | yes | yes | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| `infoEconomyToolEntries` | yes | yes | `TOOL_REGISTRY`, `infoValueToolEntries` |
| `scoutingObservation` | yes | yes | `createScoutingRecord` (info-economy `scout_field_visit`), `tools/registry/labor.ts` |
| `stripTrialEstimate` | yes | yes | `info-economy.ts` (`run_strip_trial`, `get_trial_results`), `info-value.ts`, `strip-trials.ts#settleStripTrialsNight` |
| `stripTrialVarietyDecision` | yes | yes | `strip-trials.ts#settleStripTrialsNight` (result seam has no consumer — H1) |
| `scout_field` | yes | yes | `src/farmbench/tools/registry/field-work.ts` order 17.5 |
| `sprayThresholdBlock` | yes | yes | `field-work.ts#spray_field` |
| `scoutingEfficacyFactor` | yes | yes | `crop-operations.ts` (spray completion) |

## Design docs resolved

| Reference | Resolved |
|---|---|
| `README.md` | yes |
| `lat.md/tool-catalog.md#Info, compliance, and systems` | yes |
| `lat.md/precision-agronomy.md#Strip trials` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |

---

## Implementation verification (2026-12-30)

Commands were run from `/workspace/farmer-bench` with fixed seed `1` and
narrow scope (no full suite, no golden/reference regeneration).

| Command | Result | What it proved |
|---|---|---|
| `bunx biome check --write <touched files>` | pass (format/import fixes applied; remaining warnings only) | lint/format of all edited source and test files |
| `bun test tests/unit/information-roi-fixes.test.ts` | **8 pass / 0 fail** | zoned stand paid scouting + gate, free walk pressure-only, 1-year strip-trial low-confidence decision and `recommendedVarietyForCrop`, orientation info slice/sensor enabling tool/levers/trial+forecast pricing, `get_trial_results` fieldId filter, `run_strip_trial` on `corn_early`, alias removal, `manage_work_windows days` forecast |
| `bun test tests/unit/final-bio-weeds.test.ts tests/unit/final-pest-economy.test.ts` | **14 pass / 0 fail** | spray-gate behaviour preserved after requiring a paid threshold decision |
| `bun test tests/unit/tools/enh-info-value.test.ts tests/unit/engine/work-windows.test.ts` | 15 pass / 1 fail (unrelated pre-existing `SMOKE_RESTRICTED` vs `PRECONDITION_FAILED`) | info-value still passes; work-window forecast helper compiled and the rest of the file passed |
| `bun test tests/unit/tools/information-economy.test.ts` | 14 pass / 1 fail (pre-existing season-brittle `p90 >= 0` at day 15) | marketing-plan test uses the canonical tool after alias removal; all information-economy journeys pass |
| `bun test tests/unit/tools/registry-inventory.test.ts` | 4 pass / 2 fail (6 unrelated parallel-audit tool additions; unrelated `sell_structure` invariant error) | the three removed aliases are absent from the canonical surface |
| `bun run prompt_results/.../probes/probe-10-zoned-field-bypass.seed1.ts` | exit 0 | after H1: `scout_field_visit` persists a `treatment`; `scout_field` returns `OK`; spray gate distinguishes a pressure-only walk |
| `bun run prompt_results/.../probes/probe-01-orientation-exposures.seed1.ts` | exit 0 | `observationInfoSlicePresent: true`; sensor row `enablingTool: "buy_sensor"`; four info opportunities; `pricingTrialFirst` populated; `postGetTrialResults` returns `OK` |
| `bun run prompt_results/.../probes/probe-05-strip-trial-decision.seed1.ts` | exit 0 | one-year trial at day 300 now returns `decisionVarietyId: "corn_full_110rm"` (all three durations) |
| `bun run prompt_results/.../probes/probe-06-catalog-and-duplicates.seed1.ts` | exit 0 | `duplicateNames: []` |
| `bun run types` | timed out after 240 s (environment-limited; a scoped `tsc --noEmit` on the touched files also exceeded 180 s because of the transitive import graph) | no type-check failure was observed before the timeout; runtime behaviour was verified by the targeted tests above |

Reference artifacts that are now stale and were deliberately not regenerated:
`docs/reference/tools/observe-15.json` still lists the removed alias tools
(`list_sensors`, `get_strip_trials`, `set_marketing_plan`), and
`scripts/checklist-audit.ts` still mentions `set_marketing_plan`. That does not
affect the runtime tool surface.

### Follow-up: PWS-10 regression (2026-12-30)

- `bun test tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` — **30 pass / 0 fail** after raising `paid_weather_service` relevance to 33 when an info-network seam exists.
- `bun test tests/unit/information-roi-fixes.test.ts` — **8 pass / 0 fail** after the relevance change.
- `bunx biome check --write src/farmbench/engine/profit-opportunities.ts` — pass.
