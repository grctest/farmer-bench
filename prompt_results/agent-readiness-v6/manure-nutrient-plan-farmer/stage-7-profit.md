# Stage 7 — Profit

Goal: reconcile the compliance and fertility costs against terminal NAV, and separate
technical support from economic viability.

## Cost / revenue map (source-verified)

| Item | Amount | Route |
|---|---|---|
| MMP initial filing | 25,000 c (+ 25,000 c construction permit at ≥ 1,000 AU) | `fileManureManagementPlan` → debit `professional_fees` / credit `cash` |
| MMP annual fee | `clamp(au × 15, 1,500, 50,000)` c | `fileManureManagementPlan` annual update |
| MMP late penalty | `min(45,000, round(fee × 0.1))` c per overdue year | `sweepMmpDeadlines` → debit `fines` |
| Construction-review overdue | 25,000 c one-time | `sweepMmpDeadlines` → debit `fines` |
| Storage registration | `round(capacityKg × {pit 1.2, lagoon 0.8, stockpile 0.4})` c | `registerManureFacility` → debit `storage` (capitalized) |
| Storage overflow | 8,000 / 12,000 / 18,000 c per episode | `advanceManureStorageNight` → debit `fines` |
| Haul freight | `distanceKm × ceil(kg / MANURE_KG_PER_LOAD) × 185` c | `haulManure` → debit `storage` |
| Haul revenue | `kg × priceCentsPerKg` (catalog or 1.2 c/kg provisional) | `haulManure` → credit `other_income` |
| Compost amendment | 4,200 c per acre (catalog compost price) | `applySoilAmendment` → debit `fertilizer` |
| Compost cure labour | 2 h × loaded wage (≈ 1910 × benefits loading) | `advanceManureStorageNight` → debit `labor` |
| Compost turn labour | 1.5 owner hours × 3 (wellbeing-bound, not cash) | `manage_manure action=turn` |
| Manure handling | per head × `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night | `livestock-tick.ts` → debit `labor` |
| Runoff / winter violations | inspection lottery fine + reputation | `inspectionLotteryNight` |

## NAV treatment (source-verified)

- `manureFacilityNavValueCents(state)` (`scoring-nav-helpers.ts`) prices registered
  facilities at `registrationCost × conditionPct/100` inside the `structures` bucket of
  `computeNav` (`NavBreakdown.manureFacilityNavCents`). Registering a facility is therefore
  NAV-neutral at full condition (cash → structure) and decays with `structuresWearNight`
  (`MANURE_FACILITY_MONTHLY_WEAR_PCT` every 30 days). There is no repair tool in the tree
  (F-10).
- `complianceLiabilityNavValueCents(state)` carries the paid MMP filing fee as a liability
  while `recordsRetainedThroughYearIndex ≥ clock.yearIndex` and drops it after retention.
- Nutrient value reaches NAV through normal crop yield/quality settlement and soil pools;
  no second nutrient ledger exists.

## Repeatability and year boundary (source-verified)

- Within one season (year 0): build windrow → turn ×3 (≥ 7-day gaps) → cure at ≥ 60 days →
  `apply`; a second cycle works within the same season as long as the windrow fits the
  60-day cure window and the field stage is in-window.
- Year boundary: `haulsForYear` is stamped `yearIndex` so the 24-haul cap resets, and
  `mmpCadenceWindow` scores the first annual deadline only when `clock.yearIndex = 1`.
- `MAX_MANURE_FACILITIES = 12`, `MAX_COMPOST_WINDROWS = 12`, `MAX_MANURE_HAULS = 24`.
- `manureStorageAnimalUnits` falls out of the same `managed` storage that drives
  `effectiveAnimalUnits`, so adding capacity can push the farm into the fee and
  construction-review obligations (F-07 shows the conversion is dimensionally wrong).

## Economic viability — **not re-probed**

No seed-1 dispatcher run was executed in this pass, so the audit makes no claim about
whether this persona is profitable. The source-verified observations that matter:

- Every opening-field application on `F-001` breaches the 90 m house setback (state
  distance is 25 m), so base efficacy is 0.5 and a `manure_runoff` violation is recorded
  before any winter/setback logic (F-03).
- The snow-covered winter ban never fires (F-02), so a compliant operator is not
  penalised during Dec 21 – Jan 31 when it should be, while the provisional fallback is
  bypassed for liquid CFOs above 500 AU.
- Compost is charged at the retail amendment price of 4,200 c/acre (F-08), materially
  changing the payback of an on-farm compost loop.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — costs are reachable from tools | Pass | fee/haul/compost paths trace to ledger postings |
| Reachable — persistence across year | Pass | plan/facility/haul state retained; year-stamped caps |
| Executed — cash reconciles to ledger | Pass | every path re-reads `accountBalanceCents(ledger,'cash')` |
| Effective — NAV includes assets/liabilities | Pass | `manureFacilityNavCents`, `complianceLiabilityNavCents` |
| Observable — transparent economics | Partial | `manage_manure apply` omits cost/nutrients (F-06); `status` omits alert text |
| Settled — CSV once | Pass | once-only markers; `sell_bulk_lot` retires without a second credit |
| Economical — fixed-seed 365-day run | **Not verified** | no probe; seed 1 profitability not assumed |

## Outcome

The accounting loop is coherent and reconciled. Economic viability is **not established**;
the fixed-seed probe remains the open check. The F-02/F-03/F-08 defects would need to be
in place before any profitability claim for this persona is meaningful.

Evidence classes: `source-verified` for all arithmetic; **no `runtime-probed` claims**.

