# Stage 3 — Storage

Goal: register priced storage, watch it fill from herd generation, draw it down with
applications, charge overflow once per episode, and cure compost through the Night pass.

## Surface (source-verified)

| Tool / action | Phase | Handler → engine | Evidence |
|---|---|---|---|
| `manage_manure action=register` | `M/A/E` | `manureStorageToolEntries` → `registerManureFacility` | source-verified |
| `manage_manure action=status` | `M/A/E` | → `manureAlerts`, `manureReconciliation`, `manureStorageFor`, `daysToFull`, `mmpCadenceView` | source-verified |
| `manage_manure action=dispose` | `M/A/E` | inline: removes an empty facility | source-verified |
| Night `advanceManureStorageNight` | Night | `createFinanceSystem` calls it after `settlementSweepsNight` | source-verified |
| `assertManureStorageState` / `assertManureStorageMassConservation` | every invariant check | `invariants-extra.ts` / `manure-invariants.ts` via `assertStateInvariants` | source-verified |

`registerManureFacility` validates kind ∈ {`pit`,`lagoon`,`stockpile`}, `capacityKg ≥ 1`,
non-empty id; duplicate id → `ALREADY_CONTAINED`; ≥12 facilities →
`RECORD_CAP_EXCEEDED`; cost = `round(capacityKg × costPerKg kind)` with pit 1.2, lagoon
0.8, stockpile 0.4 cents/kg; cash check; `pay(..., 'storage')` posts `storage` debit /
`cash` credit; persists `facilities[]` with `conditionPct: 100`.

## Generation and fill (source-verified)

- `dailyManureKg(state)` = `Σ manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1)`
  — the calibrated estimator published on `manage_manure status`.
- `advanceManureStorageNight(state, clock, seed)`:
  - `generation = manureReconciliation(state).fillKg = max(0, herdManureKg − lastHerdKg)`.
  - `drawdown = appliedTodayKg(state, clock)` — records for today **without** `storageDrawn`.
  - `drawManureFromStorage(state, drawdown, 'applied')` runs first.
  - `acceptedKg = min(generation, capacityHeadroomKg)`; each facility fills
    headroom-proportionally.
  - `clampLossKg = generation − acceptedKg` is removed from the herd pool; the herdp
    pool is then re-synchronised by `manureStorageLastHerdKg = herdManureKg(...)`.
  - mass ledger adds `filledKg += generation`, `clampLossKg`.
- Direct `apply_manure` records are stamped `storageDrawn: true`, so `appliedTodayKg` skips
  them (the handler already drew synchronously from the same pool — no double debit).
  In other words, current source does **not** let the Night pass consume `apply_manure`
  records; it consumes only legacy records lacking the `storageDrawn` stamp. The single
  mass debit is the synchronous one in `apply_manure`.
- `removeManureFromPool` reduces the pool (and `manureStorageLastHerdKg` when facilities
  exist); `drawManureFromStorage` draws in stable facility order and never more than the
  facility holds.

## Overflow and compost (source-verified)

- Overflow episode: if `clampLossKg > 0` and a facility is full and is not in
  `state.extendedSystems.manureOverflowMarks`, the mark is added, `pay(...overflowFineCents,
  'fines')` posts a balanced fine (pit 12,000, lagoon 18,000, stockpile 8,000) and a
  `MANURE_OVERFLOW` notice is emitted. The mark is cleared only when the facility falls to
  ≤ 90% of capacity (`MANURE_PROVISIONAL_FREEBOARD_PCT`). This is the MF-04 fix: repeated
  full nights do not re-charge.
- Compost curing: `bernoulli(0.4, seed, 'manure.compost', day, 'heat:<id>')` sets temperature;
  `cured = turnCount ≥ COMPOST_TURNS_REQUIRED (3) && age ≥ COMPOST_CURE_DAYS (60)`;
  once cured, `COMPOST_CURE_LABOUR_HOURS` (2 h) × `COMPOST_LABOUR_CENTS_PER_HOUR` is posted
  once (`curedOnYearIndex` guard).
- `manureAlerts` emits `manure:full:<id>`, `manure:unsafe_freeboard:<id>`,
  `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured:<id>`,
  `manure:turn_due:<id>`; consumed by `observe-views.ts` alert fan-in.

## Night caller trace

`src/farmbench/engine/finance-system.ts#createFinanceSystem` (all inside the `night`
phase gate):

```
communityComplaintsNight → financialLifecyclesNight → structuresWearNight →
insuranceBillingNight → payrollPenaltyNight → insuranceSettlementNight →
[patronage/taxAudit order] → leaseRentNight → patronageNight → theftNight →
grantReceiptsNight → inspectionLotteryNight → disposalCompoundingNight →
crpRentalNight → machineryLeaseNight → propertyTaxNight → upkeepReserveNight →
statusNoticesNight → interestAccrualNight → settlementSweepsNight →
advanceConsultationNight → advanceAdviceNight → advanceManureStorageNight →
advanceMarketRhythmNight → inventoryCarryChargeNight → settleStripTrialsNight →
covenantsNight
```

`settlementSweepsNight` calls `sweepMmpDeadlines` before `advanceManureStorageNight`
runs in the same night.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — single `manage_manure` entry, closed schema admits all actions | Pass | `MANURE_ARG_SCHEMA` + `allOf` per action; `facilityId`/`kind`/`capacityKg`/`kg`/`distanceKm`/`feedstockKg`/`windrowId`/`fieldId` |
| Reachable — register/status in `M/A/E`, no prerequisite | Pass | unconditional in `field_work` |
| Executed — dispatcher → handler → engine → Night | Pass | `pay`, `withStorage`, `withMassDelta`; `advanceManureStorageNight` called by the composer |
| Effective — mass ledger, overflow, cure, alerts | Pass with defect | mass conservation invariant exists; **overflow mark survives dispose** (F-05) |
| Observable — fill, freeboard, days-to-full, alerts | Partial | `status` returns labels and numbers but alerts as ids only (F-06) |
| Settled — fine posts once, NAV asset | Pass | `manureOverflowMarks` guard; `manureFacilityNavValueCents` in `structures` bucket |
| Repeatable — second season hauls/batches | Pass | caps re-read per `yearIndex`; `haulsForYear` |

## Outcome

The fill/drawdown/overflow/cure Night loop is implemented and wired. One reachable state
corruption path: an overflowed-then-disposed facility leaves a stale mark that fails
`assertManureStorageState` (F-05). Storage design capacity is also conflated with animal
units (F-07).

Evidence classes: `source-verified`; runtime behaviour not re-probed.

