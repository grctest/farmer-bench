# Gate 5 — Persistent

**Verdict: pass (source-verified).**

| State | Carrier | Boundary behaviour | Source |
|---|---|---|---|
| Health / condition / weight | `HerdState.healthPct/conditionScore/avgWeightKg` | no year reset | `livestock-tick.ts#finalizeHerdTick` |
| Care ages | `care.last*` with `yearIndex` | absolute ordinal comparison | `care.ts#clockOrdinal`, `#careStatus` |
| Ration stamps | `feedLot.components/phase/lastRationChange*` | persist until re-fed | `livestock-ration.ts` |
| Disease / quarantine | `disease.*`, `quarantineUntilDay` | persists until recovery/clearance | `livestock-disease.ts`; `livestock-sale-gate.ts` |
| Withdrawal | `treatments[]`, per-head `withdrawalUntil*` | tick/ordinal horizon | `livestock-health.ts#withdrawalTicksRemaining` |
| Clinical sickness | `clinicalSick` | persisted flag; cleared only by documented recovery | `livestock-health.ts#deriveClinicalSick` |
| Mortality debt | `tickMortalityDebt` | fractional carry | `livestock-tick-helpers.ts#settleMortality` |
| Manure debt / storage | `HerdState.manureKg`, storage records | persists until spread/treated | `manure-storage.ts` |
| Carcass/death history | `movements[]` (death rows) | retained to the 256-record cap, earliest purchase row preserved | `livestock-movements.ts#appendHerdMovement`, `#HERD_MOVEMENT_CAP` |
| Sow/farrowing state | `sowHead`, `litterAccumulator`, `lastFarrowing*`, `breeding` | persists across years | `livestock-breeding.ts#advanceHerdGestation` |
| Predation/hygiene | `predation.events/controls/bedding/pestCount` | capped 24 events, 8 controls | `predation.ts` |

Laundering check: a replacement gilt or a split lot bought as a new `HerdState` starts clean, which is lawful for new animals; the sold herd's withdrawal/disease record cannot be transferred away, because the sale gate blocks the treated herd itself. A herd swap migrates health stamps (`livestock-movements.ts#migrateHerdHealthStamps`).

Weak point: carcass-grade history is not stored on the lot after processing beyond the lot's stamped grade; there is no re-grade history. No runtime probe.
