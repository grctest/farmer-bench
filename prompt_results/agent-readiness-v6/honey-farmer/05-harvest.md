# Stage 5 - Harvest

**Verdict: Partially functional** (source-verified; not runtime-probed).

The Evening `manage_bees action=harvest` path mints an integer-pound `honey_extracted` lot after capacity, contract, withdrawal, labour, grade and storage checks. `extraction`/`extraction_plan` is correctly read-only with `quantityKg`, `grade`/`honey_grade` is state-derived and read-only, `storage`/`dry_storage` is a priced action, `forage`/`forage_report` is read-only, and `standing`/`buyer_standing` is read-only. The lot it mints is nevertheless incomplete for the downstream sale (no origin lineage, HNY-08), and the storage action has a repeatable charge.

## Evidence matrix

| Gate | Finding | Source | Evidence class |
|---|---|---|---|
| Exposed | `harvest` routed to `harvestApiaryHoney` | `src/farmbench/tools/livestock/registry-livestock-bees.ts:272` | source-verified |
| Reachable | requires Evening, a live non-rented colony with honey, worker/owner availability and cash for extraction labour | `src/farmbench/tools/livestock/registry-apiary-harvest.ts:68-74,212-233` | source-verified |
| Executed | mints one lot per apiary day (`lastHoneyHarvest*` stamped on every colony), removes honey proportionally, appends a chain-audit row and posts the harvest ledger | `registry-apiary-harvest.ts:75-92,234-357,358-404` | source-verified |
| Effective | capacity gate is `min(honeyKg, booked+default extraction, booked+default storage)`; partial harvest is a success; zero capacity is `CAPACITY_EXCEEDED`; a second harvest same day is `CAPACITY_EXCEEDED` | `registry-apiary-harvest.ts:143-211`; `src/farmbench/engine/apiary-quality.ts:948-997` | source-verified |
| Effective | withdrawal-active colonies with honey block harvest with `LABEL_VIOLATION` and days remaining | `registry-apiary-harvest.ts:101-123` | source-verified |
| Effective | lot grade is the worst of hive-state grade and stored grade; value = lb × catalog price × worst multiplier | `registry-apiary-harvest.ts:252-289` | source-verified |
| Observable | returns lot id, quantity lb, grade, multiplier, labour, capacities, unharvested kg, buyer standing, hold tick and ignored args | `registry-apiary-harvest.ts:405-440` | source-verified |
| Recoverable | `INSUFFICIENT_INVENTORY`, `CAPACITY_EXCEEDED`, `LABEL_VIOLATION`, `WORKER_UNAVAILABLE` and `INSUFFICIENT_FUNDS` all return the unchanged state | `registry-apiary-harvest.ts:106-123,180-233` | source-verified |
| Durable | lot persists in `inventory`; `lastHoneyHarvest*` is invariant-checked as a paired year/day | `src/farmbench/engine/state/invariants-livestock.ts:716-724` | source-verified |

## Trace

- **Public tool/action and schema.** `manage_bees action=harvest` with optional `colonyId` (not used to scope harvest), `sell` (ignored, HNY-19), and echoed quality args (`moisturePct`, `floralPurityPct`, `smokeTaintPct`, `tempC`, `humidityPct`, `days`, `crystallized`, `crewSize`, `hourlyWageCents`).
- **Availability predicate.** `manage_bees` phase `M/A/E`; the handler adds the Evening gate.
- **Handler.** `harvestApiaryHoney`.
- **Engine mutation.** `apiary[]` (honey removed, grade/standing/audit stamped), `inventory` (new lot), `ledger`.
- **Scheduler/Night caller.** No work order; the apiary tick refills honey and advances storage each phase.
- **Persisted state and invariants.** Lot: `{id, productId:'honey_extracted', quantity (integer lb), unit:'lb', valueCents, grade, lotHoldUntilTick?}` - **no `origin`, `seedLot`, `harvestReport` or `processedFromLotId`** (`registry-apiary-harvest.ts:373-390`).
- **Observation/alert.** `get_food_safety_status` reports the honey grade; `apiaryStorageAlerts` publishes taint and hold countdowns (`src/farmbench/engine/observe-alerts.ts:2735-2770`).
- **Ledger/NAV settlement.** One posting: `inventory` debit `valueCents`; `livestock_sales` credit `valueCents`; `labor` debit and `cash` credit for extraction cost. The lot is booked at full expected sale value and the income is recognised before sale (`registry-apiary-harvest.ts:358-372`).
- **Repeatable/economical.** Once per day; capacity-limited partial harvests are repeatable on later days after `stand_upkeep` books more capacity (`fee = 2500 + 20c/kg extraction + 20c/kg storage`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:366-449`).

## Gaps

- **HNY-08 (Critical, see stage 6):** the minted lot carries no origin lineage, so the residue-tested honey outlet refuses it as `TRACEABILITY_INCOMPLETE`.
- **HNY-14 (Medium):** `storage` charges the full weekly carryover cost on every call with no once-key, and the oversupply discount it computes is never persisted on a lot (`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:55-108`; `src/farmbench/engine/specialty-contracts.ts:88-119` `withHoneyOversupplyOnLot` has no caller outside its own module).
- **HNY-24 (Medium):** harvest grade and the later sale grade aggregate over *every* colony (including zero-honey and rented ones), so one residue-flagged or sick colony drags every lot to `processing` (`registry-apiary-harvest.ts:237-288`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:233-250`).
- **HNY-19 (Low):** `sell: true` is silently ignored; `sell_honey`/`sell`/`trade` actions pass the hold guard and then fall through to `VALIDATION_ERROR` (`src/farmbench/tools/livestock/apiary.ts:28-37`; `registry-livestock-bees.ts:273-275`).
- `manage_bees action=storage` reads only the first honey-bearing colony for its quality readout (`registry-livestock-bees-storage.ts:34-40`).
