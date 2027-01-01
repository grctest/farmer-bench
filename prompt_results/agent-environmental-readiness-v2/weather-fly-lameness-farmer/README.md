# The weather-fly-lameness farmer — audit report

Audit of `prompts/environmental-prompts/27-weather-fly-lameness-farmer.md` against the current tree (2026-12-28), focused on the weather-driven fly and lameness husbandry loop (hot months → fly-strike, wet months → footbath/lameness, shearing → heat/fly relief, barn hygiene).

## Verdict

**Ready — the weather-driven fly and lameness loop is wired, exposed, agent-safe and consequential.**

All eleven findings (F1–F11) and the stage proposals have been implemented at the root cause and verified with targeted tests. In particular:

1. **F1 (High, fixed):** a footbath-only `parasiteProgramme` no longer suppresses fly strike, lice/mange, FEC or the fly-control notice; the fly block is gated on the 90-day fly window alone.
2. **F2 (High, fixed):** the daily husbandry debit is spread across the four ticks (`dHealth / 4`) and the per-tick recovery is capped at `max(0, 0.25 - penalty)`, so an unmanaged fly season now drops health and condition while a managed flock holds.
3. **F4 (Medium, fixed):** barn bedding condition feeds `lamenessScoreForHerd`, and managed herds keep the crowding/health/disease lameness legs.
4. **F5 (Medium, fixed):** the observation and `get_herd_status` now publish fly/lameness/footbath/shear/hygiene state plus enabling-tool hints, and `observe-alerts` emits `pressure:fly` and `pressure:lameness` alerts.
5. **F6/F7/F8/F9/F10/F11 and stage proposals (fixed):** single-authority `SHEAR_HEAT_RECOVERY_SHARE`, shear `heatRelief` via `shearReliefActive`, fly-control-only programme no FEC/housing surcharge, dead `manage_livestock action=shear` branch removed, absolute-ordinal `flyRiskBand` freshness, species-gated/rotated `dip_footbath`, hygiene readouts, a bounded husbandry condition-drift term, and `husbandryPressureCostCents` counterfactual.

## Evidence summary

| Lens | Result | Evidence class |
|---|---|---|
| Hot/wet signal reaches husbandry | yes — `weatherForRunDay` → `isFlySeason` / `precipMm > 3` | `runtime-probed`, `source-verified` |
| Fly-strike penalty applied | yes — also after a footbath-only programme (F1) | `runtime-probed`, targeted test |
| Footbath clears lameness for 21 d | yes — 1000c, rotation stamp, resets stamp | `runtime-probed` |
| Shearing gives wool + heat/fly relief | yes — wool lot, 120-day relief, `heatRelief` fixed | `runtime-probed`, targeted test |
| Hygiene mutates state and feeds lameness | yes — bedding 95, pest re-roll, care tasks, lameness leg (F4) | `runtime-probed`, `source-verified` |
| Condition diverges with management | yes — daily debit persists across ticks (F2) | `runtime-probed`, targeted test |
| Agent can see pressure + next action | yes — pressure, enabling tools, footbath age, alerts (F5) | `runtime-probed`, `source-verified` |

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
- No live model provider was invoked during the audit; during the implementation pass source and tests were updated to address the findings (see [findings-and-fixes.md](findings-and-fixes.md) — Implementation status).

Evidence classes used throughout:
- `source-verified` — read in the current source / docs.
- `runtime-probed` — executed on seed 1 through the engine or public tool surface (commands and outputs in [verification.md](verification.md)).
