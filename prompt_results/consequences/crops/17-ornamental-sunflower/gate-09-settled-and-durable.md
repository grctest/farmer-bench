# Gate 9 — Settled and durable

**Verdict: Partially functional.** Hive, seed, labour, cooler energy, lot removal, cash,
receivables and NAV post once and survive snapshots/replay/year rollover through once-keys and
stable ids. The durability of the *assertion* is weak (F13: rollover snapshot has no caller), and
the NAV basis is wrong for the culled remainder (F7) and the cooler (F8).

## Settlement inventory

| Flow | Posting / once key | NAV effect | Replay / rollover guard | Exact symbol | Evidence |
|---|---|---|---|---|---|
| Hive acquisition | debit `apiary` / credit `cash`, 25,000¢; deterministic colony id high-water mark | apiary NAV bucket | id allocation deterministic | `tool-plumbing.md#Bees and apiary`, `registry-livestockbees-actions.ts#manageBeesPlace` | committed-artifact + source-verified |
| Pollination contract | deposit at acceptance, settlement at Night via `pollinationSettlementOnceKey`; 6,500–9,000¢/hive | cash/expense | once key prevents double pay | `bees.ts:1695-1921` | source-verified |
| Seed / inputs | `order_input` debit on delivery, `NEEDS_INPUT_DELIVERY` until then | none until delivered | input order id | `inputs.ts#inputsToolEntries` | source-verified |
| Cut labour | `postFlowerCutLabour` once per `(cropId, yearIndex, cut, scope)` posting key; ledger `labor` debit/`cash` credit; owner-crew fallback cash line | cash −, wage liability | posting key field/zone-scoped, so two zones cannot dedupe | `crop-completion.ts:1497-1541,1684-1734`, `labor.ts#postFlowerCutLabour` | source-verified |
| Cooler build | `Build flower cooler <id>` debit structures/credit cash 400,000¢ | structures + basis (double count F8) | duplicate structure/asset id refused | `infrastructure-assets.ts#buildFlowerCoolerStructure:584-608` | source-verified |
| Cooler energy/handling | `postFlowerCoolerOperatingCost` once per `(structureId, year, day)`, 1,710¢/day | cash −, cost recorded in budget via memo prefix | once key `flower-cooler-operating:<id>:<y>:<d>` | `infrastructure-assets.ts#postFlowerCoolerOperatingCost:676-693` | source-verified |
| Florist sale | `Florist sale <year>/<day>: <cropId>` debit cash / credit crop_sales | cash +, crop_sales revenue | once-key `${year}:${cropId}:${day}` in `flowerDemand.settlements` | `flower-enterprise.ts:614-658` | source-verified |
| Culled remainder | no posting; `grade:'cull'` with unchanged `valueCents` | **F7** NAV stale until disposal | leftover remains in inventory | `flower-enterprise.ts:583-613`, `scoring.ts:771-779` | source-verified |
| Cull disposal | `Flower disposal: <cropId> (<lotId>)` debit losses/credit cash 25¢/bunch | cash −, losses +, lot removed | missing lot → `NO_SUCH_LOT`, no second charge | `flower-enterprise.ts#disposeFlowerLot:717-744`, `consumeInventoryQuantity` | source-verified |
| Field history | `upsertHarvestSummary` / `withFieldHistoryOncePerCropYear` at final cut | none | one row per field/crop/year | `crop-completion.ts:1616-1625,1662-1683` | source-verified |
| Notices | `NOTICE-FLOWER-EXPIRY-<lotId>`, `NOTICE-FLOWER-SETTLEMENT-<key>` stable ids | none | `recordNightNotice` upserts by id | `flower-enterprise.ts:1007-1033`, `value-added-processing.ts#recordNightNotice` | source-verified |
| Receivables | `settleFloristDemand` posts immediate cash; no receivable path for flower lots | none | single cash posting | `flower-enterprise.ts:614-641` | source-verified |
| Year rollover | `flowerCutCycleForYear` resets cut counter; settlements keyed by year | no reset of settlements | snapshot helper exists but unused (F13) | `phenology.ts#flowerCutCycleForYear`, `flower-enterprise.ts#flowerDemandRolloverSnapshot` | source-verified |

## Duplicate / replay invariants

- A duplicate `settle_florist_demand` on the same crop/year/day returns `ALREADY_SETTLED`
  (`flower-enterprise.ts:496-500`) — no second cash posting, no second settlement row.
- A duplicate whole-field cut completion fails the readiness/counter re-check
  (`crop-completion.ts:1402-1412`); a fourth cut is refused at booking (`registry-work-order-harvest.ts:283-297`).
- Re-entering a held lot via `holdFlowers` when `storageStructureId === cooling.structureId`
  skips capacity but re-stamps the same setpoints — no double charge; cooler operating cost is
  once/day.
- Night decay replay on the same ordinal returns the lot unchanged (`lastFlowerDecayOrdinal` guard).
- Reflection replay (`reflect`, phase R) is read-only in the dispatcher (`tools.md#Dispatcher sessions`).

## Gate tuple

- **Public tool/action + schema:** `settle_florist_demand`, `sell_direct`, `manage_storage action=hold_flowers`, `build_structure`, `repair_structure`, `end_day`/`reflect`.
- **Registration/availability:** M/A/E mutation tools; read-only in R.
- **Handler:** engine settlement helpers; handlers return replacement state.
- **Engine mutation:** ledger, inventory, settlement records.
- **Scheduler/Night caller:** `postFlowerCoolerOperatingCost`, `advanceFlowerEnterpriseNight`.
- **Persisted state:** as tabulated.
- **Observation/alert:** `FLOWER_SETTLEMENT`, `get_nav_breakdown`, trial balance via `close_period`.
- **Recovery action:** disposal for refused lots; repair for failed cooler.
- **Buyer/disposal gate:** cull-only/disposal; once-per-day cap.
- **Ledger/NAV settlement:** one posting per flow; NAV bucket exceptions F7/F8.
- **Exact symbol:** `flower-enterprise.ts#settleFloristDemand`/`#disposeFlowerLot`, `ledger.ts#postLedgerEntry`, `scoring.ts#collectRawSums`.
- **Evidence:** source-verified.

**Conclusion:** Durable once-only settlement holds; F7/F8 distort NAV and F13 leaves the
year-boundary assertion helper without a caller.
