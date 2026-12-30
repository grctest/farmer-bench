# Stage 9 — Profit, invariants and repeatability

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Not runtime-verified.** Source inspection confirms the invariants exist and the ledger is single-posted on the intended paths, but there is no fixed-seed dispatcher probe in this pass. The economics cannot be reconciled end to end from source alone: WD-01 makes the spill liability recurring and uncapped, and spreading labour/machinery cost is explicitly `not_modeled`.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Cash/ledger agreement | Pass | `chargeWasteDuty` and every Night poster recompute `finance.cashCents` via `accountBalanceCents` (`engine/waste-system.ts:203-215`) — source-verified |
| Single posting on intended duty path | Pass | `chargeWasteDuty` takes an `onceKey` (`wasteChargeOnceKey`); `contain_spill` sets `containedAt` before charging; `collect_waste` same-day repeat returns `alreadyCollected` — source-verified |
| Duplicate spill-liability posting | **Fail** | interaction of `advanceWasteNightTick` (`waste-system.ts:546-575`) and `advanceWasteInspectionNight` (`automation.ts:517-545`) — **WD-01** (source-verified) |
| Waste/spill invariants registered | Pass | `assertWasteState` at `state/invariants.ts:186`; `assertManureStorageState` at `:205`; `assertManureStorageMassConservation` at `:208` — source-verified |
| Invariants run after handler mutation | Pass | dispatcher `assertStateInvariants(nextState)` (`runner/dispatcher.ts:1660`); `runTick` (`engine/tick.ts`) validates after system passes — source-verified |
| Mass conservation | Pass | `level = filled − applied − hauled − windrowFeed − clampLoss` within 1 kg (`state/manure-invariants.ts:322-352`) — source-verified |
| Due dates persist across a tick | Pass | `lastCollectionDay` / `lastCollectionYearIndex` persist in `extendedSystems.waste`; Night derives the absolute ordinal (`waste-system.ts:500-512`) — source-verified |
| Due dates persist across a year boundary | Pass | `wasteDayOrdinal` and `collectionMissed` cross the 365-day boundary; `get_waste_status` computes `pickupDueYearIndex` (`operations.ts:110-113`) — source-verified |
| Repeat second season | Partial | `haulsForYear` scopes the 24-haul cap by `yearIndex`; `collectionMissed` uses absolute ordinals; but the spill-liability counter `funds['waste_liability_posted:{id}']` is not year-scoped by design and a still-uncontained spill keeps accruing — source-verified |
| NAV includes facilities and liabilities | Pass | `manureFacilityNavValueCents` (`scoring.ts:882`); cash/accounts payable from ledger carry the duty and fine liabilities — source-verified |
| Wrap-up scoring includes the entity | Partial | `environmentalQualityBreakdown` covers environmental quality; the duty cost itself only reaches NAV through cash/AP; no specialised `wasteDuty` score line — source-verified |
| Fixed-seed 365-day run reaches terminal state | **Not verified** | no dispatcher probe run in this pass — not verified |

## Source-derived economics (seed `waste-duty-audit-2026`, ruleset `standard`, year 0)

Published duty costs (`DUTY_COST_CENTS`, `engine/waste-system.ts:107-120`):

| Duty | Cents |
|---|---:|
| `container_return` | 4,000 |
| `chemical_disposal` | 12,000 |
| `spill_cleanup` | 45,000 |
| `used_oil` | 2,500 |
| `tyres_batteries` | 3,000 |
| `plastic_twine` | 1,500 |
| `dead_stock` | 22,000 |
| `manure_storage` | 8,000 |
| `dust_control` | 6,000 |
| `well_decommission` | 350,000 |
| `noxious_weeds` | 9,000 |

- **Weekly collections:** 365 / 7 ≈ 52 due events. With the `collect_waste` default duty `container_return`, 52 × 4,000 = **208,000 c/yr**; with `manure_storage`, 52 × 8,000 = **416,000 c/yr**.
- **Spill penalty:** `spillSize × 500 c` (`WASTE_SPILL_BASE_PENALTY_CENTS`), capped at 50,000 c per tick per spill in `wasteNightLiabilityAccrualCents`; WD-01 adds an uncapped `spillSize × 500` every Night from `advanceWasteInspectionNight`.
- **Storage facility cost:** `capacityKg × {pit 1.2, lagoon 0.8, stockpile 0.4} c`; e.g. 50,000 kg pit = **60,000 c**.
- **Haul freight:** `distanceKm × ceil(kg / 22,680 kg) × 185 c`; e.g. 20 km, one load = **3,700 c**. Sale revenue is `kg × 1.2 c` provisional (or catalog price).
- **Compost:** `finishedKg = floor(feedstockKg × 0.55)`; applying to field `F` costs `F.acres × 4,200 c` (catalog `compost`), independent of mass.
- **Pollution rider:** premium = `capCents × 0.10`; the cap is re-subtracted per spill (WD-03).

## Technical support vs economic result

- **Technical support:** the waste-duty catalogue, collection/spill tools, Night writers, invariants, notices and enabling tools are source-wired. Two blockers are state-level: WD-01 (double/uncapped liability) and WD-02 (dead notice-to-comply producer); the entity is also not a registered facility (WD-04).
- **Economic viability:** not established. Duty and freight costs are deterministic from the published tables; the repeated spill liability and the unmodelled spreading/labour cost make a 365-day waste cost figure unreliable from source alone. One seed would not establish entity profitability in any case.

## Complete trace

- **Public tool / action and exact schema:** the stage 1 / stage 5 tool set; read-only settling surfaces (`get_waste_status`, `get_spill_status`, `get_observation`).
- **Registration and availability predicate:** as stage 1.
- **Handler:** as stage 1/5; Night writers as stage 4/6.
- **Engine mutation:** ledger postings (`utilities`/`fines`/`cash`/`accounts_payable`), `programsState.applications/funds`, `notices`, `extendedSystems.waste`, `extendedSystems.manureStorage`.
- **Scheduler / Night caller:** `finance-system.ts:184` (`advanceManureStorageNight`), `finance-system.ts:190` → `lending-night.ts:237` (`advanceWasteNightTick`), `scheduler/index.ts:2326` → `automation.ts:576` (`advanceWasteInspectionNight`).
- **Persisted state and invariants:** `assertWasteState`, `assertManureStorageState`, `assertManureStorageMassConservation`, `assertManureApplicationRecords` via the invariant hub (`state/invariants.ts:186-208`).
- **Observation / alert:** `buildObservation.notices`, `manureReadiness`, `manureAlerts`, `get_waste_status.nightSweep`.
- **Ledger / NAV settlement:** `computeNav` includes cash/AP and `manureFacilityNavValueCents`; `environmentalQualityBreakdown` adjusts book NAV; the waste duty itself has no bespoke NAV line.
- **Exact source symbols:** `chargeWasteDuty`, `advanceWasteNightTick`, `advanceManureStorageNight`, `manureFacilityNavValueCents`, `assertWasteState`, `assertManureStorageMassConservation`, `wasteNightLiabilityAccrualCents`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: not runtime-verified
