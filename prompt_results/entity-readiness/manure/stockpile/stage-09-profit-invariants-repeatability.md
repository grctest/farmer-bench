# Stage 9 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `stockpile` through facility cost, hauling, compliance fees and fines against nutrients returned to fields, repeat a second season to prove mass balance and due dates persist, and report technical support and economics separately.

## Scenario record

| Field | Value |
|---|---|
| Seed | `stockpile-audit-2026-12-29` (declared; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | standard; no open `manureStorage`; agent registers one 25,000 kg `stockpile` |
| Horizon | 365 crop days (year 0) and a second 365-day season (year 1) |

## Source-derived arithmetic (no runtime claim)

| Line | Amount |
|---|---|
| Stockpile registration | 25,000 kg × 0.4 ¢/kg = **10,000 ¢** (lagoon 20,000, pit 30,000) |
| Capacity in AU | `MANURE_STORAGE_AU_PER_KG_CAPACITY = 1/25` (`manure-management.ts:35`) → 25,000 kg = **1,000 AU** → `mmpRequired` (≥ 501) and `constructionPermitReviewRequired` (≥ 1,000) |
| MMP fees (if filed) | initial 25,000 ¢ + construction permit 25,000 ¢ = **50,000 ¢**; annual fee `min(50,000, max(1,500, 1,000×15))` = **15,000 ¢** |
| Overflow fine | **8,000 ¢** per overflow episode; mark clears below 90 % fill |
| Export | 25,000 kg × 2 ¢/kg = 50,000 ¢; 2 loads (22,680 kg/load), 10 km at 185 ¢/km/load = 3,700 ¢ freight; net **46,300 ¢** before registration |
| Compost | 25,000 kg → 13,750 kg finished (`0.55`), 11,250 kg lost; 3 turns × 1.5 h + 2 h cure = 6.5 owner hours; apply costs 4,200 ¢/acre on the target field |
| Soil return | `beef_solid_feedlot` = 15 lb N / 10 lb P₂O₅ / 12 lb K₂O per short ton, 35 % first-year N; a 13,750 kg finished windrow ≈ 15.2 short tons → ~227 lb total N × 0.35 ≈ 79 lb available N before volatilization/efficacy |

The stockpile is the cheapest storage kind and has the smallest overflow fine; the economics are dominated by the MMP fees (fee > sale revenue on a single full store) and by the fixed 4,200 ¢/acre compost tariff. Source arithmetic neither proves nor disproves profitability for a given run.

## Invariants and durability

| Check | Evidence | Class |
|---|---|---|
| Mass conservation | `assertManureStorageMassConservation` (`manure-invariants.ts:322`) — level = filled − applied − hauled − windrowFeed − clampLoss within 1 kg; windrow feedstock ≤ ledger | source-verified |
| Facility bounds | `assertManureStorageState` (`invariants-extra.ts:1500`) — 12 facilities, 12 windrows, 24 hauls/year, level ≤ capacity, condition 0–100, unique ids | source-verified |
| Haul cap per crop year | `haulsForYear` filters by `yearIndex`; `haulManure` refuses on 24; invariant allows 24 × (yearIndex + 1) total | source-verified |
| Year boundary | `advanceManureStorageNight` uses absolute day ordinals for compost age, so cure crosses year end; level, windrows, ledger persist; `appliedTodayKg` filters on `yearIndex`/`day` | source-verified |
| Recovery loop | `manage_manure` dispose/overflow mark interaction (STK-01) and MMP year-0 cadence (STK-04) are the two repeatability hazards found | source-verified |
| NAV settlement | `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:54`) prices cost × condition; condition decays 0.5 / 30 days via `structuresWearNight` with no repair tool | source-verified |

## Economic result

**Not runtime-probed.** No fixed-seed dispatcher run was executed, so no season profit/loss, no mass-balance run and no second-season persistence result is claimed. The source arithmetic above is supplied only to size the absolute costs and show that fees can exceed a single store's export value.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | tools and observation exist |
| Reachable | Partial | draw loop reachable; MMP filing, spreader, stored-mass-after-sale gaps |
| Executed | Pass | Night loop and ledger postings are live in source |
| Effective | Partial | mass conserved; fees/fines real; compost tariff and double N credit distort |
| Observable / recoverable | Partial | alerts and notices; dispose recovery blocked |
| Settled / durable | Pass | mass invariant and ledger once; year boundary persists |
| Repeatable / economical | Not runtime-verified | source arithmetic only; no probe |

## Verdict

**Not runtime-verified** — the source supports a partially functional loop, but no 365-day fixed-seed run was performed; technical support and economics are reported separately and neither is claimed as runtime success.
