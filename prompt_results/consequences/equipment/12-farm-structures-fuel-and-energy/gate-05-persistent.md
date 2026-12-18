# Gate 5 - Persistent

Condition, storm/flood stamps, spoilage, contamination, outage debt and
damaged output must survive documented boundaries.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Any state mutation followed by `advance_one_day`/`end_day` across day 365; `sell_structure`; `settle_energy_contracts` in a second year. [source-verified] |
| Registration/availability predicate | Year-crossing tools stay registered; `settle_energy_contracts` is year-keyed and becomes due again in a new year (`lastSettledYearIndex !== clock.yearIndex`). [source-verified] |
| Handler | `clock.ts#advancePhase` is the only rollover; no structure/fuel/power handler runs at rollover. [source-verified] |
| Engine mutation | `advancePhase` at day 365 returns `{yearIndex + 1, day: 1, phase: 'morning', ticks + 1}` and touches no other state. `structuresWearNight`, storm stamps and `applyYardTankLeak` use `yearIndex` only for notice/once-key identity, not for resetting condition. [source-verified] |
| Scheduler/Night caller | Rollover happens between ticks; the next Night passes read the carried state. [source-verified] |
| Persisted state | Carried across: structure condition/resale/`stormDamagePct`/`cause`/`floodProtected*`; lot grade/contamination/quantity; power `gridUp`/`outageDaysRemaining`/fuel/export meter; incidents list; infrastructure failed stamps; protected structures and greenhouse climate; energy sites and decommission payables. No rollover writer resets them (only `advancePhase` runs). [source-verified] |
| Observation/alert | Year-stamped notices (`...-${yearIndex}-${day}`) recur; the observation reads the carried state. [source-verified] |
| Recovery action | Repair/refuel/service in the new year; energy settlement due again. [source-verified] |
| Buyer/disposal gate | Sale in year 2 quotes the carried condition. [source-verified] |
| Ledger/NAV settlement | Ledger postings persist with year-scoped once keys (`fuel-tank-leak:tank:year:day`, `energy-settlement:<site>:<year>`, `power-export-settlement:<year>:<seq>`, decommission book/discharge keys). `computeNav` prices carried state. [source-verified] |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `diversified-enterprises.ts#decommissionBookingOnceKey`/`#decommissionDischargeOnceKey`; `fuel-pricing.ts#fuelTankLeakOnceKey`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PASS.**

No year-boundary reset of condition, storm/flood stamps, spoilage,
contamination, outage debt, fuel grade or damaged output was found. Two
qualifications: `floodProtectedThroughDay`/`floodProtectedYearIndex` are
never read, so a stale protection can survive into a later year until a flood
night consumes it (F-12-07); and a lay-up stamps `layUpThroughYearIndex:
year + 1`, so protection spans two winters by design (`machinery-system.ts#layUpProtectionActive`).
