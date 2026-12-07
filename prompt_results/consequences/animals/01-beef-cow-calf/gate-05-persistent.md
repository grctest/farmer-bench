# Gate 5 — Persistent

Health, condition, withdrawal, quarantine, disease severity, disposal clock,
calving/genetics records and cull history must survive tick, phase and year boundaries.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Tick persistence | `finalHerd` spreads health, condition offset, disease, gestation, daysSinceBirth | `livestock-tick.ts:1741-1798` | source-verified |
| Treatment/withdrawal | `withdrawalTicksRemaining = max(0, start+withdrawal-currentTick)` | `livestock-health.ts:174` | source-verified |
| Quarantine | `disease.quarantined` + `quarantineUntilDay` | `livestock-sale-gate.ts:465-487` | source-verified |
| Disposal clock | death movement ordinals paired to dispose tasks | `staleDisposalClock` (`livestock-husbandry.ts:1562-1594`) | source-verified |
| Colostrum year reset | clears newborns/fed/missed only on birth-year rollover | `resetColostrumForYear` (`livestock-nutrition.ts:390-404`) | source-verified |
| Movement stamps | withdrawal/quarantine carried on herd replacement | `migrateHerdHealthStamps` (`livestock-movements.ts:729`) | source-verified |
| Cull history | movement records, capped 256 | `HERD_MOVEMENT_CAP` (per `lat.md/livestock-systems.md:107`) | committed-artifact |

## Verdict

Functional. `resetColostrumForYear` only clears the neonatal counters and does not heal
an adult cow (it leaves reserve, SCC, disease and health untouched). Withdrawal,
quarantine and disposal ordinals are absolute-day keyed and survive rollover.
