# Stage 9 — Profit, invariants and repeatability

**Verdict: Not runtime-verified (source-only).**

Invariants and NAV wiring are source-verified. Profitability and cross-season persistence cannot be established without a fixed-seed dispatcher probe; the prompt does not authorize one. This stage reports the source-derived ledger arithmetic and the repeatability constraints.

## Invariants and settlement wiring

| Invariant / settlement | Source | What it enforces | Evidence |
|---|---|---|---|
| `assertManureStorageState` | `src/farmbench/engine/state/invariants-extra.ts:1500` | caps (12 facilities / 12 windrows / 24 hauls per year), unique ids, live overflow marks, live windrow facilities, windrow mass reconciliation, haul bounds | `source-verified` |
| `assertManureStorageMassConservation` | `src/farmbench/engine/state/manure-invariants.ts:322` | `filled - applied - hauled - windrowFeed - clampLoss == Σ levelKg` (±1 kg); windrow feed ≤ ledger | `source-verified` |
| `assertManureApplicationRecords` | `manure-invariants.ts:27` | N accounting (`applied == yearOneAvailable - volatilized`), per-acre consistency, clock consistency, unique ids | `source-verified` |
| `assertManureManagementPlanState` | `manure-invariants.ts:128` | filing dates, covered years monotonic, application references, retention stamp = `filedAt.yearIndex + 5`, latest annual year = `lastAnnualFeePaidYearIndex` | `source-verified` |
| `assertStateInvariants` call | `src/farmbench/engine/tick.ts:122` and dispatcher | every tick and every mutation | `source-verified` |
| NAV facility asset | `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:54`) | registration cost × `conditionPct/100`, folded into `structures` (`scoring.ts:882`) | `source-verified` |
| NAV compliance liability | `complianceLiabilityNavValueCents` (`scoring-nav-helpers.ts:72`) | **adds every filing's `feeCents` while `recordsRetainedThroughYearIndex >= clock.yearIndex`** into `obligations` (`scoring.ts:940`) | `source-verified` → **MMP-04** |
| NAV soil quality | `environmentalQualityBreakdown` (`scoring.ts:596`) | soil N/P/K ratios × 8,000¢/acre (capped 1.1×), so land-applied manure reprices NAV | `source-verified` |
| Ledger | `postLedgerEntry` (`ledger.ts`) via `pay` | balanced entries for facility, haul, overflow, compost cure and MMP fees/fines, each once | `source-verified` |
| Night order | `finance-system.ts:184` | `advanceManureStorageNight` runs after consultations/advice and before market rhythm and covenants | `source-verified` |
| MMP fine | `sweepMmpDeadlines` called at `lending-night.ts:173` | posted through `postLedgerEntry` to `fines` / `cash` | `source-verified` |

## Source-derived year arithmetic (standard opening; seed `mmp-audit-2026`, declared only)

Costs to stand up and run an MMP for one year at the smallest qualifying scale:

| Item | Amount |
|---|---|
| Register 3,000 kg pit (120 AU → 520 AU) | 3,600¢ |
| Initial MMP filing | 25,000¢ |
| Annual fee (520 AU, due year 1, outside year-0 horizon) | 7,800¢ |
| Late penalty if that annual update is missed (10 %, cap 45,000) | 780¢ |
| Facility condition wear (24 months? 12 × 0.5 % = 6 pts) reprice | ~6 % of 3,600¢ NAV |

Returns within one 365-day year from the 60-layer opening:

| Item | Amount |
|---|---|
| Manure mass generated | ~548 kg |
| Haul-sale revenue at catalog 2¢/kg | ~1,096¢ (before freight) |
| Freight for one 1-load haul | 1,850¢ × distance km → 10 km costs more than the revenue |
| Nutrient returned to soil | ~0.6 short tons poultry litter: gross ~36 lb N, 33 lb P₂O₅, 24 lb K₂O; applied to ≤40 acres |
| Soil-quality NAV delta | bounded by 8,000¢/acre × (cap 1.1 − 1.0) = 800¢/acre → ≤ 32,000¢ only if ratios reach the cap, unreachable from 548 kg |
| `applyFinishedCompost` charge | 40 acres × 4,200¢ = 168,000¢ (cancels the nutrient gain many times over) |
| `apply_manure` charge | 0¢ (free) |

**Reading:** the entity is a compliance cost centre in a small standard season. It only pays back if the operation already has enough herd mass to fill loads or lift soil nutrients substantially; even then, the 25,000¢ initial fee plus storage capex dominate a single 365-day season. One seed cannot establish profitability.

## Repeatability

- **Cross-season persistence:** `massLedger`, facility `levelKg`/`conditionPct`, `windrows`, `hauls[]`, `manureManagementPlan.filings[]`, `initialFiledAt`, `anniversaryDayOfCropYear`, `lastAnnualFeePaidYearIndex` and `programsState.applications` penalty markers all live in persisted state and survive year rollover.
- **Year-boundary caps:** `haulsForYear` filters by `yearIndex`, so the 24-haul cap resets; `assertManureStorageState` allows `MAX_MANURE_HAULS × (yearIndex + 1)` retained records.
- **Year-boundary deadline:** `mmpCadenceWindow` iterates absolute `yearIndex` values and handles the anniversary day, so the year-1 annual update and the 10 % penalty are reachable in a second season.
- **Not verified:** a second-season replay, terminal-state completion, and whether the year-1 invariant holds after the annual filing (the `latestAnnualYear === lastAnnualFeePaidYearIndex` rule) were not executed. The aggregate `filings` array is validated only structurally.
- **Known repeatability bug (MMP-11):** if a plan exists without a `filings` row, the overdue path stays silent.

## Technical vs economic result

- **Technical support:** partially supported (see findings; the deadline loop and disposal/land-return mechanics have gaps).
- **Economic viability:** not established; source arithmetic shows a net cost at the smallest qualifying scale and a strong sensitivity to herd mass and the (currently overpriced) compost-application charge.
