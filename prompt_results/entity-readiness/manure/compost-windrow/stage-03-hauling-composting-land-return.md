# Stage 3 — Hauling, composting and land return

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** The full mass path exists and is wired: `haulManure` → `buildCompostPile` → `turnCompost` (3 turns, 7-day minimum gap) → Night cure (60-day age) → `applyFinishedCompost` → `soil-amendments.ts#applySoilAmendment`. Mass moves facility → field and a single ledger debit is posted. Onerous defects remain: the sheep/dog feedstock trap (CW-01), the same-day second-windrow free amendment (CW-03), the mass-independent amendment price (CW-06), the deferred/double-counted turn labour (CW-07), and the absence of a spread work order (CW-09).

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `haulManure` moves mass and serves as export | Pass | checks `kg <= levelKg`, whole kg, 24-haul/year cap; `freightCostCents(distanceKm, loads)`, optional sale revenue; pool + storage debit together; `saleSettled` lot minted without a second cash credit (`manure-storage.ts:741-853`, `sell_bulk_lot` at `registry/manure.ts:493-573`) — source-verified |
| `buildCompostPile` reserves feedstock and splits mass | Pass | `feedstockKg` safe integer ≥1, ≤ facility `levelKg`; `MAX_COMPOST_WINDROWS` 12; `finishedKg = floor(feedstockKg × 0.55)`, `lostKg = feedstockKg − finishedKg`; `feedstockSpeciesId = dominantManureSpecies(state)` (`manure-storage.ts:856-928`, `:511-523`) — source-verified |
| `turnCompost` enforces turns and minimum interval | Pass | 7-day minimum from `lastTurnDay/yearIndex` (`PREREQUISITE`), `turnCount += 1`, `labourHours += 1.5`; refuses only `cured` (`manure-storage.ts:930-977`) — source-verified |
| `COMPOST_TURNS_REQUIRED = 3` governs cure | Pass | `cured = turnCount >= 3 && age >= 60` (`manure-storage.ts:100-101`, `:644-646`) — source-verified |
| `COMPOST_CURE_DAYS = 60` governs cure | Pass | age measured from `builtYearIndex/builtDay` (`manure-storage.ts:638-646`) — source-verified |
| `COMPOST_FINISHED_SHARE = 0.55` | Pass | split applied at build; `finishedKg` used as the nutrient mass at apply (`manure-storage.ts:102`, `:1094`) — source-verified |
| `applyFinishedCompost` delegates to `applySoilAmendment` | Pass | `const applied = applySoilAmendment(state, fieldId, 'compost', clock)` (`manure-storage.ts:1000`); cost returned in `data.costCents` (`:1128`) — source-verified |
| Land return changes soil state | Pass | scaled `calculateManureNutrients` → `applyNutrients(candidate.soil, scaledSoil)` (`manure-storage.ts:1091-1123`) — source-verified |
| Mass is debited exactly once | Pass | windrow removed on apply (`windrows.filter(id !== windrowId)`), `massLedger.windrowFeedKg` already accounted at build; invariant allows `Σ windrow.feedstockKg <= ledger.windrowFeedKg + 1` (`manure-invariants.ts:363-371`) — source-verified |
| Cured mass always applicable | Fail | `manureProfileIdForSpecies('sheep' | 'guardian_dog') === null` → `UNSUPPORTED` returned before the windrow is removed — **CW-01** (source-verified) |
| Same-day repeat does not double-charge | Pass | `applySoilAmendment` idempotent same-stamp acknowledgement `{costCents: 0}` (`soil-amendments.ts:236-246`) — but see next row |
| Same-day repeat does not skip the charge while keeping the nutrients | Fail | after the zero-cost acknowledgement `applyFinishedCompost` still computes and applies raw N/P/K — **CW-03** (source-verified) |
| Compost cost is volume-aware | Fail | `applySoilAmendment` charges `field.acres × 4,200 c` regardless of kg — **CW-06** (source-verified) |
| Seed/feedstock species carried to nutrient math | Pass | `calculateManureNutrients({ speciesId: windrow.feedstockSpeciesId, manureKg: max(1, windrow.finishedKg) })` (`manure-storage.ts:1091-1097`) — source-verified |
| Turn labour charged exactly once | Fail | owner hours at the tool + cumulative cash at cure — **CW-07** (source-verified) |
| Spread work order / spreader capacity | Fail | `applyFinishedCompost` is a synchronous mutation with no work order or machine gate — **CW-09** (source-verified) |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` `haul`/`sell` (`facilityId, kg, distanceKm`), `pile` (`facilityId, feedstockKg`), `turn` (`windrowId`), `apply` (`windrowId, fieldId`) — `registry/manure-storage.ts:130-190`.
- **Registration and availability predicate:** `manage_manure`, phase `M/A/E`, no state predicate; `pile`/`turn` additionally pass `manureOwnerHourGate` against `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12`.
- **Handler:** `manureStorageToolEntries` (`registry/manure-storage.ts:294-380`); `pile`/`turn` call `chargeManureOwnerHours`.
- **Engine mutation:** `haulManure` (`:741`), `buildCompostPile` (`:856`), `turnCompost` (`:930`), `applyFinishedCompost` (`:979`); `drawManureFromStorage` (`:470`) and `removeManureFromPool` (`:402`) are the only mass-debit helpers.
- **Scheduler / Night caller:** cure transition in `advanceManureStorageNight` (`:556`) via `finance-system.ts:184`. No scheduler work order exists for spread or turn.
- **Persisted state and invariants:** `windrows[]` (id, facilityId, builtYearIndex/Day, feedstockKg, turnCount, temperatureC, cured, lastTurnDay/YearIndex, feedstockSpeciesId, finishedKg, lostKg, labourHours, curedOnYearIndex/Day), `hauls[]`, `massLedger`; `assertManureStorageState` requires each windrow's `facilityId` to be live (`invariants-extra.ts:1565-1578`) and `finishedKg + lostKg == feedstockKg` (±1).
- **Observation / alert:** `manureReadiness.windrows` publishes stage (`turning`/`curing`/`ready`), `ageDays`, `cureTargetDays`, `finishedKg`, `turnCount` (`engine/observe.ts:5392-5414`); `manureAlerts` emits `manure:turn_due:<id>` and `manure:cured:<id>`.
- **Ledger / NAV settlement:** haul posts `storage` debit (freight) plus optional `other_income` credit (sale) and `cash` leg (`pay`, `manure-storage.ts:270-312`); cure posts `labor` debit; apply posts the soil-amendment `fertilizer` debit (and `cash` or `inventory` leg); windrows are not separately carried in NAV.
- **Exact source symbols:** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `COMPOST_TURN_LABOUR_HOURS`, `COMPOST_CURE_LABOUR_HOURS`, `MAX_MANURE_HAULS`, `MAX_COMPOST_WINDROWS`, `dominantManureSpecies`, `manureProfileIdForSpecies`, `applySoilAmendment`.
- **Evidence class:** source-verified; committed coverage in `tests/unit/engine/manure-storage.test.ts` "compost cures after three turns and can be applied" and `tests/unit/final-pest-manure-waste.test.ts` "a windrow carries feedstock identity and books turn then cure hours" (not executed here).

## Findings referenced

- **CW-01 [High]** — sheep/guardian-dog windrows un-applicable and un-retirable.
- **CW-03 [Medium]** — second same-day windrow skips the amendment charge.
- **CW-06 [Medium]** — mass-independent 4,200 c/acre amendment charge.
- **CW-07 [Medium]** — turn labour deferred and double-counted.
- **CW-09 [Medium]** — no spread work order or spreader capacity gate.

## What would change the verdict

Fixing CW-01/03/06/07/09 and adding a species-coverage test would make Stage 3 **Fully functional (source)**.
