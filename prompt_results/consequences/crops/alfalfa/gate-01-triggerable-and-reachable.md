# Gate 1 — Triggerable and reachable

**Verdict: Partially functional.**

The public seeding, cutting, baling, sale and termination paths exist and are
registered without state predicates. The catalog cut window (months 5/6/8/9) is
advisory only and no winterkill trigger exists, so two of the prompt's named
triggers (late seed into winterkill; a calendar cut window) are not gateable
consequences.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `plant_field` (`registry-work-order-planting.ts`); `manage_forage` (`registry-work-order-forage.ts#forageToolEntries`; args `action`, `operation`, `fieldId`, `cropId`, `acres`, `storageId`, `lotId`, `targetHeadDays`, `note`, `budget`); `harvest_field` (`registry/field-work.ts`); `terminate_crop` (`registry/field-work.ts`); `sell_forage` (`registry/markets.ts`; args `product`, `quantityKg`, `lotId`) |
| Registration / availability predicate | `manage_forage` order 24.85, phase `M/A/E`, no `available` predicate; `sell_forage` order 51.9, phase `M/A/E`; `harvest_field` phase `*`; `terminate_crop` phase `M/A/E` — all admitted by `availableToolsForState` (`tools/registry.ts`) |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts`), `applyForageWorkOrderCompletion` (`forage.ts`), `applyHarvestFieldChanges` (`crop-completion-harvest.ts`), `createTerminateWorkOrder` (`registry-work-orders.ts`), `sell_forage` invoke (`registry/markets.ts`) |
| Engine mutation | `beginForageCut` writes a `ForageFieldRecord` windrow and `lastForageCutYearIndex`; `baleForage` mints `ForageLotRecord` + `hay` inventory row; `applyHarvestFieldChanges` resets a perennial stand (stage `planted`, GDD 0, `cutIndex+1`); `applyCoverTermination` removes the stand and banks N |
| Scheduler / Night caller | `scheduler` completes the work order; `labor-system.ts#runNightDomainPasses` calls `advanceForageNight` (`forage.ts`) |
| Persisted state | `extendedSystems.forage` (`fields`, `lots`, `tests`, `budget`, monotone sequences), `fields[].cropStand`, `fields[].fieldHistory`, `inventory`, `notices`, `ledger` |
| Observation / alert | `observe.ts` `forage.cutWindow`, `forage.windrows`, `forage.lots`; `forageAlerts` merged at `observe-views.ts`; `FORAGE_COMBUSTION`, `FORAGE_BALE_BLOCKED` notices; `UNSAFE_FORAGE_REFUSED` from `waste-system.ts` |
| Recovery action | `manage_forage` bale/rake, `terminate_crop` → `plant_field`, `sell_forage`; no hay re-conditioning tool |
| Buyer / disposal gate | `sell_forage` refuses via `forageLotSaleBlockReason` (`WET_BALING_COMBUSTION_RISK`) and `lotSettlementGuard`; unsafe-forage disposal charged once by `chargeUnsafeForageDisposalOnce` (`waste-system.ts`) |
| Ledger / NAV settlement | `pay` (storage cost) and `postLedgerEntry` on spoilage/combustion (debit `losses`, credit `inventory`); `sellSpotLot` credits `crop_sales`/`cash`; NAV via `computeNav` → `perennialStandValueCents` |
| Exact source symbol | `forageCutBlockReason`, `beginForageCut`, `baleForage`, `forageCutWindow`, `advanceForageNight`, `forageAlerts` (`engine/forage.ts`); `harvestWindowBlock` (`tools/harvest-gates.ts`); `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts`); `alfalfaEstablishmentFactor` (`engine/crop-quality.ts`) |
| Evidence class | source-verified |

## Reachable triggers (verified)

- **Seed outside the catalog window** — `outsideCatalogWindowWarning`
  (`work-order-planning.ts`) is non-blocking. `plantingDateYieldFactor` prices
  the offset via `PLANTING_SLOPES.alfalfa` (optimal Jan DOY 237, late
  0.004/day); `finalPlantingCoverage` voids insurance past `FINAL_PLANTING_DAYS.alfalfa = 250`
  and `FINAL_PLANTING_VOID_FACTOR` (0.7) applies. `alfalfaEstablishmentFactor`
  adds a late factor on the **run-day** basis (F-02).
- **Cut late / skip a cut** — reachable by omitting `manage_forage` /
  `harvest_field`; `daysDelayed` from `harvestDelayDays` (harvest path) or
  `cutDay` (forage path); `forageMaturityFeedFactor` and
  `alfalfaForageQuality` price it.
- **Rain on windrow** — `cureWindrowDay` adds rain on `precipMm > 1` and
  increments `rainHits`; `baleForage` feeds `Math.min(1, rainHits*0.5)` into
  `harvestQualityOverlay` and `foragePriceFactor` applies the 0.85 rain factor.
- **Wet baling** — `baleForage` refuses moisture `>= 22`
  (`WET_BALING_SEVERE_MOISTURE_PCT`); 18.1–21.9% can be baled and stamps
  `combustionRiskPct`.
- **Repeated cutting pressure** — capped at one `manage_forage` cut per field per
  crop-year (`forageCutBlockReason`); repeats allowed on the `harvest_field`
  path (`cutIndex`).
- **Machine misuse** — `machineCapabilityVerdict` checks `CROP_SCOPE_MISMATCH`
  (forage_cutter `crop_scope: ["alfalfa","cover_mix"]`) and `NO_CAPABLE_EQUIPMENT`;
  a generic combine lacks `mow_forage`/`bale_forage`.

## Unreachable / absent triggers (qualified)

- **Winterkill** — no source symbol, state field, caller or notice models
  over-winter stand injury (`rg -i winterkill` finds only bee/predator comments).
  The only stand-kill path is `evaluateCropKillGates` → `frostKillGate` at
  `FROST_CROP_HARDINESS_C.alfalfa = -8` (needs ≈ −10.2 °C and `stage !== 'mature'`).
- **Catalog cut window (months 5, 6, 8, 9)** — `harvestWindowBlock`
  (`tools/harvest-gates.ts`) only gates `harvest.kind === 'date_range'`; alfalfa
  is `kind: 'months'` and is ignored. No calendar gate exists on either path.
- **Buyer-specific gates (`processor`, `feed_mill`, `coop_contract`)** —
  `sell_forage` accepts no `buyerId`; those channels exist only for grain and
  never see a `hay` lot.
- **Re-condition bales** — no tool exists; the only recovery is sale or the
  unsafe-forage disposal path.
- **Stand thinning** — cutting never mutates stand density; no
  `standThinningPct` state exists.

## Gate 1 evidence summary

- Reachable consequences: seeding timing, harvest delay, rain, wet baling,
  machine scope misuse, sale refusal.
- Missing consequences: winterkill, calendar cut window, buyer-specific refusal,
  stand thinning.
