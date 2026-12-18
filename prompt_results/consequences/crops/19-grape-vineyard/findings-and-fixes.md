# Findings and fixes — grape vineyard block

Run identity: seed `1` (seeds 2/3 considered for noise-only variation), ruleset `realism_v1`, opening `standard` (`F-001`, 40 ac, 10,000,000¢ cash + 5,000,000¢ line), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730/1,095 for bearing). **No runtime probe was authorized and no tests were run**; every claim is **source-verified** unless marked committed-artifact or historical. Severity per `prompts/consequences/README.md:122`: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance/valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

Severity counts: **Critical 1, High 2, Medium 10, Low 6 (19 total)**.

## Resolved since prior audit

The prior folder `prompt_results/consequences/crops/grape-vineyard/` is historical lead only. Every prior F1–F19 was re-derived from current source; none has been fixed in the current codebase. The prior report's own "Resolved as no-defect" item remains resolved.

| Prior finding | Current status | Current implementing symbol / evidence |
|---|---|---|
| F1 (High) block cannot be established at canonical opening | **Still open; escalated to Critical (core-loop blocker)** | `establishBlock:435-438` cost 88,000,000¢ vs 15,000,000¢; `scenario.ts:82-83,708-710`; `run-modes/modes.json` all tiers ≤10,000,000¢ |
| F2 (High) lien guard misses donation/disposal | **Still open** | `sellPerennialFruitLot:1182-1185` guarded vs `disposePerennialFruitLot:1257-1318` unguarded; `community.ts#donate:1420-1510` unguarded |
| F3 (High) block disease has no source / no in-season spread | **Still open** | `recordBlockDiseasePressure:790-812` has no caller; `orchardReplantSuccessorPressure:819-846` reads only `removeBlock` history (1391-1416) |
| F4 (Medium) skipping thin is consequence-free | **Still open** | `establishBlock:454` load=70; `thinFruit:602-606` sole writer; cap 0.25 unreachable (`perennialBlockFactor:1484-1487`) |
| F5 (Medium) advisory yield can evict real record | **Still open** | `recordBlockYield:677-684` uses `.slice(-4)`; `boundedYieldHistory:906-925` used only by `backfillSkippedYears:949` |
| F6 (Medium) refused lots carry positive NAV | **Still open** | `harvestBlock:1017-1027` mints value; `scoring.ts#collectRawSums:771-775` sums all lot values |
| F7 (Medium) equipment residual on removal | **Still open** | `establishBlock:467-479` equipment debit; `removeBlock:1417-1436` equipment credit only |
| F8 (Medium) block structure has no repair path | **Still open** | `structuresWearNight:15-32`; `repair_structure` requires construct order fields absent from `establishBlock:480-487` |
| F9 (Medium) frost harvest gate has no caller | **Still open** | `water-operations.ts#frostHarvestGateForField:810-842` single occurrence in `src`; `harvest_perennial_block` calls `harvestBlock` directly |
| F10 (Medium) skipped-year writer has no caller | **Still open** | `recordBlockSkippedYear:854-896` uncalled; `backfillSkippedYears:932-959` only inside `harvestBlock` |
| F11 (Medium) winter injury from first cold, not coldest | **Still open** | `blockWinterInjuryPctForCold:744` returns 0 when `lastFrostInjuryYearIndex === yearIndex` |
| F12 (Medium) `nextTool` can name out-of-window tool | **Still open** | `perennialBlockView:1582-1595` lacks `inWindow` guard |
| F13 (Medium) juvenile blocks pushed into paid care | **Still open** | `perennialBlockAlerts:1678-1717`; `harvestBlock` age gate 980-981 |
| F14 (Low) `chillHours` unpublished consumer | **Still open** | `PERENNIAL_PROFILES.grape.chillHours:132` has no reader |
| F15 (Low) fruit lots have no cold-chain seam | **Still open (by design)** | `FRUIT_INSTANT_SALE_BASIS:308-312`; no `storageQuality` on fruit lots |
| F16 (Low) payback alert has no enabling tool | **Still open** | `observe-alerts.ts#perennialPaybackAlerts`; `get_perennial_status:698` returns only an alert count |
| F17 (Low) field-status factor uses different seed | **Still open** | `perennialQualityFactorForField:1611-1618` default `'farmbench'`; `observability.ts:578-582` |
| F18 (Low) crop-sale redirect misses fruit outlet | **Still open** | `market-sale-redirect.ts#cropSaleRedirectFor:22-56`; correct outlet only in `harvestBlock:1106` |
| F19 (Low) biennial term penalizes monotone improvement | **Still open** | `perennialBlockFactor:1497-1505` uses `last > mean` with no alternation test |
| Prior "Resolved as no-defect" (training cost factor) | **Still resolved / no defect** | `perennialBlockValueCents:285` consumes `costFactor`; `harvestBlock:1005-1007` consumes `yieldFactor` (pergola 1.15/1.18, spur_pruned 0.96/0.92) |

---

## Critical

### F1 (Critical) — The canonical opening cannot create a vineyard block

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock:435-438` (`INSUFFICIENT_FUNDS`); `#perennialBlockValueCents:279-292`; `scenario.ts:82-83,708-710` (`F-001` 40 ac, 10,000,000¢ cash + 5,000,000¢ line); `catalog/data/run-modes/modes.json` (10M/6.5M/4M starting capital).
- **Caller chain:** agent → `establish_perennial_block` (registry 146.6) → `perennialCapacityGate('establish')` → `establishBlock` → cost = 40 × 2,200,000 × 1.0 = 88,000,000¢ → `cashCents < cost` → `INSUFFICIENT_FUNDS`. `spur_pruned` 0.92 still costs 80,960,000¢.
- **Persisted before/after:** before = no block, one field, cash 10,000,000¢; after the rejected call = identical state (no structure, no posting).
- **Ledger/NAV effect:** none. The vineyard consequence chain has no base case in a standard run.
- **Evidence class:** source-verified.
- **Why Critical:** core-loop blocker — the one block creator is unreachable for the only opening field at every difficulty.
- **Exact fix:** add a validated `acres` argument (`0 < acres ≤ field.acres`) to `establishBlock`/`establish_perennial_block`, persist `blockAcres`, and use it for cost, yield, salvage and structure capacity; or ship an opening with a small field or an already-established block; or lower `establishmentCostCentsPerAcre` to a reachable band. Do not advertise a catalog/block id the scored run cannot buy.
- **Positive regression:** `establish_perennial_block {fieldId:'F-001', cropId:'grape', trainingSystem:'open_center', acres:2}` → `OK`, structure resale 4,400,000¢, cash 5,600,000¢.
- **Negative regression:** current call without `acres` → `INSUFFICIENT_FUNDS`, state unchanged, no ledger line.

## High

### F2 (High) — Lien guard protects sale but not donation or disposal

- **Where:** `perennial-blocks.ts#sellPerennialFruitLot:1182-1185` (guarded) vs `#disposePerennialFruitLot:1257-1318` (no guard); `tools/registry/community.ts#donate:1420-1510` (no guard), `#disposeRefusedLotForDonation:226-265`; `lender.ts#lienSaleGuard:844-849`, `#lienSaleStatusForLot` (893+).
- **Caller chain:** `record_collateral_pledge` marks `FRUIT-<fieldId>-<year>` → `donate {productId:'grape', lotId, quantity, actingAs:'W-owner'}` removes the lot for standing, or a refused lot is disposed at 2,500¢ → the collateral id disappears with no release. `sell_perennial_fruit` on the same lot would refuse.
- **Persisted before/after:** before = pledged lot in inventory. After donation = lot gone, donation receipt + standing recorded; lender collateral id no longer resolvable. After disposal = lot gone, 2,500¢ loss posted, no release.
- **Ledger/NAV effect:** no cash mint, but collateral is destroyed without a release and NAV inventory drops without a lawful exit.
- **Evidence class:** source-verified.
- **Why High:** exploitable bypass of the shared lien truth at a weaker outlet.
- **Exact fix:** in the `donate` product branch and at the top of `disposePerennialFruitLot` (after lot identity/refusal checks), call `lienSaleStatusForLot(state, lot.id)`; if `saleBlocked`, return `SALE_REQUIRES_LIEN_RELEASE` with the status's `enablingTool` (`pay_off_lien`/`release_lien`). Keep refused-lot disposal reachable after release.
- **Positive regression:** unpledged grape lot donated → `OK`, one intake receipt; unpledged refused lot → 2,500¢ disposal once.
- **Negative regression:** pledge `FRUIT-F-V-2`, then donate → current `OK` (lot gone); fixed code refuses with `SALE_REQUIRES_LIEN_RELEASE`, lot and collateral intact.

### F3 (High) — Block disease has no live writer and no in-season spread

- **Where:** `perennial-blocks.ts#recordBlockDiseasePressure:790-812` (no caller across `src`); `#blockStandHealth01:780-783`; `#orchardReplantSuccessorPressure:819-846`; `#establishBlock:442-464`; `#removeBlock:1391-1416`; `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1652-1677` (`grape: 'orchard_replant'` at 1675); `#rotationPathogenPressure:1722-1749`.
- **Caller chain:** disease can only enter a block at establishment from a `fieldHistory` row carrying `diseasePressurePct`; such rows are written only by `removeBlock` from an existing block's disease. No writer stamps disease on a live block, so the chain has no base case in a fresh run. The factor (`perennialBlockFactor:1496` → `perennialBlockHealthFactor`) and the `perennial:disease` alert (1742-1760) exist but are inert.
- **Persisted before/after:** no block ever has `diseasePressurePct > 0` unless injected via saved state; normal play leaves it absent.
- **Ledger/NAV effect:** none directly; if stamped, lot value would fall through the health factor.
- **Evidence class:** source-verified.
- **Why High:** a major advertised consequence (disease carry-over/spread) has no reachable source.
- **Exact fix:** wire a live authority, e.g. at harvest call `recordBlockDiseasePressure(state, fieldId, round(rotationPathogenPressure(field.fieldHistory, block.cropId) * 100), clock)`, or derive from persisted pest pressure; optionally add shared-equipment/adjacency spread. If replant-only carry is intended, seed the first `removeBlock` history row from base `rotationPathogenPressure` so a first replant can be diseased, and document that there is no in-season spread.
- **Positive regression:** field history with an `orchard_replant` row at disease 50 → re-establish grape → `diseasePressurePct=50`, factor ×0.925, disease alert fires.
- **Negative regression:** two standing grape blocks, one diseased at 50, work the other with shared equipment → pressure stays 0 (the current gap).

## Medium

### F4 (Medium) — Skipping the annual thin costs nothing; overload's 0.25 cap can never bind

- **Where:** `establishBlock:454` (load = target 70); `thinFruit:602-606` (sole `cropLoadPct` writer); `perennialBlockFactor:1484-1487`; `perennialBlockAlerts:1702-1717`.
- **Caller chain:** skip `thin_perennial_fruit` → load stays 70 → no overload term at harvest. Only paying 26,000¢/acre to thin *above* 70 produces the penalty. Max validated load 100 yields `(100−70)×0.005 = 0.15`, so `min(0.25, …)` never reaches 0.25.
- **Persisted before/after:** load 70 across years; thin alert keeps firing with no penalty pending.
- **Ledger/NAV effect:** no charge for skipping; 26,000¢/acre expense only if obeyed (or intentionally abused).
- **Evidence class:** source-verified.
- **Exact fix:** model natural fruit set that raises load above target (persisted seasonal set stamp consumed by the thin action), or drop the thin cost/alert and treat load as a fixed setting. Correct the published 0.25 bound: either widen load validation or lower the cap to 0.15.
- **Positive regression:** seeded load 90, thin to 70 in window → factor improves by 1/0.9 and pays 26,000¢.
- **Negative regression:** skip thin at target load → factor identical to thinned block (current no-op).

### F5 (Medium) — Advisory yield records can evict real harvest history

- **Where:** `perennial-blocks.ts#recordBlockYield:677-684` (`.slice(-MAX_BLOCK_YIELD_HISTORY)`); `#boundedYieldHistory:906-925` (correct trim, used only at 949); `#perennialBlockFactor:1497-1505`; tool description `tools/registry/perennial-blocks.ts:449`.
- **Caller chain:** `record_block_yield {yieldScore}` (advisory true) → `recordBlockYield` appends and slices oldest-first → a real non-advisory record is dropped → biennial mean/penalty changes without a harvest or ledger move.
- **Persisted before/after:** history `[0.6,0.9,0.9,0.9]` (mean 0.825, last 0.9 → ×0.93) + advisory 0.5 → `[0.9,0.9,0.9,adv]` (mean 0.9, last 0.9 → penalty removed). Reverse direction also possible.
- **Ledger/NAV effect:** changes lot value → sale cash → NAV inventory, with no posting.
- **Evidence class:** source-verified.
- **Exact fix:** use `boundedYieldHistory` (drop advisory/skipped before real) in `recordBlockYield`, or store advisories in a separate bounded field the factor never reads.
- **Positive regression:** seed `[0.1,0.9,0.9,0.9]`, `record_block_yield {yieldScore:0.5}` → factor unchanged, 4 real records retained.
- **Negative regression:** current code evicts the 0.1 real record and drops the ×0.93 term.

### F6 (Medium) — Refused fruit lots carry positive NAV

- **Where:** `harvestBlock:1017-1080` (sample lot minted with grade factor 0.65); `sellPerennialFruitLot:1179-1181` (refuses); `scoring.ts#collectRawSums:771-775`; `forcedLiquidationNav:1242`.
- **Caller chain:** harvest at factor <0.7 → `{grade:'sample', valueCents}` → sale/donation refuse → NAV still sums `valueCents`.
- **Persisted before/after:** 1 acre at clamp 0.6 → lot value `8000×0.6×80×0.65 = 249,600¢` that can only be destroyed for 2,500¢.
- **Ledger/NAV effect:** NAV overstated in both bases until disposal.
- **Evidence class:** source-verified.
- **Exact fix:** mint refused lots with `valueCents: 0` (keep grade/quantity for disclosure) or exclude `FRUIT_REFUSED_GRADES` from the NAV inventory sum in `collectRawSums` and `forcedLiquidationNav`.
- **Positive regression:** harvest at factor 0.6 → lot value 0, NAV unchanged, disposal posts 2,500¢ once.
- **Negative regression:** current NAV rises by 249,600¢/acre and falls again only on disposal.

### F7 (Medium) — Establishment uses `equipment`; removal strands the residual

- **Where:** `establishBlock:467-479` (`equipment`/cash); `removeBlock:1417-1436` (`cash`/`equipment` salvage only); compare `infrastructure-assets.ts#buildFixedStructure:798-814` (`structures`) and `ledger.ts` disposal conventions.
- **Caller chain:** establish 1 acre → equipment +2,200,000¢; 12 monthly wear events → resale 2,068,000¢; remove → equipment −2,068,000¢, cash +2,068,000¢; equipment retains 132,000¢ with no asset.
- **Persisted before/after:** after establish+wear+remove the `equipment` account holds a phantom 132,000¢.
- **Ledger/NAV effect:** NAV neutral (structure basis/write-down reverses), but no disposal loss is booked.
- **Evidence class:** source-verified.
- **Exact fix:** debit `structures` at establishment; at removal credit `structures` by `navBasisCents` and debit `losses`/`equipment_disposal_loss` for `navBasis − salvage`, with cash debited by salvage.
- **Positive regression:** establish, wear 12 months, remove → `structures`/`equipment` back to 0, 132,000¢ disposal loss posted, NAV delta 0.
- **Negative regression:** current code leaves 132,000¢ in `equipment` with no disposal line.

### F8 (Medium) — The block's NAV structure has no repair path

- **Where:** `finance/structure-wear-night.ts#structuresWearNight:15-32` (monthly 0.5 condition decrement on all structures, caller `finance-system.ts:161`); `machinery.ts#applyStructureConditionWrite:535-549`; `tools/registry/machinery-repair.ts#repair_structure:508-561` (needs `constructReady`, a completed work order and a loader binding).
- **Caller chain:** `establishBlock:480-487` creates the structure without construct fields → `repair_structure {structureId:'PERENNIAL-<id>'}` → `PRECONDITION_FAILED`. Condition falls to 94 after a year and can drop far more on storm/fire; no action raises it.
- **Persisted before/after:** condition/resale permanently written down; salvage at removal is lower.
- **Ledger/NAV effect:** permanent NAV haircut; no recovery posting.
- **Evidence class:** source-verified.
- **Exact fix:** exempt `PERENNIAL-*` structures from `structuresWearNight`, or let a paid block care action (prune) restore condition through `applyStructureConditionWrite` with a bounded once-per-season gain.
- **Positive regression:** after a storm, prune the block → condition restored, NAV back up, cost posted once.
- **Negative regression:** current repair is impossible; the loss is permanent.

### F9 (Medium) — Block harvest bypasses the frost harvest gate; the block-aware wrapper has no caller

- **Where:** `water-operations.ts#frostHarvestGateForField:810-842` (its definition is the only occurrence in `src`); `tools/registry/perennial-blocks.ts#harvest_perennial_block.invoke:390-419`; compare annual work-order harvest gating.
- **Caller chain:** agent → `harvest_perennial_block` → `harvestBlock` directly. No forecast read, no override required, no quality-risk stamp. The Night injury stamp (F11) still drags the factor, but the harvest-time gate is dead.
- **Persisted before/after:** same lot/value on a frost day as a warm day; no `frostQualityRisk` record for blocks.
- **Ledger/NAV effect:** no frost loss at sale time for blocks, while an annual stand of the same hardiness is gated.
- **Evidence class:** source-verified.
- **Exact fix:** in the harvest handler resolve `field`, call `frostHarvestGateForField(field, forecastMinC, frostOverride)` (forecast from `dailyWeather(context.seed, clock.day).tMinC`), reject `FROST_RISK` with `requiresOverride` unless an explicit `frostOverride:true` is supplied, and stamp the accepted risk in the result data.
- **Positive regression:** warm-day harvest unchanged → `OK`.
- **Negative regression:** forecast −5 °C (grape hardiness −2 °C) → current `OK`; fixed `FROST_RISK` until override.

### F10 (Medium) — The skipped-year marker has no live writer

- **Where:** `perennial-blocks.ts#recordBlockSkippedYear:854-896` (no caller); `#backfillSkippedYears:932-959` (only inside `harvestBlock:1032-1053`); committed-artifact claim `lat.md/crops.md:150` ("skipped years persist via `recordBlockSkippedYear`").
- **Caller chain:** a bearing year with no harvest and no later harvest → no marker ever. A later harvest backfills the gap, but no Night pass writes it at year close.
- **Persisted before/after:** `yieldHistory` stays empty across the skipped year; block remains a NAV asset.
- **Ledger/NAV effect:** none (no carry cost); history gap is not inspectable.
- **Evidence class:** source-verified; the doc claim is committed-artifact.
- **Exact fix:** call `recordBlockSkippedYear` from a Night/rollover pass when a bearing crop year closes with no real harvest, or from the harvest alert's enabling action; otherwise correct the doc to say "backfill on next harvest".
- **Positive regression:** bearing year skipped, advance to next year → one `{year, score:0, skipped:true}` entry, biennial mean unaffected.
- **Negative regression:** current history has no entry after the skipped year.

### F11 (Medium) — Winter injury is stamped from the first cold, not the coldest

- **Where:** `perennial-blocks.ts#blockWinterInjuryPctForCold:733-751` (line 744 returns 0 when `lastFrostInjuryYearIndex === clock.yearIndex`); `#winterInjuryStampedField:760-777`; caller `agronomy.ts:1370-1375`.
- **Caller chain:** first Night below −2 °C stamps e.g. 25% (−3 °C); a later −20 °C Night is ignored because the year already has a stamp; prune can only clear 25%.
- **Persisted before/after:** `frostInjuryPct` fixed at the first stamp for the year, understating later severe injury.
- **Ledger/NAV effect:** factor drag understated → lot value overstated.
- **Evidence class:** source-verified.
- **Exact fix:** persist the season maximum (raise the stamp when a colder Night occurs) and keep prune's rest-of-year immunity in a separate flag (e.g. `prunedSeasonStartYear`) rather than overloading `lastFrostInjuryYearIndex`.
- **Positive regression:** −3 °C then −15 °C before prune → injury reflects the coldest night: −3 °C gives deficit 1 °C × 25 = 25%, −15 °C gives deficit 13 °C × 25 = 325 → clamped to 100% (the 100% clamp is reached at 4 °C below hardiness, i.e. −6 °C; −5 °C gives 75%).
- **Negative regression:** current stamp stays at 25% after the −15 °C night.

### F12 (Medium) — `perennialBlockView.nextTool` can name a tool guaranteed to reject

- **Where:** `perennial-blocks.ts#perennialBlockView:1582-1595`; `#pruneBlock:524-526`; `#thinFruit:582-584`; `#inWindow:355-357`.
- **Caller chain:** `get_field_status`/field observation → `perennialBlockView` → `nextTool:'prune_perennial_block'` on day 100 (window 345–60 closed) → the tool returns `PRECONDITION_FAILED`.
- **Persisted before/after:** none; readout defect.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Exact fix:** gate each `nextTool` branch with `inWindow(day, start, end)`; otherwise return `end_day` or a "wait until <window>" hint.
- **Positive regression:** day 100 unpruned → `nextTool: 'end_day'`; day 350 → `prune_perennial_block`.
- **Negative regression:** current day 100 names prune, which rejects.

### F13 (Medium) — Juvenile blocks are pushed into paid, consequence-free care

- **Where:** `perennialBlockAlerts:1678-1717`; `perennialBlockFactor:1466-1515` consumed only by harvest/status; `harvestBlock` age gate 980-981.
- **Caller chain:** block established year 0 → prune and thin alerts fire although harvest cannot succeed until age 3 → 54,000¢/acre/year of care with no revenue in that year.
- **Persisted before/after:** care stamps and cash spent; no lot.
- **Ledger/NAV effect:** labor debit/cash credit; no offsetting asset or revenue.
- **Evidence class:** source-verified.
- **Exact fix:** suppress care alerts for non-bearing blocks, or state the growth rationale and make the care affect the age/health term (e.g. an establishment-care stamp that lifts the juvenile age factor).
- **Positive regression:** juvenile → no prune/thin alert; bearing → alerts.
- **Negative regression:** current juvenile block alerts immediately and the agent can pay for care with no settlement effect.

## Low

### F14 (Low) — `chillHours` is published but never consumed

- **Where:** `perennial-blocks.ts:132` (grape 700). No reader in the perennial engine, tool registry, observation or agronomy paths checked.
- **Exact fix:** consume chill in a bounded dormancy/bearing term of `perennialBlockFactor`, or remove the field from all profiles / label it advisory in `get_perennial_profiles`.
- **Positive regression:** a low-chill winter lowers the factor within the 0.6–1.2 clamp.
- **Negative regression:** current factor ignores chill entirely. Evidence: source-verified.

### F15 (Low) — Fruit lots have no cold-chain or holding seam

- **Where:** `perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS:308-312`; `crop-quality.ts#advanceStoredCropQuality:1264-1372` skips lots without `storageQuality`.
- **Exact fix:** if holding should matter, add a holding record and cooler gate at sale; otherwise keep the explicit instant-sale disclosure and do not advertise storage as useful.
- **Positive regression:** immediate sale → full book value; 30-day warm hold → lower value only if a seam is added.
- **Negative regression:** current 30-day warm hold → unchanged value. Evidence: source-verified (by design).

### F16 (Low) — Payback alert has no enabling tool; status shows only a count

- **Where:** `observe-alerts.ts#perennialPaybackAlerts`; `tools/registry/perennial-blocks.ts#get_perennial_status:693-704`.
- **Exact fix:** set `enablingTool:'get_perennial_status'` on the payback alert and include alert rows (id, window, severity, enabling tool) in `get_perennial_status`. Reframe the grape payback condition as multi-year or silence it once a block is established and bearing, since `realizable 640,000¢/acre < establishment 2,200,000¢/acre` makes it permanent noise.
- **Positive regression:** alert resolves through `enablingToolCoverageReport`; status lists `perennial:prune:F-V`.
- **Negative regression:** current alert has no tool and status hides ids. Evidence: source-verified/committed-artifact.

### F17 (Low) — Field-status quality factor uses a different seed than settlement

- **Where:** `perennial-blocks.ts#perennialQualityFactorForField:1611-1618` (default `'farmbench'`); `tools/registry/observability.ts:578-582` (no seed); `harvestBlock:1004` uses `context.seed`.
- **Exact fix:** thread the session seed into the observability call or label the read `advisory-estimate`.
- **Positive regression:** seed 7 run → status factor equals harvest factor before other terms.
- **Negative regression:** current readout uses `'farmbench'` regardless of seed. Evidence: source-verified.

### F18 (Low) — Crop-sale redirect never names the real fruit outlet

- **Where:** `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor:22-56`; correct outlet only in `harvestBlock:1106`.
- **Exact fix:** special-case `isPerennialCropId(product)` to return `['sell_perennial_fruit']`.
- **Positive regression:** `sell_product {product:'grape'}` redirect names the outlet that settles the lot.
- **Negative regression:** current redirect names `sell_spot`/`sell_direct`, which reject an unquoted lot. Evidence: source-verified.

### F19 (Low) — The biennial proxy penalizes monotone improvement

- **Where:** `perennial-blocks.ts#perennialBlockFactor:1497-1505` (`last > mean`).
- **Exact fix:** require an alternation signal (e.g. the previous real entry below the mean of earlier entries) before applying the ×0.93 term.
- **Positive regression:** increasing history `[0.3,0.5,0.7]` → no biennial penalty.
- **Negative regression:** current `[0.3,0.5,0.7]` → ×0.93. Evidence: source-verified.

## Verification status

No finding was runtime-probed. All fixes are source-symbol level and paired with positive/negative regressions; see `verification.md` for the source check list, the explicit non-re-probed statement and the replay/year-boundary assertions.
