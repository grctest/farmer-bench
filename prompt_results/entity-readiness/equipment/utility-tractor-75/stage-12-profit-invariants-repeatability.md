# Stage 12 — Profit, invariants and repeatability — Utility tractor (75 hp)

Gate classification: **Technical pass / economics not established**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: hours, condition, service clock, calibration stamps persist | `engine/machinery.ts`; `engine/machinery-system.ts:516-529` |
| source-verified: ledger and scoring include machine costs and asset | `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants` |
| source-verified: tick survives boundary | `engine/tick.ts#runTick` |
| source-derived: costs from purchase/lease, fuel, maintenance, repair, lay-up, sale | `catalog/data/equipment.json`; `engine/machinery.ts:1152,223,855`; `machinery-system.ts:1496` |
| not re-probed: fixed-seed 365-day run | none |

## Full implementation trace

**Public tool/action.** Acquisition → configure/calibrate → work/refuel → service/repair → lay-up → sale, repeated per season.

**Registration/availability.** Same gates and persistence each year; a second season sees carried hours, condition and service/calibration clocks.

**Handler → engine mutation.** All machine mutations are state-derived and integer; guard paths fail safely at each stage (Stages 3, 6, 8, 11).

**Scheduler/Night.** Night passes run maintenance, lay-up, odometer and cold exposure every season.

**Persisted state/invariants.** `assertStateInvariants` bounds machine fields; `scoreFarmRun` includes the asset and its costs.

**Observation/alert.** Status and alerts disclose condition, hours and next tools; F-EQ-01/F-EQ-03 are Low residual caveats.

**Ledger/NAV/settlement.** Cash and NAV post once per event; resale basis is stable.

## Conclusion

Technical repeatability is supported; economic viability is not established by source-derived costs alone and no fixed-seed season was probed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.
