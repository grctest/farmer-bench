# Prompt: The storm-tile-blowout farmer

Audit report for `prompts/environmental-prompts/49-storm-tile-blowout-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-28.

## Verdict

**READY — the storm-blowout loop is live, reachable and consequential end-to-end, and every finding in this report has been implemented and verified at the root cause (see the Implementation status table in `findings-and-fixes.md`).**

- Technical support: all cited anchors resolve; nightly blowout, blowout mutation, repair, sediment settlement and NAV pricing are live in source.
- Runtime support: `runtime-probed` on seed 5 and seed 1; a real blowout fires on seed 1 day 64 and seed 5 day 211; `repair_tile` settles the engine repair cost and restores 90% of design capacity.
- Storm gate: `STORM_RAIN_MM` = 25, `STORM_WIND_MS` = 12; the documented seeds produce qualifying storm nights and at least one blowout in a first-year calendar.
- Repair path: a blowout queues a `repair_tile` work order (`planOperation` + `createWorkOrder`), and `get_drainage_status`/`get_drainage_risk` share one nightly risk helper so reads agree with the roll.
- Install bounds: caller tile condition overrides are refused and waterway/wet-spot geometry is bounded; larger design coefficients price higher.
- Sediment: waterway sediment settles for any field with a waterway (tile or not) and the night's split is published as `lastNightlySoilLoss`.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed with a fixed seed; outputs stored in `probes/` | stages 1–7 (seed 5) and weather calendar (seed 1) |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-storm-signal.md](02-storm-signal.md)
- [03-blowout.md](03-blowout.md)
- [04-repair.md](04-repair.md)
- [05-nightly-wiring.md](05-nightly-wiring.md)
- [06-sediment.md](06-sediment.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed)

| Probe | Seeds | Purpose | Output |
|---|---|---|---|
| `probes/probe-nightly-storm.seed5.ts` | 5 | Drives the real Agronomy tick on each storm night; dispatcher reads + repair | `probes/probe-nightly-storm.seed5.out` |
| `probes/probe-drainage-economics.seed5.ts` | 5 | Install tile via dispatcher, price blowout / repair in NAV and waterlogging | `probes/probe-drainage-economics.seed5.out` |
| `probes/probe-sediment-settlement.seed5.ts` | 5 | Managed-field comparison of sound vs blown waterway at day 211; soil debit | `probes/probe-sediment-settlement.seed5.out` |
| `probes/probe-storm-tile.seed1.ts` | 1–10 | Pure-engine anchors + per-seed storm-night calendar | `probes/probe-storm-tile.seed1.out` |

## One-line findings (all implemented and verified on 2026-12-30)

| # | Severity | Finding |
|---|---|---|
| 1 | High | Seed 1 has no qualifying storm night, so the storm-blowout loop never fires on the canonical seed |
| 2 | High | Docs promise a queued `repair_tile` work order on blowout; no producer exists and the work-order effect path is dead |
| 3 | Medium | `get_drainage_risk` risk is not storm-gated; `get_drainage_status` ignores tile age, local weather and the season cooldown |
| 4 | Medium | `install_tile` accepts a 50 mm/day design and 100% waterway geometry at the flat 95,000 c/acre price |
| 5 | Medium | Annual tile-condition decay is cancelled by the day-1 upkeep, so condition never declines |
| 6 | Low | `get_drainage_risk` still shows a nonzero blowout probability while the tile is blown out |
| 7 | Low | Per-event waterway sediment debit is tiny next to the annual erosion term |
| 8 | Low | `get_drainage_status` omits `tileBlowoutDetail`; repair restores condition to 90%, not 100% |

## Method

- Read the required `lat.md` docs only (`land-water`, `weather`, `crops`, `tool-domains`, `tool-catalog`) plus the root `README.md`.
- Verified every `src/...#symbol` and `lat.md/...` anchor cited by the prompt (`verification.md`).
- Ran the Agronomy tick (the system that owns the nightly blowout roll and the erosion debit) on seed 5's qualifying storm nights, and used the public dispatcher for every agent-facing read/mutation (`install_tile`, `get_drainage_status`, `get_drainage_risk`, `get_erosion_status`, `get_field_status`, `get_observation`, `repair_tile`).
- Quoted NAV, capacity, waterlogging and sediment results from the emitted probe outputs; no provider/model was invoked.
