# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/plan-prompt/input-11-mineral-mix-species-safety.md`. Evidence class: `source-verified`. Runtime was not re-probed. No source, test, catalog, config or `lat.md/` file was modified.

## Summary

| ID | Rank | Title | Stage |
|---|---|---|---|
| MIN-01 | High | Same-day copper dose re-applied by `manage_livestock action=minerals` | 2, 4, 6 |
| MIN-02 | Medium | Copper deaths drop herd value without a `livestock` write-off | 4, 6 |
| MIN-03 | Low | Copper composition and species scope are engine-only | 1 |
| MIN-04 | Medium | Mineral consumption posts no `feed` expense | 2, 5 |
| MIN-05 | Low | Withdrawal refusal names a generic next enabling tool | 4 |

Resolved-in-audit items named by the prompt are confirmed present and are **not** re-reported as open: default species gate refuses cattle mineral on sheep (`registry-livestock.ts:739-757`); dose-based toxicity, 28-day withdrawal and sale block are live (`livestock-nutrition.ts:558, 781`, `livestock-sale-gate.ts:494`); `sheep-mineral` is a clean recovery SKU (`livestock-ration.ts:345-349`); catalog ids/prices are distinct (`feed.json:69,85`); the lot is consumed at most once per quantity (`registry-livestock-followups.ts:717-726`); non-destructive rejections and invariant coverage are present.

---

## MIN-01 — High — Same-day copper dose re-applied by `manage_livestock action=minerals`

**Reality.** `mineralsFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:692`) runs `assessCopperPoisoning` and, when poisoned, calls `applyCopperPoisoning` directly (774-782) without reading or writing `herd.copperDoseStamps`. The dedupe exists only on the `feed` path (`registry-livestock.ts:761-778`, write at 951-956) and the Night path (`livestock-nutrition.ts#applyNightlyCopperDose` 926, check at 952). A second `manage_livestock action=minerals` call on the same day against either a fresh or the same `mineral-mix` lot therefore kills more head, hits health again, and posts a second vet bill. Because the handler writes no stamp, a subsequent Night tick can also re-dose from a persisted mineral-mix `feedLot` (see `livestock-tick.ts:1968`).

**Evidence class.** source-verified.

**Impact.** The "repeatable and economical" gate fails on the misuse path: the same instruction produces an unbounded (subject to round budget) drain of cash, head and health. Also breaks `livestock-tick` settlement at-most-once expectations.

**Exact fix.**
- In `mineralsFollowup` (`registry-livestock-followups.ts`), after computing `poisoning`: compute `copperDoseStampKey(lot.id, state.clock.yearIndex, state.clock.day)`; if the herd already has that key, return a rejection/outcome branch (`copperAlreadyDosed: true`, no head/health/vet mutation); if not, seed `herd.copperDoseStamps` with the key (bounded by `MAX_COPPER_DOSE_STAMPS`, matching the `feed` write at `registry-livestock.ts:951-956`) before returning.
- Reuse the existing helper `copperDoseStampKey` (`livestock-nutrition.ts:911`) and `MAX_COPPER_DOSE_STAMPS` (`:107`).

**Positive regression (`tests/unit/entity-readiness/animals-sheep.test.ts`, new test).** Dose 10 sheep from a `mineral-mix` lot through `manage_livestock action=minerals` twice on the same crop day; assert `COPPER_TOXICITY` on the first call, second call does not decrease `head`, `healthPct` or `cash`, and `herd.copperDoseStamps` contains exactly one `lot:year-day` key.

**Negative regression.** Dose on two consecutive days; assert two stamps, two dose outcomes, and a `copperDoseStamps.length` of 2 (and bounded by 16 after 17 days).

---

## MIN-02 — Medium — Copper deaths drop herd value without a `livestock` write-off

**Reality.** `applyCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts:781`) reduces `herd.valueCents` proportionally for dead head (801-810) and returns no value-removed amount. Neither `mineralsFollowup` (poison path, `registry-livestock-followups.ts:790-800`) nor `feedLivestock` (`registry-livestock.ts:780-800`) posts `livestockWriteOffEntries`. The helper exists (`src/farmbench/engine/livestock-value.ts#livestockWriteOffEntries` 448) and is used for culls/orphans/depopulation, so the copper death path is the odd one out. `computeNav` reads `herd.valueCents` directly (`scoring.ts:892`), so NAV falls while the `livestock` ledger asset keeps the pre-death book value.

**Evidence class.** source-verified.

**Impact.** Ledger and NAV diverge after a copper event; the economic result of the misuse is not fully settled in the books.

**Exact fix.**
- Have `applyCopperPoisoning` return `valueRemovedCents` (difference of `herd.valueCents` before/after; present on `CopperPoisoningOutcome`).
- In `mineralsFollowup` and `feedLivestock`, when `dosedCopper`/poison outcome has `valueRemovedCents > 0`, post `livestockWriteOffEntries(valueRemovedCents)` and merge with the vet `postLedgerEntry` into one ledger result (update `finance.cashCents` only on the vet pair; write-off is non-cash).

**Positive regression.** 10 sheep, 4 kg `mineral-mix` (2 dead): assert the ledger `livestock` balance drops by exactly 20% of opening `valueCents` and the write-off postings match the NAV delta.

**Negative regression.** 10 sheep, 4 kg `sheep-mineral`: assert no `livestock` write-off is posted and the ledger balance is unchanged.

---

## MIN-03 — Low — Copper composition and species scope are engine-only

**Reality.** `FEED_COMPOSITION_CATALOG` is a TypeScript literal (`src/farmbench/engine/livestock-ration.ts:330-349`); neither `copperMgPerKg` nor `speciesScope` appears in `src/farmbench/catalog/data/products/feed.json`. `COPPER_MG_PER_KG_CATTLE_MINERAL` (`livestock-nutrition.ts:82`) therefore reads code, not the loaded catalog bundle. A catalog operator editing `feed.json` cannot change copper content or species scope; the published catalog offers no read of the composition.

**Evidence class.** source-verified.

**Impact.** Realism/catalog authority gap; a documented catalog authority cannot express the copper risk of the SKU to an agent reading the catalog.

**Exact fix.**
- Add optional `copper_mg_per_kg` and `species_scope` fields to `ProductCatalogSchema` (`src/farmbench/catalog/products.ts`) and to `feed.json` rows for both SKUs, and derive `FEED_COMPOSITION_CATALOG` from the loaded bundle (or keep the constant as the fallback and register a bundle override).
- Alternatively, expose a read-only `get_feed_composition` tool (or extend `assess_copper_risk`) to publish the composition so catalog readers can see it.

**Positive regression.** Change `copper_mg_per_kg` in a test catalog bundle to 0 for `mineral-mix`, assert `assessCopperPoisoning` is clean for sheep and the observation band is `none`.

**Negative regression.** Missing field falls back to 160 mg/kg and the published precedence/hazard still applies.

---

## MIN-04 — Medium — Mineral consumption posts no `feed` expense

**Reality.** `mineralsFollowup` computes `valueCents` for the consumed lot share (`registry-livestock-followups.ts:728-731`) and reduces the lot quantity/value, but never posts the `feed` debit / `inventory` credit pair that the Night feed path uses (`src/farmbench/engine/livestock-tick.ts:691-708`) or `care.ts:689`. `supplementMinerals` adds `inventoryKg` to `herd.minerals` but not to `feedReserveValueCents`, so the cost never reaches the feed expense account. Same gap on the poison path (only the vet bill is posted).

**Evidence class.** source-verified.

**Impact.** The mineral cost is paid in cash on `order_input` and capitalised as inventory, then disappears from the balance sheet at consumption without an expense; the P&L understates cost and the `inventory` account/ledger does not reconcile with the lot reduction. The prompt's "purchase posts one expense" is only true at the prepaid→inventory boundary.

**Exact fix.**
- In `mineralsFollowup`, post `postLedgerEntry(state.ledger, state.clock, 'Mineral supplement: <herdId>', [{accountId: 'feed', direction: 'debit', amountCents: valueCents}, {accountId: 'inventory', direction: 'credit', amountCents: valueCents}])` and compose it with the copper vet posting on the poison path.
- Reuse the same value the handler already computes from `lot.valueCents * quantityKg / lot.quantity`.

**Positive regression.** Feed 4 kg from a 100 kg / 20,000 c lot; assert `feed` expense increases by 800 c and `inventory` falls by 800 c, with no cash movement.

**Negative regression.** A rejected `quantityKg > lot.quantity` call posts nothing to `feed` or `inventory`.

---

## MIN-05 — Low — Withdrawal refusal names a generic next enabling tool

**Reality.** `livestockSaleEnablingTool` (`src/farmbench/engine/livestock-sale-gate.ts:127-147`) has explicit cases for `CLINICAL_SICK`, standstill/quarantine, certificate, deadstock and working-animal codes, but `WITHDRAWAL_ACTIVE`, `WITHDRAWAL_BLOCKED` and `COHORT_MIXED_WITHDRAWAL` fall through `.otherwise(() => 'manage_livestock action:inspect')`. The refusal therefore tells the agent to "inspect" rather than to read the withdrawal countdown; there is no clearing action (withdrawal is time-fenced).

**Evidence class.** source-verified.

**Impact.** Weak observability of the next route after a withdrawal block. Not a correctness defect.

**Exact fix.**
- Add `.with('WITHDRAWAL_ACTIVE', 'WITHDRAWAL_BLOCKED', 'COHORT_MIXED_WITHDRAWAL', () => 'get_food_safety_status')` (or `get_herd_status`) before `.otherwise(...)`, and publish a `note` that the gate clears when the clock passes (`withdrawalDaysRemaining` is already on the result data).

**Positive regression.** A blocked sale's `data.enablingTool` equals `get_food_safety_status` while the code remains `WITHDRAWAL_ACTIVE`.

**Negative regression.** Other codes keep their existing outputs (e.g. `DEADSTOCK_NOT_SALEABLE` stays `husbandry_task action:dispose`).

---

## Non-open / verified-present notes

- `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`, `COPPER_TOXIC_MG_PER_HEAD = 50`, `COPPER_DOSING_PER_HEAD_CAP = 100` and `MAX_COPPER_DOSE_STAMPS = 16` are pinned by committed tests (`tests/ration-copper-safety.test.ts`, `tests/unit/engine/chunk-t6-copper.test.ts`).
- `invariants-livestock.ts:167-178` validates `copperDoseStamps` uniqueness, bound and non-empty strings.
- The `COPPER_RISK` observation alert (`observe.ts:4990-5020`) names `assess_copper_risk` as the enabling tool and recommends `sheep-mineral`.
