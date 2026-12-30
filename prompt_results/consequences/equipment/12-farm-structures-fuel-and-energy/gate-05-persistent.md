# Gate 5 — Persistent

Evidence class: **source-verified**. No runtime probe.

## Persisted fields that survive ticks / phases / years

| State | Field | Persists across |
|---|---|---|
| Structure condition & resale | `StructuresState.condition`, `resaleValueCents`, `fullResaleValueCents` | tick, phase, year (no reset path) |
| Storm stamp | `stormDamagePct`, `lastStormDamageDay`, `cause` | tick, phase, year; reset only when a repair/construct reaches 100 |
| Flood stamp | `floodProtected`, `floodProtectedThroughDay`, `floodProtectedYearIndex`; `lastFloodDamageEventId/YearIndex` on machines | cleared only at the next exposure night / by protection consume |
| Grain spoilage | lot `quantity`, `grade`, `storageQuality.storageLossPct`, `wetHoldingHours` | tick, phase, year |
| Fuel grade / contamination | lot `fuelGrade`, `fuelContaminationPct`, `fuelQualityStamp` | tick, phase, year |
| Fuel reserve | machine `fuelTankL`, `winterDiesel`, `coldStartRiskPct`; `power.generatorFuelL` | tick, phase, year |
| Outage state & debt | `power.gridUp`, `outageDaysRemaining`, `outageNights`, `outageFuelUsedL`, `outageFuelCostCents`, `lastOutage` | tick, phase, year |
| Incident & loss | `incidents[]` (status, actions, `lossDeadlineKeys`, `lossCount`, `lossKeysDropped`) | tick, phase, year |
| Greenhouse fault | `greenhouseClimate.fault {kind, untilDay}` (absolute ordinal) | absolute year*365+day |
| Protected structure | `extendedSystems.protectedStructures[]`, `field.protectedStructure.conditionPct` | tick, phase, year |
| Energy sites | `extendedSystems.diversified.energySites[]`, `lastSettledYearIndex` | tick, phase, year |
| Structure `constructReady` / construct order link | `constructReady`, `lastConstructWorkOrderId`, `constructYearIndex` | tick, phase; cleared on repair |

## Year boundary

- The only year-rollover write is the clock advancing `yearIndex + 1` (`clock.ts:140`); there is
  no reset of structure condition, storm/flood stamps, spoilage fields, fuel grade/contamination,
  outage state/debt or incident records anywhere in `src/`.
- `greenhouseClimate.fault.untilDay` is an absolute ordinal (`yearIndex*365 + day`), so a fault
  crossing Dec 31 stays active after rollover; `activeFault` compares against the absolute ordinal
  (`greenhouse-climate.ts:88-98`).
- Protected structure condition is re-synced each Night from the structure row
  (`syncProtectedStructureConditions`), so the field seam cannot drift out of persistence.
- Construction/repair stamps (`constructYearIndex`) are year-scoped by design: a construct job
  cannot double-apply in the same crop year but re-arms the next year
  (`applyStructureConstruction` at 1760-1802).

## Idempotency / replay

- Night yard-tank leak cost is once-keyed per tank-year-day
  (`fuelTankLeakOnceKey`, `postFuelTankLeakCostOnce`).
- Machine fire cash loss is once-keyed (`machine-fire-loss:${fireEventId}`,
  `settleMachineFireLoss` 1841); fire-site cleanup is once-keyed
  (`settleMachineFireCleanup` 965).
- Incident response action costs are once-keyed (`incidentResponseOnceKey`, 489);
  unmitigated-incident losses are once-keyed per deadline (`incidentLossOnceKey`, 695).
- Energy contract settlement is once-keyed per site-year (`settleEnergyContracts` 1061);
  power export is once-keyed per year/credit-sequence (`settlePowerExport` 741).

## Persistence gaps / caveats

- **F-04:** structure-level storm damage has no per-event dedupe key. Assets carry
  `lastStormDamageEventId`; structures do not. Re-running the same event tick would compound damage.
- `floodProtected` survives repair to 100% (`machinery-repair.ts:611-618`) until the next exposure
  night clears it; this is bounded (one night) but is a persistence nuance, not a leak.
- No runtime replay/year-boundary new-year simulation was executed; these are code-path claims.

## Evidence

`source-verified`: `clock.ts:140`; `infrastructure-assets.ts:1455-1660,1865-2090`;
`machinery-system.ts:2314-2375`; `machinery-system.ts:1841`; `emergency-response.ts:489-580,695-800`;
`power-system.ts:427-520`; `greenhouse-climate.ts:88-98`; `state/invariants.ts:887-1010`.