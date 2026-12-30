# The weather-fly-lameness farmer — audit report

Audit of `prompts/environmental-prompts/27-weather-fly-lameness-farmer.md` against the current tree (2026-12-28), focused on the weather-driven fly and lameness husbandry loop (hot months → fly-strike, wet months → footbath/lameness, shearing → heat/fly relief, barn hygiene).

## Verdict

**Conditional pass — the loop is wired, exposed and runtime-functional, but it is not yet agent-safe or consequential.**

The tools, dispatcher routes and Night penalties all execute and mutate state, and the observation exposes fly/lameness pressure before the Night tick. Two high-severity defects remain:

1. **F1 (High):** a footbath-only `parasiteProgramme` (written by `dip_footbath` and `manage_livestock action=footbath`) flips `programmeActive` false and suppresses the fly-strike, lice/mange and FEC hazards **and the fly-control enabling notice**. A single footbath silently immunises a flock against an entire fly season.
2. **F2 (High):** the nightly fly/lameness health penalties (0.4–0.9/night) are almost entirely cancelled by the engine's +0.25 health recovery on each of the three non-night ticks (+0.75/day). On seed 1 a herd with a normal care ledger ends the year at health 100 / condition 5 / head 39 (unmanaged unshorn) versus 40 (managed) — i.e. the year-end punishment is ~1 head and no condition drift.

Everything else (workflow, tools, observation) works but has medium/low observability and advisory gaps (see `findings-and-fixes.md`).

## Evidence summary

| Lens | Result | Evidence class |
|---|---|---|
| Hot/wet signal reaches husbandry | yes — `weatherForRunDay` → `isFlySeason` / `precipMm > 3` | `runtime-probed`, `source-verified` |
| Fly-strike penalty applied | yes, unless a footbath-only programme exists (F1) | `runtime-probed` |
| Footbath clears lameness for 21 d | yes — 1000c, resets stamp | `runtime-probed` |
| Shearing gives wool + heat/fly relief | yes — wool lot, 120-day relief, sheep heat share 0.5 | `runtime-probed` |
| Hygiene mutates state | yes — bedding 95, pest re-roll, care tasks; feeds ammonia/disease/welfare, **not** lameness (F4) | `runtime-probed`, `source-verified` |
| Condition diverges with management | no — held at 5 by F2 | `runtime-probed`, `source-verified` |
| Agent can see pressure + next action | pressure yes; enabling-tool hints and footbath age no (F5) | `runtime-probed`, `source-verified` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe log, anchors
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-fly-pressure.md](02-fly-pressure.md)
- [03-lameness-pressure.md](03-lameness-pressure.md)
- [04-shearing.md](04-shearing.md)
- [05-hygiene.md](05-hygiene.md)
- [06-condition.md](06-condition.md)
- [07-profit.md](07-profit.md)

## Method

- Read the required `lat.md` design docs (`livestock-systems.md`, `environmental-systems.md`, `nutrient-herd-detail.md`, `weather.md`, `tool-domains.md`, `tool-catalog.md`, plus overview docs) and the root `README.md`.
- Traced the live code paths for `herdDiscipline`, `programmePenalties`, `shearReliefActive`, `lamenessScoreForHerd`, `checkBarnHygiene`, `bodyConditionScore`, `buildObservation`, and the tool handlers.
- Ran fixed-seed (`--seed 1`) runtime probes of the engine helpers, the public tool dispatcher (`createSession` + `invokeTool`), the observation builder, and the live `createLivestockSystem` tick.
- No live model provider was invoked; no source, test, catalog, config or `lat.md` file was modified.

Evidence classes used throughout:
- `source-verified` — read in the current source / docs.
- `runtime-probed` — executed on seed 1 through the engine or public tool surface (commands and outputs in [verification.md](verification.md)).
