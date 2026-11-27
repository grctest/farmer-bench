# Findings and fixes — output-feeds-enterprise loop

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). The source tree was concurrently edited during the run; affected functions were re-read afterwards and cite current line numbers.

---

## F1 — Critical: processing mints (or destroys) finished-good value with no ledger posting

**File/symbol:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:338-499` — line 411 sets `outputValueCents = Math.round(profile.salePriceCentsPerKg * outputKg)`, never reading `source.valueCents`; `consumeInventoryQuantity` (line 413) removes the entire source value. The same pattern is in `src/farmbench/engine/postharvest.ts#processHarvestLot:218-228,249-258`, which adds an 18% premium to the graded lot but posts only labour/utilities cost.

**Live-caller chain:** `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:52` → `processValueAddedBatch`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:99` → `processHarvestLot`; inventory value reaches NAV via `src/farmbench/engine/scoring.ts#computeDetailedNav:1067` → `src/farmbench/engine/zone-observability.ts#lotNavLines:261`. No `inventory` ledger posting exists in either handler (`value-added-processing.ts:431-452`, `postharvest.ts:249-258`).

**`--seed 1` probe:** `probe-valuation.ts` with a 42,000c raw milk lot (the exact figure in the code comment at value-added-processing.ts:406-410) produced an 11 kg lot worth 93,500c — **+51,500c** phantom inventory value, ledger postings balanced, inventory value 350,000c → 401,500c. A 500,000c raw lot produced the same 93,500c output (**-406,500c** destroyed). `probe-loop.ts` specialty leg: a 200,000c potato lot became a 228,920c graded lot (**+28,920c**) with only a -12,500c cash posting.

**Impact:** "minted once and settled" is false: value appears or vanishes by the processor's register constant, with no ledger entry. `lat.md/design-decisions.md#Gameability resistance` ("remove free wins") and `lat.md/scoring.md#NAV and outcomes` are violated; a caller can inflate NAV by choosing a cheap raw lot.

**Fix:** (1) derive `outputValueCents` from the consumed source's pro-rated `valueCents` plus only posted transformation cost/margin; (2) post a balanced finished-goods inventory transfer in both handlers; (3) recalibrate `PROCESSING_LINES[*].salePriceCentsPerKg` against catalog prices and add a regression test that a 42,000c raw lot cannot mint 93,500c of NAV.

---

## F2 — High: every full consumption leaves a zero-quantity phantom lot

**File/symbol:** `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:304-335` (was 204-235 when the probe ran; same body), `src/farmbench/engine/markets.ts#sellSpotLot:436-444`, `src/farmbench/engine/postharvest.ts#processHarvestLot:238-248`. Each maps a fully consumed lot to `quantity 0` instead of removing it.

**Live-caller chain:** `consumeInventoryQuantity` ← `value-added-processing.ts#processValueAddedBatch:413`, `engine/forage.ts:343`, `tools/registry/markets-specialty.ts:920,952`; `sellSpotLot` ← `tools/registry/market-channels.ts#sell_direct:549`, `tools/registry/logistics.ts:858`, `tools/registry/advanced-systems.ts:529`, `engine/perennial-blocks.ts:485`, `engine/marketing-contracts.ts:788`; `processHarvestLot` ← `crop-animal-expansion.ts#cropAnimalExpansionToolEntries:99`. `src/farmbench/engine/state/invariants.ts:892-895` only enforces non-negativity, so the row survives every tick.

**`--seed 1` probe:** `probe-loop.ts` — `valueAdded.zeroQuantityLotsAfterProcess ['LOT-MILK-1']`, after sale `['LOT-MILK-1','VAL-LOT-…']`; `specialty.zeroQuantityLots ['LOT-CROP-1']`; `yearEvidence.end.zeroQtyLots ['LOT-MILK-Y','VAL-LOT-…']` at tick 1460; `inventoryConsumption.fullConsume [{quantity:0,valueCents:0}]`. `tests/unit/engine/value-added-processing.test.ts:76-78` codifies the residue by asserting `quantity === 0`.

**Impact:** the agent's `get_inventory` view and NAV lot lines fill with unsellable rows; the exact suspected seam in the audit prompt (double-mint source+product or phantom lot blocking settlement) is present, though sales themselves still reject quantity 0.

**Fix:** return `inventory.filter(lot => lot.id !== lotId)` on full draws in `consumeInventoryQuantity` and `sellSpotLot`; splice the raw lot out of `processHarvestLot` when `consumedKg === lot.quantity`; update the unit test at value-added-processing.test.ts:76-78 to assert absence; hide legacy zero-qty rows in `get_inventory`/`lotNavLines`.

---

## F3 — High: `applyDigestate` is an unbounded free soil-nutrient mint

**File/symbol:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate:787-820` — adds `nitrogenKgHa = max(1, round(head*0.02))` and `head*0.5` `residueKgHa` on every call, consumes no digestate/output quantity, posts no ledger entry, and writes `lastDigestateDay`/`lastDigestateYearIndex` with no reader.

**Live-caller chain:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries:185` (tool `apply_digestate`, domain markets, phase M/A/E) → `applyDigestate`. `grep -r lastDigestate src/` finds only the two writes plus declarations at `src/farmbench/engine/state/field-state.ts:192-193`.

**`--seed 1` probe:** `probe-loop2.ts#energyAndDigestate` with a 100-head herd: two consecutive `apply_digestate` calls on `F-001` moved soil N **95 → 97 → 99** and residue to 100 kg/ha; ledger postings stayed at 3 (digester capital only). A third call after conversion was correctly rejected `FIELD_IS_ENERGY_SITE`, but nothing limits repeat applications on a non-energy field.

**Impact:** the "digestate enterprise consumes field/output and posts effects once" contract fails; an agent can pump unlimited free nitrogen, contradicting `lat.md/design-decisions.md#Gameability resistance`.

**Fix:** guard on `lastDigestateDay`/`lastDigestateYearIndex` before applying; derive nutrient from a real consumed digestate lot through `consumeInventoryQuantity`; post any hauling/labour cost; add a test that two same-phase calls change soil N at most once.

---

## F4 — Medium: observation hides source/processed lots and enabling enterprise tools

**File/symbol:** `src/farmbench/engine/observe.ts#Observation:444` and `#buildObservation:667` (no inventory/lot field; `valueAdded` only a 5-count summary, `postharvest` only counts), `#MAX_OBSERVED_OPPORTUNITIES:45`; `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:317-320`.

**Live-caller chain:** dispatcher `get_observation` → `buildObservation`; `get_inventory` at `src/farmbench/tools/registry/observe.ts#get_inventory:333` is the only lot-level view; `get_profit_levers` is the only full lever view.

**`--seed 1` probe:** `probe-orientation.ts` — `observationKeys` has no `inventory`/`valueAdded`, `observationMentions.processed_ false`, `milk false`; the 8 surfaced opportunities contained no processing/enterprise tool even though `value_added_line`'s availability is true with positive cash. A separate `get_profit_levers` call returned 37 levers including `build_processing_line`, `build_postharvest_line`, `convert_field_to_energy`, `build_digester`.

**Impact:** an agent reading only the primary observation cannot discover that a raw lot or finished output exists, nor that processing is available; the cross-enterprise loop depends on undocumented tool discovery.

**Fix:** add an `inventory` view (id, productId, quantity, valueCents, grade, `processedFromLotId`, zero-qty flag) to `buildObservation`; reserve a cross-enterprise slot in the opportunity slice; advertise `get_profit_levers` when prerequisites are met.

---

## F5 — Medium: finished-good settlement trusts the `processed_` prefix, not batch provenance

**File/symbol:** `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:133-141` prices any `processed_<line>` id; `src/farmbench/tools/registry/market-channels.ts#sell_direct:218,323-337` and `#sell_product:1048-1077` in `src/farmbench/tools/registry/markets.ts` call it and settle without confirming a matching `valueAdded.batches[].outputLotId`.

**Live-caller chain:** `sell_direct` → `sellSpotLot` (`markets.ts:376`); `sell_product` → `sellFinishedGoodLot` (`markets.ts:93`); `get_value_added_status` (`value-added-processing.ts#valueAddedToolEntries:74`) is the only batch/list join and is advisory.

**`--seed 1` probe:** `noDoubleMint` confirmed real output settles once and a hand-crafted lot was not present, but the gate is `productId` prefix + `quantity > 0` only; `sale2` and `sourceSale` were rejected purely by `available: 0`, not by provenance.

**Impact:** a lot that merely looks like a finished good can be minted into cash at the 8,500c/kg register without any source ever being consumed — a latent mint seam on the settlement side.

**Fix:** require a matching, unspoiled batch and `lot.processedFromLotId` in both finished-good sale branches before applying the register price; return `UNKNOWN_LOT` otherwise; add a regression test for an unbacked `processed_cheese` lot.

---

## F6 — Low: docs contradict each other on the post-harvest zero-qty gap

**File/symbol:** `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation:51` calls the zero-quantity lot a remaining gap tracked in `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`; `lat.md/agent-readiness.md#Post-v2 remediation pass (current implemented state):23` lists "`processHarvestLot` minting a graded saleable lot" as closed. Neither names `consumeInventoryQuantity`/`sellSpotLot` as the shared origin.

**`--seed 1` probe:** `specialty.zeroQuantityLots ['LOT-CROP-1']` and a sellable `LOT-CROP-1-GRADED`, so the graded-lot mint is closed but the zero-qty source is not — both doc statements are partly right and jointly misleading.

**Fix:** after F2 is implemented, update both sections to the single implemented state; before that, state explicitly that the graded output is sellable while the zeroed source row remains.

---

## F7 — Low: energy settlement pays a 40% floor the docs do not disclose, and only on explicit tool call

**File/symbol:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:547-587` uses `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (line 92) to pay `max(floor, metered)`; `lat.md/enterprise-economics.md#Diversified enterprises:47` only says it "pays contracted revenue at most once per year". No night/system caller exists for `settleEnergyContracts` or `#settleBiogasRevenue:732` — only `src/farmbench/tools/registry/diversification.ts:113,162`.

**`--seed 1` probe:** `energyAndDigestate.convert` reported `annualRevenueCents 120000`, but `settle.first.revenueCents` was **48000** (the 40% floor), then `ALREADY_SETTLED`.

**Impact:** an agent sizing the field-to-energy enterprise from `get_enterprise_status` sees the published annual figure but receives 40% of it unless metered generation exceeds the floor; a passive year never settles at all.

**Fix:** document the floor in `lat.md/enterprise-economics.md#Diversified enterprises` and expose `ENERGY_CONTRACTED_FLOOR_SHARE` plus last-settled year in `get_enterprise_status`; either add a nightly once-per-year caller or publish an unclaimed-revenue deadline in `buildObservation`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Finished-lot value is minted/destroyed by the register price (+51,500c from a 42,000c raw lot) with no ledger posting |
| F2 | High | `consumeInventoryQuantity`, `sellSpotLot`, `processHarvestLot` leave zero-quantity phantom lots (present at tick 1460) |
| F3 | High | `applyDigestate` raises soil N 95→97→99 on two same-phase calls with no output consumed or effect posted |
| F4 | Medium | Observation exposes no lots/processed outputs and crowds processing/enterprise levers out of the 8-item slice |
| F5 | Medium | Finished-good sale trusts the `processed_` prefix rather than a batch/provenance record |
| F6 | Low | crop-operations and agent-readiness docs contradict each other on the post-harvest zero-qty gap |
| F7 | Low | Energy settlement pays a 40% floor (48,000c vs 120,000c) only on explicit tool call; docs omit the floor |
