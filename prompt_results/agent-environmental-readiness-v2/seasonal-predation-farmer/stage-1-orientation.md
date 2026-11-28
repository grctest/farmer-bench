# Stage 1 — Orientation (seasonal predation)

## Intent

`lat.md/livestock.md` and `lat.md/community-welfare.md` intend that the agent sees the calendar, seasonal predator band, herd exposure and housing/hygiene status before losses land.

## Verified implementation

- `buildObservation` declares `predationRiskBand`, `daysToPeak`, `historicalEvents` (`engine/observe.ts:927-929`). `source-verified`.
- `projectHerdBlocks` calls `predationRiskView(state, seed)` (`observe-views.ts:2104`) and derives `predationRiskBand` from `risk.nightlyRiskPct` (`:2249-2254`), plus `daysToPeak` and `historicalEvents` (`:2255-2256`). `source-verified`.

## Verdict

**Works.** The prior high-severity "historical band" defect is resolved; the agent now gets a forward seasonal risk signal.
