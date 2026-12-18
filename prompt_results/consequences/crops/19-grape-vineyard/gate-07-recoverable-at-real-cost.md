# Gate 07 — Recoverable at real cost

Verdict: **Partial** (prune, thin, harvest, sale, disposal and removal are reachable, bounded and charged once; prune clears frost injury but not disease; the block structure has no repair path and no action restores establishment value).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`; disposal via `donate` refused-lot branch (`community.ts:226-265,1442-1451`). |
| Schema / registration | As gate 01; each mutation charges owner hours via `chargePerennialHours`. |
| Handler | `tools/registry/perennial-blocks.ts` invocations. |
| Engine mutation | `pruneBlock`/`thinFruit` → `applyBlockWork` (612-645); `harvestBlock` (962-1118); `sellPerennialFruitLot` (1125-1248); `removeBlock` (1325-1463); `disposePerennialFruitLot` (1257-1318). |
| Scheduler / Night caller | None for recovery; all agent-called. |
| Persisted state | Care stamps, crop load, lot, cash, ledger, structure removal, fieldHistory. |
| Observation / alert | Alerts clear when recovery succeeds; `careWindowData` (110-134) attaches window/next-open to care results and rejections. |
| Buyer / disposal gate | Grade refusal, instant-basis assertion, lien on sale only; disposal flat 2,500¢. |
| Ledger / NAV | Prune/thin: labor/cash; sale: cash/crop_sales; disposal: losses/cash; removal: cash/equipment at worn resale. |
| Exact symbols | `#applyBlockWork`, `#pruneBlock:543-562`, `#disposePerennialFruitLot`, `#removeBlock:1369-1390`. |
| Evidence class | source-verified. |

## Recovery ledger

- **Prune:** cost `max(1, round(acres × 28,000))` (536-539), charged once through `applyBlockWork` labor/cash; writes care stamps and clears `frostInjuryPct → 0` when a stamp exists (543-562). Bounded by once-per-season guard. Residual: yield history, age, disease, overload and worn structure condition are untouched; a missed-prune ×0.85 term is removed only for the season just pruned.
- **Thin:** cost `max(1, round(acres × 26,000))` (588-594); writes `cropLoadPct` and `lastThinYearIndex/Day`; once per `yearIndex`. It can both prevent overload (set to target) or *cause* it (set >70) at the same cost.
- **Harvest:** no direct cash posting; it creates the lot and records one non-advisory yield observation. Bounded by bearing age, establishment-day, field-year guard, in-year real-record guard and duplicate-lot check (977-1003). Cannot be repeated in a year.
- **Sale:** bounded to the lot quantity via `consumeInventoryQuantity` (873-917) which removes the lot when fully consumed; `postLedgerEntry` once; retry on a consumed lot → `NO_SUCH_LOT` so no double cash.
- **Disposal:** flat 2,500¢ to `losses`/cash and lot removal; idempotent because a missing lot returns `NO_SUCH_LOT` before posting (1274-1284). Does not mint revenue. No lien guard (gap F2).
- **Removal:** salvage = worn structure resale minus same-year harvest charge (1369-1390); posts `cash`/`equipment`, removes structure and block, writes `fieldHistory`; lien-guarded. Retry → `UNKNOWN_STRUCTURE`/`NO_PERENNIAL_BLOCK` with no second posting.

## Residual damage / no free restoration

- No action restores establishment value: salvage is `structure-resale` basis only (`removeBlock:1372,1455`), and the establishment-year harvest+removal charge prevents recovering both fruit and full structure (1384-1390).
- History, age, condition and lien obligations are never cleared by care. Advisory `record_block_yield` explicitly cannot consume the real harvest record (`registry:449`, `recordBlockYield:660-671`) — but it can evict real history (gap F5).
- **Structure repair gap:** `structuresWearNight` decays condition monthly; `repair_structure` requires a completed construct work order / loader binding that `establishBlock` never sets (`machinery-repair.ts:508-561`), so a `PERENNIAL-*` structure cannot be repaired. NAV write-down from wear is permanent until removal (finding F8). No prune restores condition.
- **Frost vs disease:** prune clears only frost injury; disease has no live writer and no priced recovery other than remove+replant.

## Owner-hour cap

`PERENNIAL_OWNER_HOURS` (4/2/2/3/2) and the 12-hour daily cap mean a full establish+prune+thin+harvest (11h) is possible in one day but adding removal (13h) is refused; the `workedHoursToday` seam is persisted, so the cap survives within-day retries.

## Regressions

- **Positive:** bearing year, in-window prune + thin to target + harvest → one lot at published grade and value, three care/harvest postings (two labor/cash, one sale cash/crop_sales), no free value; a previously frost-stamped block pruned → `frostInjuryPct:0`, factor drag removed.
- **Negative:** duplicate `prune_perennial_block` in the same season, duplicate `harvest_perennial_block`, duplicate `sell_perennial_fruit`, duplicate `remove_perennial_block`, duplicate `dispose` → each returns a rejection and leaves state/ledger/NAV unchanged. A `sample`-grade lot offered at sale → `QUALITY_REFUSED`, only disposal clears it.
