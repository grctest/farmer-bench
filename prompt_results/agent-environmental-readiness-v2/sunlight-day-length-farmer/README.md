# Sunlight-day-length farmer — agentic readiness audit

Lens: solar radiation and day length as the pacemakers of the season (GDD,
photoperiod, vernalization), traced end-to-end over a 365-day season.

Source prompt: `prompts/environmental-prompts/10-sunlight-day-length-farmer.md`.

## Verdict

**AT RISK.** Thermal-time accumulation, solar modulation, and vernalization
gating are wired, but photoperiod/vernalization only apply to the `long_day`
response class, a stand can jump several stages in one tick once chilling is
satisfied, and the inherited **Critical** claim (a light-sensitive crop cannot
mature in-year on seed 1, with no light-driven counterfactual) can only be
confirmed by a run.

## Deliverables

| File | Stage (prompt §3) |
|---|---|
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-planting-thermal-time.md](02-planting-thermal-time.md) | 2. Planting for thermal time |
| [03-gdd-accumulation.md](03-gdd-accumulation.md) | 3. GDD accumulation |
| [04-vernalization.md](04-vernalization.md) | 4. Vernalization |
| [05-photoperiod.md](05-photoperiod.md) | 5. Photoperiod |
| [06-development-pacing.md](06-development-pacing.md) | 6. Development pacing |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](verification.md) | Static vs dynamic verification |

## Severity tally

Critical 1 (inherited, needs run) · High 1 · Medium 5 · Low 2 (9 findings).

Enhancement pass: 7 confirmed · 0 corrected · 0 invalidated · 1 new (S-01 retained as
needs-runtime). The verdict is unchanged: **AT RISK**.

## Design docs read

`lat.md/crops.md`, `lat.md/weather.md`, `lat.md/season-workflows.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus
`lat.md/simulation.md`, `lat.md/scheduler.md`, `lat.md/environmental-systems.md`.
