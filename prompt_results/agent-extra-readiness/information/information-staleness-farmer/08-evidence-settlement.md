# 8. Evidence and settlement

Prompt question: **does a fixed-seed 365-day year produce observable evidence that pre-expiry flagging protected decisions, or is the mechanic cosmetic?**

## What a fixed-seed year shows

1. **The committed fixed-seed reference year** (`docs/reference/scripted-year-baseline.json`, `driver: scripted_farm_year`, 365 days, seed `"1"`) is the repo's published 365-day artifact: `outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`. The scripted driver does not purchase imagery or advice, so a scripted year exercises staleness only if the agent opts into the information economy. The reference run therefore cannot prove the staleness mechanic's customer value on its own.
2. **Season-spanning alert evidence (seed 1)**:
   - An imagery order on day 1 (14-day satellite revisit) is alerted on day 13 (pre-expiry), fresh on day 15, stale on day 16, and remains a stale alert indefinitely; a refresh on day 16 adds a new fresh order while the old stale alert remains.
   - The live season driver (`advance_one_day`, idle farm, seed 1) ran to day 200 with both day-1 and day-15 readings still in `buildObservation().alerts` as stale (`daysToExpiry` -185 and -171), and the day-1 advice read still present as three alerts (`advice:<id>:expiry` at -196, `advice:stale:<id>`, `advice:stale_signal:<ref>`). With no farming the run went `BANKRUPT` at day 325 (clock frozen at day 324, after which alert reads are refused).
   - A year-boundary order placed at year 0 / day 360 expires in year 1 / day 9; it is fresh on year 1 / day 9, stale on year 1 / day 10, and alerts one day before expiry (`year 1 / day 8`, `daysToExpiry: 1`).
   - A 14-day revisit product needs 27 refreshes for 365 days, while `MAX_IMAGERY_ORDERS = 12`; the cap is reached around day 168 (`order #13 → RECORD_CAP_EXCEEDED`, seed-1 probe with augmented cash). There is no discard/prune tool, so a season-long refresh schedule cannot be sustained.
   - An advice read bought on day 1 expires day 4 and produces a pre-expiry alert on day 2/3/4, then remains in the alert list as expired on day 5 and afterwards (duplicated with the observation stale block).
3. **Settlement evidence**: the VRI effect is consumed by `applyIrrigateCompletion` (see 07-decision-effect) rather than being observation-only, so a fresh vs stale reading does change a settled water outcome within the year. The mechanic is not purely cosmetic at the settlement seam, but it is cosmetic in the default scripted/reference year because nothing uses it there.

## Verdict

**Partially evidenced.** The flagging/gating mechanic is live and can change a decision within a year, but a fixed-seed 365-day season cannot be sustained end-to-end through the public tool surface: stale imagery alerts never retire after refresh and the 12-order retained cap blocks a season of refreshes. Advice staleness is observable and live but over-reports expired reads.

## Evidence

- `runtime-probed`: seed-1 lifecycle, year-boundary probe, 13-order cap probe.
- `source-verified`: `MAX_IMAGERY_ORDERS = 12` (imagery.ts:52), `adviceAlerts` unbounded lower filter (info-state.ts:281), `applyIrrigateCompletion` → `settleVariableIrrigation` (water-rights.ts:1890).
- `test-verified`: VRI decision-effect test passes; duplicate-alert observation test fails.
