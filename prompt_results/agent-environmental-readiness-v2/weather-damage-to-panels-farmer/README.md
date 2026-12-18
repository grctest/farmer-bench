# Weather damage to panels — agent-readiness audit (re-audit)

Lens: extreme weather damaging structures; surviving hail, derecho and blizzard without
losing panel and building value. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

This is a **re-audit after remediation**. It is static: `lat.md` docs, `README.md`, `src/`
code and grep/glob only. **No runtime probe was run** (no tests, no check chain, no 365-day
simulation). The previous report in this folder is the baseline; every claim was re-checked
against current `src/`.

**Verdict: READY-WITH-GAPS.** Structure damage is real and reaches NAV: storms lower
condition and resale, scoring prices the write-down, energy settlement derates by condition,
and repair/insurance paths exist. But the two central lens gaps remain: hail never reaches
panels by swath (all structures take uniform event damage), and fire is charged twice on the
burned structure, and once to every machine and infrastructure asset. Remediation since the
previous audit closed the structure-observation gap and localized hail for field-linked
infrastructure assets, but did not change the panel path.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_structure_status` now exists; condition, resale, storm damage and enabling tools are observable. |
| 2 | Extreme signal | [02-extreme-signal.md](02-extreme-signal.md) | Extremes are default-enabled and reachable, but the pack gates only the heat dome and declared triggers stay metadata. |
| 3 | Hail swath | [03-hail-swath.md](03-hail-swath.md) | Swath prices crops and field-linked assets; panels and other structures still take uniform severity. |
| 4 | Event registration | [04-event-registration.md](04-event-registration.md) | Storm/fire events write structure condition; fire double-damages, and exposure scope is still farm-wide. |
| 5 | Structure entry | [05-structure-entry.md](05-structure-entry.md) | Energy sites are ordinary structures; condition derates kWh, but settlement is one day-365 snapshot and the floor ignores condition. |
| 6 | NAV haircut | [06-nav-haircut.md](06-nav-haircut.md) | One write-down authority lowers condition + resale, priced in both NAV bases; per-structure lines are still missing. |
| 7 | Profit | [07-profit.md](07-profit.md) | Panels are vulnerable, but the only panel lens is a synthetic power proxy; repair profitability is unproven. |

See [findings-and-fixes.md](findings-and-fixes.md) for dispositions and the severity-ranked
open list.

## Disposition counts

- Previous findings F1–F6: **0 resolved, 3 partially resolved** (F2, F3, F5), **3 still
  present** (F1, F4, F6).
- New findings in this re-audit: **10** (N1–N10: 6 Medium, 4 Low).
- No Critical finding. High: **F1** (fire double-damage) and **F2** (hail swath never reaches
  panels).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none** in this re-audit); **historical** =
CHANGELOG/lat.md past change.
