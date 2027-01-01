# Prompt: The yard-runoff ditch-contamination farmer

Audit report for `prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md`,
re-derived from the current `src/` and `lat.md/` tree with fixed-seed probes on
2026-12-29.

## Verdict

**Implemented — the yard-runoff seam is now live end to end.** The yard record
is persisted (`state.yard`), `advanceDrainageNight` derives containment and
ditch proximity from it (via the scheduler and water-setback geometry), and a
wet uncontained yard routes through `yardRunoffRouting` into a `yard_runoff`
violation, cleanup ledger debit, once-per-season runoff complaint, waterway
sediment/conveyance degradation and a `YARD_RUNOFF_TO_DITCH` notice whose
enabling tool is `set_yard_containment`. A contained yard routes nothing and
leaves the waterway unchanged.

All nine findings (F-01–F-09) are implemented and verified by targeted tests
(see [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md)).

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol and logic read in the current tree plus matching `lat.md` docs | all stages |
| `runtime-probed` | Fixed-seed engine/dispatcher probes, outputs in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — containment state, ditch proximity and last rain readouts
- [02-routing.md](02-routing.md) — `yardRunoffRouting` caller-flag dependence and live default
- [03-conveyance.md](03-conveyance.md) — `waterwayConveyanceShare` / `waterwaySedimentLossKgHa` wiring
- [04-consequence.md](04-consequence.md) — contamination event, complaint and enabling tool
- [05-profit.md](05-profit.md) — wet-year standing/compliance cost versus a contained counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor, reference and probe verification

## Key probes (fixed seed)

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | Does the public surface expose yard containment, ditch proximity and last rain? | `probes/probe-orientation.seed1.out` |
| `probes/probe-routing.seed1.ts` | 1 | `yardRunoffRouting` matrix; live Night default vs programmatic containment input | `probes/probe-routing.seed1.out` |
| `probes/probe-conveyance.seed1.ts` | 1 | Conveyance/sediment helper math and whether routed yard mass reaches it | `probes/probe-conveyance.seed1.out` |
| `probes/probe-consequence.seed1.ts` | 1 | Routed notice, `contain_spill` enabling tool, complaints, violations, NAV | `probes/probe-consequence.seed1.out` |
| `probes/probe-profit.seed3.ts` | 3 | 365-day wet year contained vs uncontained NAV/standing/violations | `probes/probe-profit.seed3.out` |

## Stage outcomes

| Stage | Exposed | Reachable | Executed | Effective | Settled | Observable |
|---|---|---|---|---|---|---|
| 1 Orientation | partial (field rain only) | n/a | n/a | **no containment state, no ditch proximity** | n/a | partial |
| 2 Routing | yes (engine helper) | **no** (caller flags, no state/tool) | engine-only | **no; dormant on live path** | no | no |
| 3 Conveyance | yes (helpers) | field path only | field path only | **no; yard mass never reaches it** | no | no |
| 4 Consequence | notice only | **no** (`contain_spill` has no spill) | notice-only | **no risk persisted; no complaint** | no (NAV delta 0) | no |
| 5 Profit | n/a | **no** | programmatic arm | **no; 0c NAV / 0 standing delta** | no | no |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| F-01 | High | `advanceDrainageNight` hardcodes `yardRunoffTowardDitch: false` and `contained: true`; scheduler passes no containment input, so routing never runs |
| F-02 | High | No persisted yard containment state or public tool; `yardRunoffRouting` is driven by caller booleans, not state, and fires even at 0 mm rain |
| F-03 | High | `contaminationRisk` is computed and discarded; no violation, complaint, ledger entry or standing loss follows a routed yard |
| F-04 | High | The notice's `enablingTool` is `contain_spill`, which returns `UNKNOWN_ID` because routing creates no spill record |
| F-05 | Medium | `waterwayConveyanceShare` / `waterwaySedimentLossKgHa` are never fed by `yardRunoffRouting`; `drainageNightEffects` returns no sediment term |
| F-06 | Medium | Orientation exposes field rain but no yard containment state, no ditch proximity and no last-rain-event readout |
| F-07 | Medium | `runoffForField` returns zeros for unmanaged fields, so the nutrient term in contamination risk is 0 on a default yard |
| F-08 | Low | `advanceDrainageNight` is unexported and only reachable via `runNightAutomations`; probe/unit access to the seam is indirect |
| F-09 | Low | `WATER_SETBACK_MIN_DISTANCE_M` / `fieldSetbackDistancesFromFeatures` gate sprays and irrigation, not yard runoff |

## Method

- Read only the required docs: `README.md`, `lat.md/land-water.md#Drainage`,
  `lat.md/environmental-systems.md#Manure management`,
  `lat.md/community-welfare.md#Community standing`,
  `lat.md/weather.md#Daily weather`. No `plans/`, `deferred/`,
  `lat.md/tests/**` or `.cache` content was read.
- Verified every prompt-cited `src/...#symbol` anchor and `lat.md` heading
  ([verification.md](verification.md)).
- Ran five fixed-seed probes (seed 1 for stages 1–4, wet seed 3 for stage 5)
  and stored their JSON output under `probes/`.
- No `src/`, test, catalog, config or `lat.md` file was modified.
