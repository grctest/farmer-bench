# Prompt: The ambient-humidity aeration farmer

Audit report for `prompts/environmental-prompts/52-ambient-humidity-aeration-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-28.

## Verdict

**PASS — the weather → equilibrium → aeration → over-ceiling drying → grade heat-damage → settlement loop is reachable and settles through the public dispatcher.**

- Technical support: every cited anchor resolves against current `src/`; equilibrium, aeration, drying, fuel, heat damage and settlement all have live state mutations and ledger postings.
- Runtime support: `runtime-probed` on seed 1 through the public dispatcher (`get_observation`, `get_storage_status`, `manage_storage` actions `aerate`/`dry`/`set_drying_temp`/`refuel_dryer`, `sell_spot`), plus the 365-day weather calendar and the fixed over-ceiling heat probe.
- Economic result: weather-aware aeration beat doing nothing by $187.56 and beat fuel drying by $611.59 on a 1,000-bu 22% corn lot carried from day 250 to day 365; moisture is not cosmetic. Heat damage is now reachable via `set_drying_temp overCeiling: true` and carries the grade dockage to settlement.
- Original blocking gap resolved: `set_drying_temp` now accepts an explicit `overCeiling` opt-in (up to 120 °C) that persists a hot setpoint, `heatDamageShare` becomes positive, and the lot settles as `heat_damaged`. The pre-fix audit verdict (2026-12-28) was CONDITIONAL on finding 1; that finding is now implemented and verified (see `findings-and-fixes.md` → Implementation status).
- Remaining note: aeration is still cheaper than fuel drying for a slow 22→15 point drop (finding 8). That is an informational balance observation, not a functional blocker; the over-ceiling dryer now provides the speed-versus-dockage alternative.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher probes; outputs stored in `probes/` | stages 1–4, 5 (unreachability), 6–7 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-weather-humidity.md](02-weather-humidity.md)
- [03-equilibrium.md](03-equilibrium.md)
- [04-drying.md](04-drying.md)
- [05-heat-damage.md](05-heat-damage.md)
- [06-settlement.md](06-settlement.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed)

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-weather-humidity.seed1.ts` | 1 | 365-day RH + equilibrium calendar; observation humidity exposure | `probes/probe-weather-humidity.seed1.out` |
| `probes/probe-aeration-equilibrium.seed1.ts` | 1 | Dispatcher `aerate` at dry vs humid air; fan cost; daily cap; rewetting hold; alert | `probes/probe-aeration-equilibrium.seed1.out` |
| `probes/probe-drying-fuel.seed1.ts` | 1 | Dispatcher `dry` moisture/fuel/ledger; `set_drying_temp` 90 °C clamp; heat-damage reachability | `probes/probe-drying-fuel.seed1.out` |
| `probes/probe-settlement.seed1.ts` | 1 | `sell_spot` settlement for wet / dry / heat-damaged / grade-1 corn | `probes/probe-settlement.seed1.out` |
| `probes/probe-profit.seed1.ts` | 1 | 116-day stored-grain window: none vs weather aeration vs dry-at-harvest | `probes/probe-profit.seed1.out` |
| `probes/probe-overceiling-heat.seed1.ts` | 1 | `set_drying_temp overCeiling=true` → 90 °C, `heatDamageShare` 0.09, grade `heat_damaged` | `probes/probe-overceiling-heat.seed1.out` |
| `probes/fixed/*.out` | 1 | Re-run of the five audit probes against the fixed tree | `probes/fixed/` |

## One-line findings

> Historical audit snapshot from 2026-12-28. All findings below are now implemented and
> verified; see Implementation status at the end of this file.

| # | Severity | Finding |
|---|---|---|
| 1 | High | Heat-damage dockage is unreachable: `set_drying_temp` caps at the crop ceiling and unset dryers default to it, so `heatDamageShare` is always 0 in play |
| 2 | Medium | `aerate` maps the daily fan-hour cap refusal to `enablingTool: 'repair_machine'`; the correct `get_storage_status` branch is dead code |
| 3 | Medium | `refuel_dryer` refuses on a fresh farm (`no persisted dryer`) and points at `build_structure`, which cannot build a dryer; `set_drying_temp` is the only thing that creates one |
| 4 | Low | `dry` reports `dryingTempSource: 'persisted_dryer_state'` when no dryer is persisted and the ceiling fallback is used |
| 5 | Low | `aerate` charges the fan on rewetting air (`held_rewetting_risk`, moisture unchanged) with no refusal or opt-in |
| 6 | Low | `set_drying_temp` returns `enablingTool: 'dry_batch'`, which is not a registered tool (it is `manage_storage action=dry`) |
| 7 | Low | `get_storage_status` per-lot readout omits the persisted aeration stamp that `get_observation` exposes |
| 8 | Info | Weather-aware aeration strictly dominates fuel drying on cost (~$115 vs ~$761 for the same 22→15 point drop) |

## Method

- Read the required docs only: `README.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/season-workflows.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus the cross-referenced `lat.md/crop-operations.md` (`Valuation and moisture`, `Hauling, drying, and harvest intake`). No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was read.
- Verified every `src/...#symbol` anchor cited in section 4 of the prompt (`verification.md`).
- Ran five fixed-seed dispatcher probes on seed 1; every stage claim marked `runtime-probed` cites a stored output under `probes/`.

## Implementation status (2026-12-29)

Findings 1–7 and the stage-level findings 9–11 are implemented and verified; finding 8
is an informational balance note (no threshold change). Details, files/symbols and
evidence are in [findings-and-fixes.md](findings-and-fixes.md) → Implementation status
and [verification.md](verification.md) → Post-implementation verification.

Fresh dispatcher probe outputs re-run against the fixed code are under `probes/fixed/`,
plus `probes/probe-overceiling-heat.seed1.ts` for the previously unreachable heat-damage path.
