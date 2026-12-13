# Findings and fixes - mineral mixes and species safety

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**; all findings are source-verified.

## MIN-01 - Same-day copper dose is re-applied by the minerals action

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts:744-833` (no stamp check or write), against `src/farmbench/engine/livestock-nutrition.ts#copperDoseStampKey:894-900`, `#applyNightlyCopperDose:913-965` (checks and writes the stamp), and `src/farmbench/tools/livestock/registry-livestock.ts:755-773`, `945-951` (the feed path checks and writes it).
- **Why it matters:** The stamp exists to settle one persisted dose at most once per lot/year/day. The minerals handler bypasses it, so repeated calls in one phase re-apply health loss, seeded deaths and the flat 5,000c + 750c/head vet visit for the same bag on the same day. The three copper writers disagree on the at-most-once contract.
- **Exact fix:** In `mineralsFollowup`, derive `copperDoseStampKey(lot.id, clock.yearIndex, clock.day)` before `applyCopperPoisoning`; when the herd already carries it, return `OK` with `copperAlreadyDosed: true`, skip health/death/vet settlement (still consuming the lot), and append the key to `copperDoseStamps` after a fresh dose, mirroring `registry-livestock.ts:945-951`.
- **Positive regression:** Call minerals twice with the same lot and day; assert the second call reports `copperAlreadyDosed`, posts no vet entry, and leaves health and head unchanged.
- **Negative regression:** Call minerals on the next day; assert a fresh dose settles once (new stamp, vet entry, withdrawal extended).

## MIN-02 - Copper deaths drop herd value without a livestock write-off

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning:778-790` (head and value reduced), `src/farmbench/tools/livestock/registry-livestock-followups.ts:758-777` and `src/farmbench/tools/livestock/registry-livestock.ts:774-793` (only the vet entry posts), against `src/farmbench/engine/livestock-value.ts#livestockWriteOffEntries:368-379` used by other removal paths (`registry-livestock-followups.ts:607`, `registry-livestock.ts:2973`, `src/farmbench/engine/livestock.ts:651`).
- **Why it matters:** The dead head's carrying value leaves the herd and NAV (which sums `herd.valueCents`, `src/farmbench/engine/scoring.ts:831-834`) but never leaves the `livestock` ledger account. The balance sheet keeps an asset that no longer exists, and the loss never reaches the P&L, unlike every other death path.
- **Exact fix:** Compute `valueRemovedCents = valueBefore - valueAfter` inside the copper settlement and add `livestockWriteOffEntries(valueRemovedCents)` to the posted entries (combined with the vet entry in one `postLedgerEntry`), in both the minerals and the `allowHazard` feed paths. Record a death movement as the other removal paths do.
- **Positive regression:** Poison a sheep flock with cattle mineral; assert the ledger carries a `losses` debit and `livestock` credit equal to the removed herd value, and that herd value plus the livestock account reconcile afterwards.
- **Negative regression:** A clean `sheep-mineral` dose posts no write-off.

## MIN-03 - Copper composition and species scope are engine-only

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG:346-365`; `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL:85-86`; catalog rows in `src/farmbench/catalog/data/products/feed.json`.
- **Why it matters:** The two products' distinct copper levels and species scope are hard-coded engine data. The catalog cannot express them, so a catalog audit cannot see the safety difference, and changing the number requires a code change. This is a provenance weakness, not a caller-trust hole.
- **Exact fix:** Add an optional `composition` block (`copperMgPerKg`, `speciesScope`) to the product schema and feed rows, and build `FEED_COMPOSITION_CATALOG` from the loaded bundle with the current table as a validated fallback; keep the provisional register entries.
- **Positive regression:** A catalog with `mineral-mix.copperMgPerKg = 160` and sheep out of scope still poisons a sheep.
- **Negative regression:** A catalog that raises `sheep-mineral` copper above zero is rejected at bundle assembly rather than silently poisoning sheep.
