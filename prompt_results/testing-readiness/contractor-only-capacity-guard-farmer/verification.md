# Verification

Re-derived 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence
classes: `source-verified`, `doc-verified`, `runtime-probed`. A fixed-seed
(`1`) dispatcher probe was executed on a zero-owned-machine farm state.

## Source symbol anchors

`type` = engine function or registered tool name (tool handlers are inline
closures inside exported tool-entry arrays; a tool name is not itself an export).

| Anchor | File | Kind | File present | Symbol present | Exported |
|---|---|---|---|---|---|
| `contractor-capacity.ts#bookContractor` | `src/farmbench/engine/contractor-capacity.ts` | function | yes | yes | yes |
| `contractor-capacity.ts#contractorPoolCrewDays` | `src/farmbench/engine/contractor-capacity.ts` | function | yes | yes | yes |
| `contractor-capacity.ts#contractorQuotedRateCents` | `src/farmbench/engine/contractor-capacity.ts` | function | yes | yes | yes |
| `contractor-capacity.ts#applyContractorBookings` | `src/farmbench/engine/contractor-capacity.ts` | function | yes | yes | yes |
| `contractor-capacity.ts#cancellationPenaltyCents` | `src/farmbench/engine/contractor-capacity.ts` | function | yes | yes | yes |
| `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | `src/farmbench/engine/contractor-capacity.ts` | function | yes | yes | yes |
| `hire-contractor.ts#hire_contractor` | `src/farmbench/tools/registry/machinery/hire-contractor.ts` | tool name | yes | yes | entry `hireContractorToolEntry` exported |
| `machinery.ts#cancel_contractor_booking` | `src/farmbench/tools/registry/machinery.ts` | tool name | yes | yes | inside exported `machineryToolEntries` |
| `markets.ts#get_contractor_rate` | `src/farmbench/tools/registry/markets.ts` | tool name | yes | yes | inside exported `marketsToolEntries` |
| `machinery.ts#get_machinery_status` | `src/farmbench/tools/registry/machinery.ts` | tool name | yes | yes | inside exported `machineryToolEntries` |
| `capacity.ts#phaseCapacity` | `src/farmbench/engine/scheduler/capacity.ts` | function | yes | yes | yes |
| `capacity.ts#availableCrewHours` | `src/farmbench/engine/scheduler/capacity.ts` | function | yes | yes | yes |
| `capacity.ts#schedulableCrewSlots` | `src/farmbench/engine/scheduler/capacity.ts` | function | yes | yes | yes (0 callers) |
| `capacity.ts#overheadReserveHoursForState` | `src/farmbench/engine/scheduler/capacity.ts` | function | yes | yes | yes |
| `scheduler/index.ts#runScheduler` | `src/farmbench/engine/scheduler/index.ts` | function | yes | yes | yes |
| `crop-completion.ts#applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts` | function | yes | yes | yes |
| `reputation.ts#adjustReputation` | `src/farmbench/engine/reputation.ts` | function | yes | yes | yes |
| `reputation.ts#reputationPriceMultiplier` | `src/farmbench/engine/reputation.ts` | function | yes | yes | yes |
| `reputation.ts#reputationTermsMultiplier` | `src/farmbench/engine/reputation.ts` | function | yes | yes | yes |
| `community.ts#adjustNeighbourStanding` | `src/farmbench/engine/community.ts` | function | yes | yes | yes |
| `observe.ts#buildObservation` | `src/farmbench/engine/observe.ts` | function | yes | yes | yes |
| `registry.ts#availableToolsForState` | `src/farmbench/tools/registry.ts` | function | yes | yes | yes |

Note: the previous report's F-01..F-04 "symbol present but not exported" findings
were an artefact of checking tool-name strings for `export`; the entries are
exported through their tool-entry arrays (`machineryToolEntries`,
`marketsToolEntries`) and registered by name. They are not findings.

Cited files all present:
`src/farmbench/engine/contractor-capacity.ts`, `contractor-terms.ts`,
`src/farmbench/tools/registry/machinery/hire-contractor.ts`,
`src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/markets.ts`,
`src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/reputation.ts`,
`src/farmbench/engine/community.ts`, `src/farmbench/tools/registry/community.ts`,
`src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/observe.ts`,
`src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`,
`src/farmbench/tools/input-schema-fallbacks.json`.

## lat.md references (doc-verified)

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md#Contractor capacity` | yes |
| `lat.md/scheduler.md#Capacity` | yes |
| `lat.md/scheduler.md#Work orders` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/events-markets.md` (service price background) | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/tool-catalog.md#Machinery and labor` | yes |

## Runtime probe summary (seed `1`, zero owned machines)

Probe executed through `createSession` + `invokeTool`
(`src/farmbench/runner/dispatcher.ts`) with `state.machinery.machines = []`.
Full script is reproduced at the end of this file; outputs were:

```json
{
  "capacityZeroFleet": {
    "get_action_capacity": {
      "crew": 1, "machines": 1, "trucks": 0,
      "schedulableMachines": 1, "schedulableCrew": 1,
      "availableCrewHours": 5.785
    },
    "observation": {
      "machineSlots": 1, "crewSlots": 1, "truckSlots": 0,
      "contractorQuoteServices": ["spraying","combineHarvest","drill","plant","till","hauling","tiling","baling","trucking"],
      "contractorScore": 50
    }
  },
  "quoteVsChargeWeek0": {
    "till":          {"marketQuotedRateCentsPerAcre": 3930, "chargedRatePerAcre": 2590},
    "baling":        {"marketQuotedRateCentsPerAcre": 2030, "chargedRatePerAcre": 1400},
    "plant":         {"marketQuotedRateCentsPerAcre": 4920, "chargedRatePerAcre": 3270},
    "tiling":        {"marketQuotedRateCentsPerAcre": 17360, "chargedRatePerAcre": 17360},
    "combine_harvest":{"marketQuotedRateCentsPerAcre": 5070, "chargedRatePerAcre": 3500, "note": "3500 measured on the week-5 booking; week-0 immediate call returns CROP_NOT_MATURE"}
  },
  "bookCancel": {
    "lockedCostCents": 140000, "quotedRatePerAcre": 3500, "crewDays": 4,
    "quoteAfterBook": 5300, "afterBookBookedCrewDays": 2, "quoteAfterCancel": 5100,
    "penaltyCents": 35000, "cancellationPct": 0.25,
    "ledgerPostingsAdded": 1, "secondCancelCode": "UNKNOWN_BOOKING",
    "standingDelta": -3
  },
  "reputationPct": {"score10": 42, "score50": 50, "score90": 58},
  "reputationMarket": {
    "neutral": {"score": 50, "remainingPct": 45.45, "availableCrewDays": 11},
    "lowered": {"score": 10, "band": "blacklisted", "remainingPct": 38.18, "availableCrewDays": 9}
  },
  "plantDeadEnd": {
    "plantBookingCode": "OK",
    "plantZeroMachines": {"code": "NO_CAPABLE_EQUIPMENT", "data": {"reason": "no delivered, serviceable machine can perform this work", "workOrderStatus": "proposed"}},
    "plantWithOwnedFleet": {"code": "QUEUED"}
  },
  "harvestFieldZeroMachines": {"code": "NO_CAPABLE_EQUIPMENT"},
  "startTill": {"code": "OK", "status": "proposed"},
  "activateTill": {"code": "VALIDATION_ERROR", "data": {"field": "machineId"}},
  "immediateHarvest": {
    "code": "OK", "effect": "harvested", "costCents": 140000,
    "machineId": null, "wearHours": 0, "cornBu": 7397,
    "standStageAfter": null, "reputationAfter": 52
  },
  "bookedHarvestSettlement": {
    "scheduledAfter": 0, "standStageAfter": null, "cornBu": 8000,
    "cashAfter": 9860000, "reputationAfter": 52
  },
  "seasonQuotes": {
    "totalCostCents": 720400, "cornReferencePriceCents": 460,
    "probeYieldBu": 7397, "grossAt460Cents": 3402620
  }
}
```

## Probe reproducibility

The probe (kept outside the repo at run time, reproduced here for re-running)
does the following, in order:

1. `createRun({ seed: '1' })`, then `state.machinery.machines = []`; call
   `get_action_capacity` and `buildObservation`.
2. For each service (till, baling, plant, tiling, combine_harvest), read
   `get_contractor_market` week 0 then `hire_contractor` and compare the quoted
   rate to `ratePerAcre`.
3. Book `combine_harvest` `bookOnly` `startDay 40/endDay 47`, read
   `get_contractor_market` before/after, cancel via `cancel_contractor_booking`,
   re-cancel, and read the ledger posting count and contractor score.
4. `reputationAdjustedContractorCapacityPct(50, 10|50|90)` and
   `get_contractor_market` at contractor score 10.
5. Add a `seed-corn` lot, move the clock to day 50, book `plant` startDay 52,
   move to day 52, call `plant_field` with the booking id; control run with the
   starting fleet restored.
6. Build a mature corn stand (`createCropStand`, stage `mature`) and run both an
   immediate `hire_contractor` `combine_harvest` and
   `settleDueContractorBookings` on a due booking.
7. `contractorWeekQuote` + `contractorAdjustedRemainingPct` for weeks 5/7/16/30
   and sum the 40-acre cost.

No live model provider was invoked; no file under `src/`, `tests/`, catalogs,
config or `lat.md/` was modified.


## Post-implementation verification (2026-12-30)

Re-ran the fixed-seed (`1`) zero-owned-machine dispatcher probe and the targeted
regression suites after implementing F-01..F-10. The audit evidence above is the
pre-fix record and is unchanged.

### Commands and results

| Command | Result |
|---|---|
| `bun /tmp/probe-contractor.ts` (seed `1`, zero machines) | **pass** — `capacityZeroFleet` `machines 0, schedulableMachines 0` with `contractor.services` published; `get_contractor_rate` `OK` (`rateCents 5070`); till market quote `3930` = charged `3930`; `hire_contractor` with `cropId/seedUnits/seedUnit` `OK`; `plant_field` with the booked plant window `OK` (`standStage: planted`, `workOrderStatus: complete`) |
| `bun test tests/unit/entity-readiness/contractors-capacity-guard.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-contractor-only-capacity.test.ts` | **11 pass, 0 fail** (F-01..F-10) |
| `bun test tests/contractor-quote.test.ts tests/unit/entity-readiness/contractors-custom-planting.test.ts` | **25 pass, 0 fail** |
| `bun test tests/unit/engine/enh-crew-pools.test.ts tests/unit/engine/contractor-notice-text.test.ts` | **19 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-custom-drilling.test.ts` | **3 pass, 10 fail** — pre-existing `CONTRACTOR_UNAVAILABLE` for a 43–50 drill window (week 7 has 0 crew-days); reproduces unchanged when the `npcBookedSharePct` booking-gate change is reverted |
| `bunx biome check <10 touched TS files>` | **clean** (10 pre-existing warnings only) |
| `lat check` | pre-existing tree errors (252); the `contractorContext` link moved to `contractor-capacity.ts` and no new error was introduced by the edited sections |
| `bun run types` | environment-limited: killed after the 900 s budget on this machine (no output produced) |

### Probe outputs (seed `1`, zero owned machines)

```json
{
  "capacityZeroFleet": {
    "code": "OK", "crew": 1, "machines": 0, "trucks": 0, "schedulableMachines": 0,
    "contractor": {
      "weekIndex": 0, "availableCrewDays": 124,
      "services": {
        "till": {"availableCrewDays": 9, "remainingCapacityPct": 38.46, "quotedRateCentsPerAcre": 3930},
        "plant": {"availableCrewDays": 10, "remainingCapacityPct": 40.21, "quotedRateCentsPerAcre": 4920},
        "combine_harvest": {"availableCrewDays": 11, "remainingCapacityPct": 45.45, "quotedRateCentsPerAcre": 5070}
      }
    }
  },
  "get_contractor_rate": {"code": "OK", "rateCents": 5070, "quotedRatePerAcre": 5070},
  "quoteVsChargeTill": {"marketQuote": 3930, "chargeCode": "OK", "charged": 3930},
  "hireContractorTerms": {"code": "OK", "quotedRatePerAcre": 6530, "ratePerAcre": 6530},
  "plantZeroMachines": {"code": "OK", "standStage": "planted", "workOrderStatus": "complete"}
}
```

### Golden / reference artifacts

No golden or reference artifact was regenerated. The quote/charge change alters
charged contractor rates for every non-tiling service, so any golden that encodes
an absolute contractor hire cost will differ; the affected comparability is
recorded here rather than regenerated (the instructions forbid running
`golden:update` / `reference:year`).

### Additional targeted suites (2026-12-30)

| Command | Result |
|---|---|
| `bun test tests/scheduler-capacity.test.ts tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` | **46 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts` | **29 pass, 0 fail** |
| `bun test tests/unit/engine/contractor-transaction-wellbeing-network.test.ts tests/unit/engine/contractor-forfeiture.test.ts` | **22 pass, 0 fail** |
| `bunx lat check` (filtered to edited sections) | no errors from `machinery-labor.md`, `scheduler.md` or `unit-entity-readiness.md` edits |
