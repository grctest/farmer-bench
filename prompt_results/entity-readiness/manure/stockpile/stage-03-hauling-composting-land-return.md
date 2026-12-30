# Stage 3 — Hauling, composting and land return

## Scope

Verify `haulManure`, `buildCompostPile`, `turnCompost` (`COMPOST_TURNS_REQUIRED = 3`), `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` and `applyFinishedCompost` (delegating to `soil-amendments.ts#applySoilAmendment`) move mass from facility to field and debit inventory/cash once.

## Trace — haul / export

| Item | Evidence (current source) | Class |
|---|---|---|
| Tool | `manage_manure action=haul` / `action=sell` (`manure-storage.ts:262-301`) | source-verified |
| Engine | `haulManure` (`manure-storage.ts:741`) validates facility, safe-integer `kg ≥ 1`, `kg ≤ facility.levelKg`, finite `distanceKm ≥ 0`, non-negative price, and the per-year cap `haulsForYear(state, clock.yearIndex).length < MAX_MANURE_HAULS` (24) | source-verified |
| Cost / revenue | `loads = ceil(kg / MANURE_KG_PER_LOAD)` (22,680 kg); `freightCostCents(distanceKm, loads)` at 185 ¢/km/load; `revenueCents = round(kg × priceCentsPerKg)` where the tool takes the catalog `manure` price (2 ¢/kg) and falls back to `MANURE_PROVISIONAL_CENTS_PER_KG` (1.2) | source-verified |
| Mass move | `removeManureFromPool` (min(kg, herd pool)) + `drawManureFromStorage(..., 'hauled', facilityId)`; `massLedger.hauledKg += drawn` | source-verified |
| Cash | `pay(... 'storage', revenueCents)`: storage debit freight, `other_income` credit revenue, net cash | source-verified |
| Sale lot | on `sell`, mints an inventory lot with `saleSettled: true`, `valueCents: 0`; `sell_bulk_lot` (`registry/manure.ts:97-160`) retires it with **no** second credit and returns `ALREADY_SETTLED` on a repeat | source-verified |
| Limits | 24 hauls per crop year; invariant `hauls.length ≤ 24 × (yearIndex + 1)` and per-year count ≤ 24 (`invariants-extra.ts:1524-1525`) | source-verified |

## Trace — compost

| Item | Evidence (current source) | Class |
|---|---|---|
| Build | `manage_manure action=pile` → `buildCompostPile` (`manure-storage.ts:856`): integer `feedstockKg ≥ 1 ≤ facility.levelKg`, max 12 windrows, draws stored mass (`windrowFeed`), records `finishedKg = floor(feedstockKg × 0.55)`, `lostKg = feedstock − finished`, `feedstockSpeciesId = dominantManureSpecies`, charges 1.5 owner hours (gate: `OWNER_OPERATOR_BANDS.maxHoursPerDay`) | source-verified |
| Turn | `manage_manure action=turn` → `turnCompost` (`:930`): rejects `cured` windrows with `ALREADY_CONTAINED`, requires ≥ 7 days since last turn (`PREREQUISITE`), increments `turnCount`, adds 1.5 labour hours (no cash posting here; paid at cure) | source-verified |
| Cure | Night pass in `advanceManureStorageNight`: `turnCount ≥ 3` and age ≥ 60 days sets `cured`, charges `labourHours × COMPOST_LABOUR_CENTS_PER_HOUR` once to `labor` | source-verified |
| Apply | `manage_manure action=apply` → `applyFinishedCompost` (`:979`): requires `cured` (`NOT_READY`), field (`UNKNOWN_FIELD`), a supported species profile (`UNSUPPORTED`), calls `applySoilAmendment(state, fieldId, 'compost', clock)` (checks amendment window, charges the 4,200 ¢/acre catalog tariff once, writes an amendment record, applies uptake 1.04 / water 0.08 / 18 kg ha⁻¹ slow N), then the shared `manureSetbackCheck` and `manureWinterSpreadAssessment`, then `calculateManureNutrients` + `applyNutrients`, then removes the windrow | source-verified |
| Cash / inventory | amendment cash (or consumed amendment inventory) is charged by `applySoilAmendment`; the windrow is consumed; no second credit | source-verified |

## Gaps found in this stage

- **STK-07 (Medium):** `applySoilAmendment` returns `{ ok: true, state unchanged, costCents: 0 }` for a same-day same-amendment record (`soil-amendments.ts:252-260`); `applyFinishedCompost` ignores that and still adds the second windrow's N/P/K and consumes it. The second windrow pays no amendment charge and gets no amendment record.
- **STK-11 (Medium):** home-made compost both receives the immediate manure-profile N/P/K (via `calculateManureNutrients`/`applyNutrients`) and the `AMENDMENT_PROFILES.compost` 18 kg ha⁻¹ slow-release credit and uptake/water uplift, and is billed 4,200 ¢/acre as if it were purchased compost.
- **STK-08 (Medium):** `apply_manure` requires a live herd and `manureKg ≤ herd.manureKg`; after the herd is sold the stockpile level can still hold mass but cannot be spread through `apply_manure` — only hauled or composted.
- **STK-17 (Low):** `manage_manure action=apply` returns only `{ id }` (`registry/manure-storage.ts:399-404`), dropping the `nutrients`, `finishedKg`, `lostKg`, `efficacyFactor` and `costCents` the engine computed.
- **STK-01 (High, cross-stage):** `dispose` is rejected by invariants while a windrow references the facility (see [stage-02](stage-02-daily-generation-storage.md) and [findings](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | haul/sell/pile/turn/apply actions and required args in the closed schema |
| Reachable | Pass | no prerequisite; cash check; owner-hour gate on pile/turn |
| Executed | Pass | handler → engine → persisted facility, windrow, haul and mass ledger |
| Effective | Pass | mass moves facility → lot/field; soil nutrients change; freight/revenue settle |
| Observable / recoverable | Partial | cure/turn/due alerts; apply result data dropped (STK-17); same-day second-windrow gap (STK-07) |
| Settled / durable | Pass | one cash posting per action; sale lot `saleSettled` blocks double credit; mass invariant holds |
| Repeatable / economical | Partial | 24 haul/yr, 12 windrows; 4,200 ¢/acre compost tariff (STK-11) |

## Verdict

**Partially functional** (source-only) — haul, compost build/turn/cure and land return are wired and mass-conserving; the same-day duplicate-charge bypass (STK-07), double N credit (STK-11) and dropped apply result (STK-17) are open.
