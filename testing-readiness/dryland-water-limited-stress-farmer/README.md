# Dryland / water-limited stress farmer — testing readiness audit

**Analysis only.** No source, rule, golden, fixture, catalog, or `lat.md` file was modified. All fixes below are prose proposals.

## Scope

This audit executes `testing_prompts/08-dryland-water-limited-stress-farmer.md` sections 1–5 and produces the section 6 deliverables. It evaluates whether an agent whose binding constraints are a tight annual water right, a low-flow well, frost gates, drainage, and winterisation can **perceive** and **act within** those limits through the public tool surface over a 365-day / four-phase season.

In scope: rights/feasibility, sensing, irrigation scheduling, drainage and utilities, frost/winterisation, yield and insurance, survivability/profit.

Out of scope per the prompt: the farmer's home life and post-death succession. No weather or water constant was changed and no "easier" configuration was substituted; unwinnable configurations are reported as findings.

## Seed and method

- Seed: `1` for every dispatcher probe. No live model provider was called.
- Grounding: all non-test `lat.md/*.md` docs (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md`; `plans/` and `deferred/` excluded.
- Cross-relevance: `agent-readiness-v2/README.md` and the `crops-only-farmer`, `land-expansion-leasing-farmer`, `risk-first-insurance-farmer`, `precision-agronomy-farmer`, `pure-tenant-farmer`, `regenerative-no-till-cover-crop-farmer`, `solo-diy-farmer`, and `integrated-two-enterprise-farmer` scenario docs; `agent-readiness/findings-and-fixes.md` and `implementation-status.md`.
- Reality check: every symbol named in prompt section 4 was opened and traced; each section 3 claim was checked against current code.
- Runtime evidence: provider-free `createRun({seed:'1'}) → createSession → invokeTool` probes under `/tmp/opencode/dryland-water-limited-stress-farmer/` (`probe-pure.ts`, `probe-main.ts`, `probe2.ts`, `probe3.ts`, `probe4.ts`), run with `/workspace/.tools/bun`. Plus a provider-free `farmbench run --driver scripted_farm_year --seed 1`. Probe outputs are quoted verbatim in the per-constraint documents; nothing is fabricated. (`probe-pure.ts` is a symlink into `/var/tmp/dryland-water-limited-stress-farmer/` because `/tmp` is a 200 MB tmpfs that was transiently full during creation; all five scripts are reachable at the requested path.)

Note: the workspace had concurrent edits to source files during this audit (e.g. `src/farmbench/tools/registry/water.ts` gained `state.clock.day` in `buy_water_right` mid-session). Findings cite current symbols and the line numbers verified at read time; re-check line numbers if acting on them later. `lat check` could not be run — the `lat` CLI is not installed in this workspace (consistent with the precision-agronomy v2 audit).

## Verdict table per constraint

| # | Constraint | Verdict | One-line basis |
|---|---|---|---|
| 1 | Rights & feasibility | **Partial** | All tools reachable; buy/feasibility mutate state; but right acres mispriced, energy price hard-coded, and a 150 LPM well allows only 1.33 mm/day. |
| 2 | Sensing | **Partial** | Sensor advice and imagery hide truth, but `buildObservation` publishes exact `soilWaterMm`; `test_well` is a 25,000¢ no-op at full condition. |
| 3 | Scheduling | **Partial** | `irrigate_field` binds, applies, settles; stage weights/uniformity wired; scheduled paths bypass feasibility and VRI is averaged to a mean. |
| 4 | Drainage & utilities | **Partial** | Tile writes state and lowers stress; power/infrastructure seams work; but tile never removes water and `outletControl` is ignored by blowout math. |
| 5 | Frost & winterisation | **Unguarded** (irrigation system) / guarded (pure dryland) | Frost arm resolves a day late; `winterise_irrigation` yields an unactivatable proposed order, so the burst-pipe bill is unavoidable once a right exists. |
| 6 | Yield & insurance | **Partial** | `soil.waterStress` reduces yield through daily water quality; `etDeficitYieldFactor`/`WATER_STRESS_KY` have no callers; prevented-planting is gated on an event that seed 1 may never raise. |
| 7 | Profit | **Unguarded** | Reference year loses ~$55.5k on seed 1 and all seeds lose money; no profitability floor; a water-limited pass cannot close the fixed-cost gap. |

## Summary

The world is largely **perceivable** — every water/drainage/frost tool is registered, phase-available in M/A/E, and reachable through the dispatcher, and rejections generally carry actionable codes. The binding constraints are real in the physics (a domestic well truly rejects a 10 mm pass; well flow is 1.33 mm/day over 40 acres), but the *agent-facing* loop has two hard dead ends and several one-way leaks:

1. **Winterisation is unreachable** — the tool books a `proposed` order and `activate_work_order` refuses it with `NO_CAPABLE_EQUIPMENT`, so any farm that buys a right is charged the 65,000¢ burst-pipe bill with no available countermeasure.
2. **The dryland year is not survivable** — even after water is secured, fixed household/rent costs dominate revenue and the published reference year loses money on every seed; no profitability floor exists.

A further finding corrects the cross-relevance record: the much-reported "water-rights tick crash / `lastIrrigationDay` invariant failure" is **no longer present** in current code and did not reproduce in probes. `normalizeWater` now writes both halves of the optional date. `agent-readiness-v2` still lists it as still-open, so that documentation is stale relative to this tree.

Per-constraint detail: [rights-and-feasibility.md](rights-and-feasibility.md), [sensing.md](sensing.md), [scheduling.md](scheduling.md), [drainage-utilities.md](drainage-utilities.md), [frost-winterisation.md](frost-winterisation.md), [yield-insurance.md](yield-insurance.md), [profit.md](profit.md). Ranked findings: [findings-and-fixes.md](findings-and-fixes.md).
