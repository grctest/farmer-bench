# Audit index — apiary-to-orchard pollination-grade farmer

Source-verified audit of FarmBench's current source for one narrow production strategy:
**rented colonies are the critical input to a perennial fruit block, and bloom overlap or a
bloom-spray breach changes the fruit grade and the apiary fee.**

No tests, no full check chain, and no live model/provider were run. No fixed-seed dispatcher
probe was authorized, so runtime behavior is **not re-probed**; every finding below is derived
from current source and docs. The fixed seed is recorded for reproducibility of the persona,
not as evidence that a dispatcher path succeeds.

## Persona (recorded, not executed)

| Parameter | Value | Basis |
| --- | --- | --- |
| Seed | `'3'` (published counterfactual fallback seed) | source-verified (`lat.md/validity-evidence.md`, `lat.md/scoring.md`); deliberately not seed 1 |
| Ruleset | `realism_v1` (sole ruleset; `resolveRunConfig` always forces it) | source-verified (`lat.md/architecture.md`) |
| Opening scenario | `standard` (`configId: 'standard'`; single 40-acre field `F-001`; `apiary: []`; no perennial block; cash 10,000,000c; operating line 5,000,000c) | source-verified (`src/farmbench/engine/scenario.ts`) |
| Horizon | 365 days / 1,460 ticks / 4 phases per day | source-verified (`src/farmbench/core/calendar.ts`) |
| Orchard bearing status | apple 4 yr, grape 3 yr, peach 3 yr, cherry 5 yr to bearing; strawberry 1 yr (provisional, 50% estimate haircut) | source-verified (`perennial-blocks.ts#PERENNIAL_PROFILES`) |
| In-horizon consequence | Only strawberry has `bearsWithinHorizon: true`; standard apple/grape/peach/cherry blocks cannot bear or yield a fruit lot inside 365 days | source-verified arithmetic (`#perennialBlockView`, `#PERENNIAL_RUN_HORIZON_YEARS = 1`) |

The period-to-bearing is recorded rather than ignored: a year-0 apple block reaches at most
age 1 before day 365, while `#harvestBlock` requires `age >= 4` (`NOT_BEARING`). This is
reported as finding F106-01, not silently worked around.

## Evidence classes used

- **source-verified** — derived from current `src/farmbench` and the designated `lat.md/` docs.
- **committed-artifact** — dated published artifact (e.g. `docs/reference/scripted-year-baseline.json`); evidence of a past run, not proof of today's dispatcher path.
- **runtime-probed** — none in this audit (probe not authorized).
- **historical** — a prior `agent-readiness*/` report used only as a lead.

## Stage verdicts

| # | Stage | Verdict | Dominant reason |
| --- | --- | --- | --- |
| 1 | [Contract](stage-1-contract.md) | **Not functional for an orchard block** | No field-timed pollination offer can be generated for a block field; the calendar fallback has no `fieldId`, so no colonies are seamed and settlement is booking-fee only. |
| 2 | [Placement](stage-2-placement.md) | **Partial** | `rentedHivesForField` and the placement factor are live and state-derived, but a pure block field has no annual `cropStand`, so credited hives have no orchard consumer. |
| 3 | [Bloom overlap](stage-3-bloom-overlap.md) | **Not effective for the orchard** | `pollinationFactor` is gated on a flowering `cropStand`; the `apple` sensitivity entry has no live settlement caller. |
| 4 | [Spray breach](stage-4-spray-breach.md) | **Partial (fee side live, grade side dead)** | `contractBloomSpray` docks the beekeeper's fee on annual flowering fields; it never changes fruit grade and cannot fire on a block field. |
| 5 | [Settlement](stage-5-settlement.md) | **Once-only and NAV-complete, but grade-blind** | Fruit lot and apiary fee settle once; `computeNav` counts both enterprises with no double credit; the lot grade omits pollination and spray. |

## Findings summary

Full detail, exact file/symbol fixes and regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md). Runtime limits are in
[verification.md](verification.md).

| ID | Severity | Title |
| --- | --- | --- |
| F106-03 | **Critical** | Pollination contracts cannot target a perennial fruit block |
| F106-04 | **High** | Orchard fruit grade has no live pollination consumer |
| F106-01 | Medium | Standard apple/grape/peach/cherry blocks cannot bear inside 365 days |
| F106-02 | Medium | Bloom-spray breach docks the apiary fee but never the fruit grade |
| F106-05 | Medium | Whole-field orchard establishment exceeds opening cash + operating line |

Counts: **Critical 1 · High 1 · Medium 3 · Low 0**.

## Resolved since prior audit (not re-reported as open)

Re-derived from current source, per the prompt's re-audit guard:

- Apiary booking-fee and contract seams are live: `bees.ts#rentedHivesForField` (`:803-829`)
  and `apiary-gates.ts#contractBloomSpray` (`:150-181`) both have live callers.
- Graded-lot NAV has a single authority at `computeNav` (`scoring.ts#assembleNav`, `:886-971`):
  `apiary` (colony basis), `structures` (the block asset) and `inventory` (the fruit lot) are
  each counted once; `terminalSettlementPayout` posts only on the forced basis.

These are **not** listed as open findings. The open findings above concern the missing bridge
from those live primitives to a perennial block, which is a different root cause.
