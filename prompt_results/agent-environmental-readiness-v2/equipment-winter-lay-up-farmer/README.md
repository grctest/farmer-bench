# Equipment winter lay-up farmer — agent readiness audit

Audit of the winter lay-up loop for `prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md`.

Re-derived from the current tree on 2026-12-28 using:

- design review of `lat.md/` and `README.md`;
- static trace of the machinery, scheduler, observation, schema, and lifecycle-driver code;
- fixed-seed dispatcher probes with seed `1`;
- a seed-`1` 37-night winter-window probe covering days 329–365;
- selected existing unit tests;
- the published `equipment-winter-lay-up-farmer` lens counterfactual.

## Verdict

**Implemented and agent-ready.** The winter lay-up loop now has one exported engine authority (`applyMachineLayUp`) shared by `lay_up_machine` and the Night pass, temperature-aware automatic storage (no day-1 fleet lay-up on a warm opening), generalized `sq_ft` covered-shed resolution, an 8,500-cent balanced posting, persistent lay-up state, and real full-winter cold exposure (120-night ceiling). Ordinary status and observation reads surface idle/busy work occupancy, shed and through-year stamps, exposure history, and the freeze window. Return-to-service paths agree (no fee trap), and the published counterfactual is a 365-day tool-driven season comparison. All findings F-01–F-10 are implemented; targeted test and probe evidence is in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence summary

| Check | Result |
|---|---|
| `get_machinery_status` reachable and returns fleet state | Runtime-probed, seed `1` |
| Lay-up visible in `get_machinery_status` | `laidUp`, year and day visible; shed, schedule/idle and exposure history absent |
| Freeze deadline exposed in normal status | No; only via `lay_up_machine` dry-run, and that countdown uses the calendar predicate |
| `lay_up_machine` exposed and state-mutating | Runtime-probed: `OK`, 8,500-cent balanced posting |
| Shed capacity and no-cover rejection | Source-verified and unit-tested |
| Lay-up protects via cold-exposure settlement | Runtime-probed in winter window: 0 condition loss vs exposed controls |
| Neglect punished by real condition/resale loss | Yes in a no-shed arm, but capped at six charged nights |
| Full 365-day whole-farm dispatcher run | Not run: observed cost was roughly 10 seconds per simulated day in this environment |
| Published lens counterfactual | Runtime-probed: 1-day synthetic first-machine condition patch, not a lay-up workflow |

## Report contents

- [verification.md](verification.md) — evidence classes, probe details, and limits
- [01-orientation.md](01-orientation.md) — `get_machinery_status` and idle/lay-up visibility
- [02-deadline.md](02-deadline.md) — `isFreezingSeason`, timing signal, and countdown
- [03-lay-up-action.md](03-lay-up-action.md) — `lay_up_machine`, cost, Notice, and stored state
- [04-enforcement.md](04-enforcement.md) — whether lay-up changes settlement and work eligibility
- [05-cold-exposure.md](05-cold-exposure.md) — exposed machines, degradation, and the annual cap
- [06-cost-and-nav.md](06-cost-and-nav.md) — ledger settlement and value avoided
- [07-profit.md](07-profit.md) — fixed-seed economics and the season-level verdict
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes

## Core evidence-backed findings (baseline audit, now implemented)

> These findings were re-derived before the implementation pass; see the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md) for resolution evidence.

1. **High — automatic lay-up runs on day 1 because the Night path uses the calendar-only freeze predicate.** Seed `1` day 1 has `freezing: false` from live weather, yet one `advance_one_day` call stores all 10 starting machines and charges 85,000 cents. The tool path and cold-exposure settlement use different freeze authorities.
2. **High — `applyMachineLayUp` remains private and duplicates the public tool logic.** The Night path and `lay_up_machine` enforce different checks and cannot be tested or called through one engine authority.
3. **High — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` stops all damage after six nights.** In a no-shed 37-night probe, each machine took exactly six exposure notices and then stopped losing condition for the rest of winter.
4. **Medium — the deadline and idle state are not surfaced by ordinary status reads.** `get_machinery_status` has no countdown, idle flag, active-order list, lay-up structure, or exposure count.
5. **Medium — notice guidance points to paid `unlay_machine` while `draw_machine_from_layup` clears the same state for free.**
6. **Medium — the published `equipment-winter-lay-up-farmer` counterfactual is a one-day synthetic condition patch, not a 365-day lay-up workflow.**

The complete ranked list and exact file/symbol fixes are in [findings-and-fixes.md](findings-and-fixes.md).

