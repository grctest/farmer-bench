# Stage 5 — Cold exposure

Question: do machines left out through the freeze realistically degrade and break down?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` and `lat.md/environmental-systems.md#Environmental readiness integration` say cold-start risk and exposure settle in a 365-day run.

## What works (source-verified)

- `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:1647-1719`) runs only at Night and only when `isFreezingSeason(clock.day, temperatureC)` (`:1652-1665`, temperature from `weatherForRunDay` at `:1655-1661`). It applies once per machine/day via `lastColdExposureYearIndex`/`lastColdExposureDay` (`:1677-1682`).
- Loss = `machineColdExposureLossPct(temperature, risk)` (`machinery.ts:1331-1345`), up to 8% per night, and is **capped at six exposure nights per year** (`machinery-system.ts:1687-1692`, `exposureCount >= 6 ? 0`). The result calls `withRecomputedResale` and stamps `coldStartRiskPct`, count and day (`:1696-1703`), and emits `MACHINE_COLD_EXPOSURE` with `lay_up_machine` as the enabling tool (`observe-alerts.ts:2227`).
- Separately, worked machines in a freeze accrue `COLD_WEAR_MULTIPLIER = 2` wear (`machinery.ts:140`; `machinery-system.ts:382,395,416`) and a 0.25 cold-start breakdown uplift (`machinery.ts:1307-1313`; `machinery-system.ts:317-320,379`).

## What is broken / missing for an AI agent

- The six-night cap bounds annual neglect cost: after six freezing nights, further exposure is free even though the weather is still freezing. A careful-vs-neglect comparison saturates quickly and may understate the benefit of lay-up.
- Only machines in the fuel regime or `winterExposureEligible` are exposed (`:1669-1675`); other idle implements never degrade outdoors, so "leave it out" is free for much of the fleet.
- No notice is emitted on the sixth night to tell the agent the loss has saturated.

## How to fix

- Replace the hard six-night cap with a diminishing but positive loss, or publish `coldExposureCount` and `remainingExposureNights` in status.
- Extend eligibility to idle implements without fuel, using `sprayerWaterFreezeRisk` where appropriate.
