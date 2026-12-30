# Stage 9 — Profit, invariants and repeatability

**Outcome: Not runtime-verified (source-only).** The technical loop is wired and invariant-bound; the economic result cannot be established from source alone and no fixed-seed run was executed.

## Fixed-seed year reconciliation (source-derived arithmetic, not a runtime probe)

Declared scenario: seed `lagoon-audit-2026`, `standard` ruleset, 100 beef cow-calf head (100 AU, 2,500 kg/day at the beef baseline), one 25,000 kg lagoon registered on day 1, 365 crop days.

| Line item | Calculation | Cents | Evidence |
|---|---|---|---|
| Lagoon registration | `25,000 kg × 0.8¢/kg` | −20,000 | `manureFacilityRegistrationCostCents` |
| Lagoon design AU | `25,000 × (1/25)` | 1,000 AU | `MANURE_STORAGE_AU_PER_KG_CAPACITY` |
| MMP required | `1,000 > 500` | yes | `mmpApplicable` |
| Initial MMP + construction permit fee | `25,000 + 25,000` | −50,000 | `fileManureManagementPlan` |
| Construction review | not required if filed within 90 days (it is required, but undated; fee already paid) | 0 | `sweepMmpDeadlines` |
| Annual MMP fee | 1,000 AU × 15¢ = 15,000¢ — **not reachable in year 0** | 0 (nominal −15,000) | LAG-03 |
| Daily generation | `100 head × 25 kg` | 2,500 kg/day | `dailyManureKg` |
| Lagoon fill time | `25,000 / 2,500` | 10 days to full | `daysToFull` |
| Overflow fine per episode | `MANURE_STORAGE_KINDS.lagoon.overflowFineCents` | −18,000 per marked episode | `advanceManureStorageNight` |
| Haul (full lagoon, 20 km, 2 loads) | freight `20 × 2 × 185 = 7,400`; sale `25,000 × 2¢ = 50,000` | +42,600 net | `haulManure`, `freightCostCents` |
| Haul (full lagoon, 20 km, 1 load? `ceil(25,000/22,680)=2`) | as above | — | `MANURE_KG_PER_LOAD = 22,680` |
| Haul (small, 1,000 kg, 20 km, 1 load) | freight 3,700; sale 2,000 | −1,700 | fixed per-load freight |

Source-derived conclusion: the lagoon is a **capital and compliance cost** ($200 registration + $500 first-year compliance) that only pays back if the manure is exported at a profitable distance or the returned N/P/K is credited to a crop. One seed cannot establish entity profitability; the annual fee line is also unreachable in horizon (LAG-03), so a year-0 economics answer omits it.

## Invariants (all enforced by `assertStateInvariants` after every mutating tool and every tick)

| Invariant | Check | Symbol | Evidence |
|---|---|---|---|
| Mass conservation | `actual level = filled − applied − hauled − windrowFeed − clampLoss` (tolerance 1 kg) | `assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts:311`) | `source-verified` |
| Caps | facilities ≤ 12, windrows ≤ 12, hauls ≤ 24/year, unique ids | `assertManureStorageState` (`src/farmbench/engine/state/invariants-extra.ts:1500`) | `source-verified` |
| Facility bounds | `capacityKg ≥ 1`, `0 ≤ levelKg ≤ capacityKg`, `0 ≤ conditionPct ≤ 100` | same | `source-verified` |
| Windrow shape | feedstock ≥ 1, `finished + lost == feedstock` (±1), `facilityId` must be a live facility | same | `source-verified` |
| Overflow marks | unique, each must name a live facility | same (`:1543`) | `source-verified` |
| Mass ledger fill cap | `windrowFeedKg` from windrows ≤ ledger `windrowFeedKg` (+1) | `assertManureStorageMassConservation` | `source-verified` |
| Application records | ids unique, nutrient identities (`applied = yearOneAvailable − volatilized`), dates consistent with `clockAtTick`, method enum, `evidenceStatus: 'provisional'` | `assertManureApplicationRecords` | `source-verified` |
| MMP plan | single initial filing, filing dates consistent, covered years valid, `recordsRetainedThroughYearIndex == filedAt.yearIndex + 5` | `assertManureManagementPlanState` | `source-verified` |
| Last-herd snapshot | finite, non-negative | `assertManureStorageState` | `source-verified` |

**Invariant interaction:** the windrow/overflow-mark live-facility checks are incompatible with the current `dispose` handler (LAG-01). Because the dispatcher runs the invariants after every mutation, the effect is a rejected `dispose`, not corrupted state.

## Repeatability

- **Second cycle / second season:** storage, mass ledger, `manureStorageLastHerdKg`, windrows, overflow marks and `conditionPct` persist across the year boundary; haul allowance resets because it reads `haulsForYear(clock.yearIndex)`; MMP due-year loop advances when `clock.yearIndex` grows. `source-verified` (no year-boundary reset exists).
- **Second cycle of hauling/composting:** caps (24/year, 12 windrows, 12 facilities) and per-year haul ids allow a new year; windrow ids use the cumulative ledger + active suffix to avoid reuse. `source-verified`.
- **Recovery after reset:** a full lagoon can be relieved with `haul`/`sell`/`pile`; an overflow mark clears at ≤ 90 % on the next Night; a cured windrow can be applied (charges once per field/day, LAG-06 on duplicate). `source-verified`.
- **Repeatable failure paths:** idempotency markers prevent double fines (`manureOverflowMarks`) and double compliance penalties (`mmp_penalized:*`, `construction_review_penalized`). `source-verified`.

## Technical support vs. economics

- **Technical support: partially supported.** The core mass loop, gates, alerts, compliance code and NAV settlement exist and are invariant-bound; the High findings (LAG-01, LAG-02) and Medium findings (LAG-03/04/05/06/07) limit a complete, agent-runnable 365-day loop.
- **Economic result: not established.** Source arithmetic only; no fixed-seed dispatcher run was executed. Neither a reference profitability figure nor a single unprobed seed can establish entity profitability.
