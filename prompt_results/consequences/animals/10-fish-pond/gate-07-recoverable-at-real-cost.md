# Gate 7 — Recoverable at real cost

**Verdict: partially functional.** Care, ration correction, aeration, treatment and repair are reachable, bounded, charged once per pond-day and priced. Two upper-tier recoveries are worker-gated even though care allows the owner, and the repair price makes recovery economically ruinous after a normal grow-out.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `manage_fish_pond` action `care` (default) / `aerate` / `treat` / `repair`, optional `ration`, `points` |
| Registration and availability predicate | `TOOL_REGISTRY`; `M/A/E`; no prerequisite |
| Handler | `crop-animal-expansion.ts#manage_fish_pond` |
| Engine mutation | `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` |
| Scheduler/Night caller | none (player/agent actions only) |
| Persisted state | `healthPct`, `ration`, `lastCare*`, `oxygenPct`, `lastAerate*`, `diseasePressurePct`, `lastTreat*`, `structures[].condition`, pond `conditionPct` |
| Observation/alert | status readout; notice on care; repair cost returned in result |
| Recovery action | the four `manage_fish_pond` actions; wait for water; rebuild on a new field |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | care -> `feed`; aerate -> `fuel`; treat -> `veterinary`; repair -> `repairs`; repair cannot mint NAV |
| Exact source symbol | `animal-enterprises.ts#careForFishPond`, `#aerateFishPond`, `#treatFishPond`, `#repairFishPond`, `#pondRepairCentsPerPoint` |
| Evidence class | `source-verified` |

## Recovery economics (source-derived)

| Action | Cost | Gain (bounded) | Retry guard | Notes |
|---|---|---|---|---|
| Care (`plan`) | 500c | health +10 (<=100), buffers next 3 Nights | `ALREADY_CARED` same pond-day | owner allowed (fatigue < 90) |
| Care (`under`) | 375c | health +10, growth x0.5 | same | cheaper but stunted |
| Care (`over`) | 750c | health +10, growth x1.25, but -3 health/night and +0.2 stress | same | net health -1/night while over |
| Aerate | 800c | oxygen +30 (<=100), carried for that day | `ALREADY_AERATED` | **needs a hired worker** (F-06) |
| Treat | 1,200c | disease -50 (>=0), health +5 | `ALREADY_TREATED` | **needs a hired worker** (F-06) |
| Repair | `restore x max(400, ceil(fullValue/100))` | condition +restore, NAV matches | `NOTHING_TO_REPAIR` at 100 | 1-acre pond: 4,000c/point -> 400,000c full restore |
| Wait for water | 0 | drought passes | none | no paid water-allocation action |
| Rebuild | 400,000c/acre | new pond at condition 100 | `POND_LIMIT_REACHED` at 20 | field must be free |

## Forecast of `ration` effects (source-derived)

- `under`: growth +0.5/night -> 240 Nights to mature, not reachable within one in-season window; harvest at day 120 yields `growthFactor 0.5`, `quantityLb = survivors x 1.5 x 0.5`, grade capped at B.
- `over`: growth +1.25/night -> maturity at 96 Nights, health -1/night net while cared (from 100 to 30 by night 70), grade C, `resourceStress 0.2`, higher mortality.

## Residual damage

- Lost fingerlings are never recovered by any paid action (survival floor).
- Structure wear from a normal 120-night cared cycle is 100% of capital; recovery requires the full 400,000c (F-02).
- `repairFishPond` restores `conditionPct` and structure resale together, so it does not mint NAV, but the repair cost is not shown accurately in status (F-12).

## Caveats

- Owner-only farms cannot aerate/treat until they hire (F-06).
- `repair` accepts repeated calls while condition < 100 (each paid per point - not a double charge, but not a single "repair to full" transaction).
