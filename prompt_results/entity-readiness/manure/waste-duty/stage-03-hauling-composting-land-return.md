# Stage 3 — Hauling, composting and land return

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** The full mass path exists and is reachable through `manage_manure`: `haulManure`, `buildCompostPile`, `turnCompost` and `applyFinishedCompost` move integer kilograms from storage to a haul record, a windrow or the field, and `applyFinishedCompost` delegates to `soil-amendments.ts#applySoilAmendment` and writes scaled N/P/K into field soil. But this path is a storage-facility feature, not a `waste duty`; there is no waste-duty haul/compost/return and no duty capacity or mass to transfer.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `manage_manure` exposes haul / sell / pile / turn / apply / dispose | Pass | `inputSchema` `if/then` per action + switch (`tools/registry/manure-storage.ts:125-420`) — source-verified |
| `haulManure` moves mass and debits cash once | Pass | requires integer `kg ≥ 1`, `kg ≤ facility.levelKg`; `drawManureFromStorage(...,'hauled',facilityId)`, `pay(...)` and an already-settled zero-value `manure` lot on `sell` (`engine/manure-storage.ts:741-854`) — source-verified |
| Haul cap 24/crop year | Pass | `haulsForYear(...).length >= MAX_MANURE_HAULS` (`:766`), `MAX_MANURE_HAULS = 24` (`:111`) — source-verified |
| Haul price is caller-safe | Pass | `priceCentsPerKg` comes from the catalog `manure` product when present, else `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`registry/manure-storage.ts:270-285`) — source-verified |
| `buildCompostPile` moves stored mass to a windrow | Pass | `drawManureFromStorage(...,'windrowFeed',facilityId)`; `finishedKg = floor(feedstockKg × COMPOST_FINISHED_SHARE)`; `lostKg` remainder (`engine/manure-storage.ts:856-928`) — source-verified |
| `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` | Pass | `engine/manure-storage.ts:100-102`; cured when `turnCount ≥ 3 && age ≥ 60` (`:630-633`) — source-verified |
| `turnCompost` has a minimum 7-day interval | Pass | rejects with `PREREQUISITE` if `now − lastTurn < 7` (`:947-950`) — source-verified |
| `applyFinishedCompost` delegates to `applySoilAmendment` | Pass | `applySoilAmendment(state, fieldId, 'compost', clock)` then setback/winter gates and `applyNutrients` (`engine/manure-storage.ts:979-1152`) — source-verified |
| Amendment cost debited once | Pass | `applySoilAmendment` charges `field.acres × catalog price` and is same-day idempotent (`engine/soil-amendments.ts:254-263`); removing the windrow makes a repeat `NOT_FOUND` — source-verified |
| Field nutrient state changes | Pass | `applyNutrients` + `withOrganicMatter` on the scaled soil application (`engine/manure-storage.ts:1115-1132`) — source-verified |
| `waste duty` mass loop | Fail | no duty record carries mass or capacity — `waste duty` is a cost catalogue, not a facility — source-verified |
| `haulManure` returns `costCents` and `netProceedsCents` | Pass | `tools/registry/manure-storage.ts:293-307` — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` (`action`/`verb`; `haul`/`sell` require `facilityId`, `kg`; `pile` requires `facilityId`, `feedstockKg`; `turn` requires `windrowId`; `apply` requires `windrowId`, `fieldId`; `dispose` requires `facilityId`).
- **Registration and availability predicate:** one `manage_manure` entry, order 19.1, `phase: 'M/A/E'`, no availability gate.
- **Handler:** `manureStorageToolEntries` switch (`tools/registry/manure-storage.ts:199-418`).
- **Engine mutation:** `haulManure` (`:741`), `buildCompostPile` (`:856`), `turnCompost` (`:930`), `applyFinishedCompost` (`:979`), `applySoilAmendment` (`soil-amendments.ts:222`).
- **Scheduler / Night caller:** compost cure happens in `advanceManureStorageNight` (`:600-666`), called from `finance-system.ts:184`; haul/turn/apply are synchronous.
- **Persisted state and invariants:** `manureStorage.{hauls, windrows, facilities, massLedger}`; `assertManureStorageState` and `assertManureStorageMassConservation`; field `amendments[]` and `soil` (`state/manure-state.ts`).
- **Observation / alert:** `manureAlerts` reports `cured` and `turn_due`; `get_observation.manureReadiness` lists windrows, mass ledger and applications; `manage_manure status` lists windrows and haul counts.
- **Ledger / NAV settlement:** haul `pay` posts freight (and sale revenue if `sell`); `applySoilAmendment` posts the per-acre amendment cost; the sold lot has `valueCents: 0` + `saleSettled: true` and `sell_bulk_lot` retires it without a second credit.
- **Exact source symbols:** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `applySoilAmendment`, `MAX_MANURE_HAULS`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
