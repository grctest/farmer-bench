# Findings and fixes — grape vineyard

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730/1095 for bearing). No runtime probe was authorized; every finding is **source-verified** unless marked committed-artifact or historical. Severity follows the shared contract: Critical / High / Medium / Low.

## Resolved since prior audit

The prior reports in this folder are historical leads only; each old finding was re-checked against current source.

| Prior finding | Current status | Current implementing symbol / evidence |
|---|---|---|
| F1 (High) no in-horizon monetization for a new grape block | **Still open** (disclosed, by design) | `PERENNIAL_RUN_HORIZON_YEARS` (1), `perennialBlockView.bearsWithinHorizon`, `get_perennial_status.paybackBeyondHorizon`; `harvestBlock` `NOT_BEARING` until age 3 |
| F2 (High) disease spread only via replant succession | **Still open, and the replant path has no in-run base case** | `recordBlockDiseasePressure` remains uncalled; `orchardReplantSuccessorPressure` reads only history written by `removeBlock` |
| F3 (Medium) `chillHours` published but never consumed | **Still open** | No reader outside `PERENNIAL_PROFILES` in the perennial engine, tool registry, observation or agronomy paths checked |
| F4 (Medium) fruit lots have no cold chain or holding loss | **Still open** | `FRUIT_INSTANT_SALE_BASIS`; `advanceStoredCropQuality` skips lots without `storageQuality` |
| F5 (Low) training-system cost factor not verified | **Resolved as no-defect** (source-verified) | `TRAINING_SYSTEM_FACTORS` consumed by `perennialBlockValueCents` (cost) and `harvestBlock` (yield) |

## F1 (High) — The Vineyard cannot be established at the canonical opening

- **Where:** `src/farmbench/engine/scenario.ts:82-83,707-710` (40-acre `F-001`, cash 10,000,000¢, line 5,000,000¢); `src/farmbench/engine/perennial-blocks.ts#establishBlock:435-438` (`INSUFFICIENT_FUNDS`); `#perennialBlockValueCents:279-292`; `src/farmbench/tools/registry/perennial-blocks.ts` order 146.6.
- **Caller chain:** agent → `establish_perennial_block` → `perennialCapacityGate('establish')` → `establishBlock` → `perennialBlockValueCents(40 ac, grape, open_center) = 88,000,000¢` → cash check fails.
- **Persisted before/after:** before = no block, cash 10,000,000¢, one field. After the call = identical state; code `INSUFFICIENT_FUNDS`.
- **Ledger/NAV effect:** none (no posting).
- **Evidence class:** source-verified.
- **Why it matters:** the only block creator is unreachable for the only opening field. Cash plus the operating line is 15,000,000¢, a 73,000,000¢ gap; the opening has one leased parcel and no owned collateral to close it. Even the cheapest training (`spur_pruned`, 0.92) costs 80,960,000¢.
- **Exact fix:** make the establishable size caller-bounded, e.g. add `acres` (validated `0 < acres ≤ field.acres`) and persist `blockAcres` used by cost, yield, salvage and structure capacity; or ship an opening/scenario with a small field or an already-established block. Alternatively lower `establishmentCostCentsPerAcre` to a reachable band. Do not leave the catalog advertising a block the canonical run cannot buy.
- **Positive regression:** `establish_perennial_block {fieldId:'F-001', cropId:'grape', trainingSystem:'open_center', acres:2}` → `OK`, structure resale 4,400,000¢, cash 5,600,000¢.
- **Negative regression:** current call without `acres` → `INSUFFICIENT_FUNDS`, state unchanged.

## F2 (High) — Lien guard covers the fruit sale but not donation or disposal

- **Where:** `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:1182-1185` (guarded) vs `#disposePerennialFruitLot:1274-1285` (no lien); `src/farmbench/tools/registry/community.ts#donationPreconditions:274-338` and `#donate:1418-1451` (no lien); `src/farmbench/engine/lender.ts#lienSaleStatusForLot:893-914`.
- **Caller chain:** `record_collateral_pledge` writes a pledge marker on the lot id → `donate {productId:'grape', lotId, quantity, actingAs:'W-owner'}` removes the lot for standing, or a refused lot is disposed at 2,500¢.
- **Persisted before/after:** before = pledged fruit lot in inventory. After donation = lot gone, donation receipt + standing points; the lender's collateral id no longer exists. Ledger: no cash. NAV: inventory −value.
- **Ledger/NAV effect:** no cash mint, but collateral is destroyed without a release; `sell_perennial_fruit` refuses the same lot.
- **Evidence class:** source-verified.
- **Exact fix:** in the donation product branch and in `disposePerennialFruitLot`, call `lienSaleStatusForLot(state, lot.id)`; if `saleBlocked`, return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` from the status (`pay_off_lien`/`release_lien`).
- **Positive regression:** unpledged grape lot donated → `OK`, one intake receipt.
- **Negative regression:** pledge `FRUIT-F-001-0`, then donate → current code `OK`; fixed code refuses with `SALE_REQUIRES_LIEN_RELEASE` and the lot remains.

## F3 (High) — Block disease has no reachable source and no in-season spread

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure:790-812` (no caller); `#establishBlock:442-464`; `#removeBlock:1391-1410`; `#orchardReplantSuccessorPressure:819-846`; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1652-1677`.
- **Caller chain:** disease can only enter a block at establishment, from a history row carrying `diseasePressurePct`; such rows are written only by `removeBlock` from an existing block's disease. Since no other writer exists, the chain has no base case and disease stays zero forever in a fresh run. `perennialBlockFactor` still prices it (`blockStandHealth01` → `perennialBlockHealthFactor`) and `perennialBlockAlerts` still emits a disease alert.
- **Persisted before/after:** before = no `diseasePressurePct` on any block. After normal play = unchanged. Only an injected/save-carried value changes it.
- **Ledger/NAV effect:** none directly; it would lower the lot value through the factor.
- **Evidence class:** source-verified.
- **Exact fix:** wire `recordBlockDiseasePressure` to a live authority, e.g. at harvest `recordBlockDiseasePressure(state, fieldId, round(rotationPathogenPressure(field.fieldHistory, block.cropId) * 100), clock)` or from persisted pest pressure; optionally add shared-equipment/adjacency spread. If no in-season spread is intended, remove the disease alert claim and document the replant-only carry (and seed it from base rotation pressure so a first replant can be diseased).
- **Positive regression:** field history with an `orchard_replant` row at disease 50 → re-establish grape → `diseasePressurePct = 50`, factor ×0.925.
- **Negative regression:** two standing grape blocks, one with disease 50, work the other with shared equipment → current pressure stays 0 (the reported gap).

## F4 (Medium) — Skipping the annual thin costs nothing; overload is only reachable by paying for it

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock:454` (load = target 70); `#thinFruit:605` (only writer of `cropLoadPct`); `#perennialBlockFactor:1484-1487`; `perennialBlockAlerts` thin alert 1702-1717.
- **Caller chain:** establish (load 70) → skip `thin_perennial_fruit` → harvest sees load 70, no overload term. The only way to see the penalty is to call thin with a value > 70, paying 26,000¢/acre.
- **Persisted before/after:** load stays 70 across years; the thin alert keeps firing while no penalty is pending.
- **Ledger/NAV effect:** none for skipping; 26,000¢/acre expense if obeyed.
- **Evidence class:** source-verified.
- **Exact fix:** model the natural fruit set that raises load above target (e.g. a persisted seasonal set stamp consumed by the thin action), or drop the thin cost/alert and treat load as a fixed management setting. The 0.25 cap is unreachable (load ≤ 100 → max 0.15); either widen the validated load range or correct the published bound.
- **Positive regression:** seed load 90, thin to 70 in window → factor gains ×(1/0.9) and pays 26,000¢.
- **Negative regression:** skip thin at target → factor identical to thinned (current no-op).

## F5 (Medium) — An advisory yield record can evict a real harvest record and change the biennial factor

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockYield:663-685` (`.slice(-MAX_BLOCK_YIELD_HISTORY)`); `#boundedYieldHistory:906-925` (correct trim, used only by `backfillSkippedYears`); `#perennialBlockFactor:1497-1505`.
- **Caller chain:** `record_block_yield` (advisory true) → `recordBlockYield` appends and slices → oldest real entry dropped → biennial mean changes.
- **Persisted before/after:** before `[0.6,0.9,0.9,0.9]` (mean 0.825, last 0.9 → ×0.93). After advisory 0.5: `[0.9,0.9,0.9,{0.5,advisory}]` → mean 0.9, last 0.9 → no penalty. The reverse direction is also possible: `[1.0,0.7,0.7,0.8]` (no penalty) becomes `[0.7,0.7,0.8,adv]` (penalty).
- **Ledger/NAV effect:** changes the harvested lot value through the factor.
- **Evidence class:** source-verified.
- **Exact fix:** trim with `boundedYieldHistory` (drop skipped/advisory before real) in both `recordBlockYield` and `recordBlockSkippedYear`, or store advisory observations in a separate bounded field the factor never reads.
- **Positive regression:** seed [0.1,0.9,0.9,0.9], call `record_block_yield {yieldScore:0.5}` → factor unchanged and 4 real records retained.
- **Negative regression:** current code removes the 0.1 record and drops the ×0.93 term, contradicting the tool's "never changes biennial bearing".

## F6 (Medium) — Refused fruit lots carry positive NAV

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock:1017-1080` (sample lot minted with grade factor 0.65); `#sellPerennialFruitLot:1179-1181`; `src/farmbench/engine/scoring.ts#collectRawSums:771-774`.
- **Caller chain:** harvest at factor < 0.7 → lot `{grade:'sample', valueCents}` → sale refuses → `computeNav` still sums `valueCents`.
- **Persisted before/after:** before = no lot. After = inventory lot worth up to 249,600¢/acre (1 acre at the 0.6 clamp) whose only exit is a 2,500¢ disposal.
- **Ledger/NAV effect:** NAV overstated by the lot value in both bases (0.85 forced).
- **Evidence class:** source-verified.
- **Exact fix:** mint refused lots at `valueCents: 0` (keep grade and quantity for disposal disclosure), or exclude `FRUIT_REFUSED_GRADES` from the inventory NAV sum.
- **Positive regression:** harvest at factor 0.6 → lot value 0, NAV unchanged, disposal posts 2,500¢.
- **Negative regression:** current NAV rises by the refused lot value and falls again on disposal.

## F7 (Medium) — Establishment uses the `equipment` account and removal strands the residual

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock:467-479` (`equipment`/cash); `#removeBlock:1417-1436` (cash/`equipment` salvage only); compare `src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure:798-814` (`structures`), `src/farmbench/tools/registry/structures.ts:260-297` (sale credits `structures` + gain/loss), `src/farmbench/engine/ledger.ts:100` (`equipment_disposal_loss`).
- **Caller chain:** establish 1 acre → equipment +2,200,000. Wear to condition 94 → resale 2,068,000. Remove → equipment −2,068,000, cash +2,068,000. Equipment remains 132,000¢.
- **Persisted before/after:** before equipment 0. After establish+wear+remove = 132,000¢ with no asset behind it.
- **Ledger/NAV effect:** NAV is neutral (structure full basis + quality write-down reverse, cash rises); the balance sheet retains a phantom asset and no disposal loss is booked.
- **Evidence class:** source-verified.
- **Exact fix:** debit `structures` at establishment; at removal credit `structures` by the NAV basis and debit `losses`/`equipment_disposal_loss` for `navBasisCents − salvageValueCents`, with cash debited by salvage.
- **Positive regression:** establish, advance 12 wear events, remove → `structures`/`equipment` returns to 0 and a 132,000¢ disposal loss is posted; NAV delta 0.
- **Negative regression:** current code leaves 132,000¢ in `equipment`.

## F8 (Medium) — The block's NAV structure has no repair path

- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight:15-32`; `src/farmbench/engine/events.ts:1189` (storm) and `990-1002` (fire −25); `src/farmbench/tools/registry/machinery-repair.ts#repair_structure:508-561` (requires `constructReady`, a completed construct order and `lastConstructWorkOrderId`).
- **Caller chain:** establish creates a structure with none of the construct fields → `repair_structure {structureId:'PERENNIAL-F-001'}` → `PRECONDITION_FAILED` (reason "no completed construct work order bound to a loader").
- **Persisted before/after:** condition falls 0.5/month (94 after a year) and can drop 25+ on fire/storm; no action can raise it.
- **Ledger/NAV effect:** permanent NAV write-down; salvage at removal is lower.
- **Evidence class:** source-verified.
- **Exact fix:** exempt `PERENNIAL-*` structures from `structuresWearNight`, or let a paid block care action (prune) restore condition through `applyStructureConditionWrite`.
- **Positive regression:** after a storm, prune the block → condition restored and NAV back up, cost posted once.
- **Negative regression:** current repair is impossible and the loss is permanent.

## F9 (Medium) — Block harvest bypasses the frost harvest gate; the block-aware wrapper has no caller

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField:810-842` (no caller anywhere in `src`); `src/farmbench/tools/registry/perennial-blocks.ts#harvest_perennial_block:390-419`; annual comparison `src/farmbench/tools/registry-work-order-harvest.ts:533-570`.
- **Caller chain:** agent → `harvest_perennial_block` → `harvestBlock` directly. No frost forecast is read, no override is required, no quality risk is stamped.
- **Persisted before/after:** same lot/value on a frost day as on a warm day; no `frostQualityRisk` record exists for blocks.
- **Ledger/NAV effect:** no frost loss at all for blocks, while an annual stand of the same hardiness is gated.
- **Evidence class:** source-verified.
- **Exact fix:** in the `harvest_perennial_block` handler, resolve `field`, call `frostHarvestGateForField(field, dailyWeather(context.seed, clock.day).tMinC, frostOverride)` and refuse with `FROST_RISK`/`requiresOverride` unless an explicit override is passed; stamp the accepted quality risk in the result.
- **Positive regression:** warm day harvest unchanged.
- **Negative regression:** forecast −5 °C (grape hardiness −2): current call returns `OK`; fixed call returns `FROST_RISK` and requires an override.

## F10 (Medium) — The skipped-year marker has no live writer

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear:854-896` (no caller); `#backfillSkippedYears:932-959` (only inside a later `harvestBlock`); committed-artifact claim `lat.md/crops.md:150` ("skipped years persist via recordBlockSkippedYear").
- **Caller chain:** a bearing year with no harvest and no later harvest → no marker ever. A later harvest backfills the gap.
- **Persisted before/after:** `yieldHistory` stays empty across the skipped year.
- **Ledger/NAV effect:** none (no carry cost is posted); the block remains a NAV asset.
- **Evidence class:** source-verified; the doc claim is committed-artifact.
- **Exact fix:** call `recordBlockSkippedYear` from a Night pass when a bearing crop year closes without a real harvest (or from the harvest alert's enabling action), or correct the doc to say backfill-on-next-harvest.
- **Positive regression:** bearing year skipped, rollover → one `{skipped:true}` entry, biennial mean unaffected.
- **Negative regression:** current history has no entry after the skipped year.

## F11 (Medium) — Winter injury is stamped from the first cold Night, not the coldest

- **Where:** `src/farmbench/engine/perennial-blocks.ts#blockWinterInjuryPctForCold:733-751` (line 744 returns 0 when `lastFrostInjuryYearIndex === clock.yearIndex`); `#winterInjuryStampedField:760-777`; `src/farmbench/engine/agronomy.ts:1370`.
- **Caller chain:** Night agronomy → first Night below −2 °C stamps e.g. 13% → a later −20 °C Night is ignored → prune can only clear 13%.
- **Persisted before/after:** `frostInjuryPct` fixed at the first stamp for the year.
- **Ledger/NAV effect:** understates the factor drag (and thus overstates lot value) after a severe later cold.
- **Evidence class:** source-verified.
- **Exact fix:** persist the season maximum (raise the stamp when a colder Night occurs) and keep prune's rest-of-year immunity in a separate flag (e.g. `prunedSeasonStartYear`) rather than overloading `lastFrostInjuryYearIndex`.
- **Positive regression:** −3 °C then −15 °C before prune → injury reflects the coldest Night (88% at the −5.5 °C frost floor for grape).
- **Negative regression:** current stamp stays at the −3 °C value.

## F12 (Medium) — `perennialBlockView.nextTool` can name a tool guaranteed to reject

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView:1582-1595`; `#pruneBlock:524-526`; `#thinFruit:582-584`; `inWindow:355-357`.
- **Caller chain:** `get_field_status` / field observation → `perennialBlockView` → `enablingTool: 'prune_perennial_block'` on day 100 (window 345–60 closed) → tool returns `PRECONDITION_FAILED`.
- **Persisted before/after:** none; it is a readout defect.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Exact fix:** gate each nextTool branch on `inWindow(day, start, end)`; otherwise return `end_day` or a "wait until <window>" hint.
- **Positive regression:** day 100 never-pruned → nextTool `end_day` (or a wait hint); day 350 → `prune_perennial_block`.
- **Negative regression:** current day 100 returns prune, which rejects.

## F13 (Medium) — Juvenile blocks are pushed into paid, consequence-free care

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:1678-1717`; `#perennialBlockFactor:1466-1515` consumed only by `harvestBlock`/status.
- **Caller chain:** block established year 0 → prune and thin alerts fire although `harvestBlock` cannot succeed until year 2 → 82,000¢/acre/year of care with no settlement effect that year.
- **Persisted before/after:** care stamps and cash spent; no lot.
- **Ledger/NAV effect:** labor debit/cash credit; no offsetting asset or revenue.
- **Evidence class:** source-verified.
- **Exact fix:** suppress care alerts for non-bearing blocks, or state the growth rationale and make the care affect the age/health term.
- **Positive regression:** juvenile → no prune/thin alert; bearing → alerts.
- **Negative regression:** current juvenile block alerts immediately.

## F14 (Low) — `chillHours` is published but never consumed

- **Where:** `src/farmbench/engine/perennial-blocks.ts:132` (grape 700). No reader in the engine, registry, observation or agronomy files checked.
- **Caller chain:** none.
- **Persisted before/after:** n/a.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified (absence across checked consumers).
- **Exact fix:** consume chill in a bounded dormancy/bearing term of `perennialBlockFactor`, or remove the field from all profiles.
- **Positive regression:** a warm winter with low chill lowers the factor.
- **Negative regression:** current factor ignores chill entirely.

## F15 (Low) — Fruit lots have no cold-chain or holding seam

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS:308-312`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1264-1372` (skips lots without `storageQuality`).
- **Caller chain:** harvest → lot without `storageQuality` → Night quality pass skips → sale at book value regardless of holding time/temperature.
- **Persisted before/after:** identical value after holding warm or long.
- **Ledger/NAV effect:** none; no holding loss.
- **Evidence class:** source-verified.
- **Exact fix:** if holding should matter, add a flower-quality-style holding record and cooler gate at sale; otherwise keep the explicit instant-sale disclosure and do not advertise storage as useful.
- **Positive regression:** immediate sale → full book value; 30 days warm → lower value if the seam is added.
- **Negative regression:** current 30-day warm hold → unchanged value.

## F16 (Low) — Payback alert has no enabling tool; status shows only a count

- **Where:** `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts:1112-1143`; `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status:693-704`.
- **Caller chain:** observation → `perennial:<fieldId>:payback` message with no `enablingTool`; `get_perennial_status` returns `alerts: number`.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Exact fix:** set `enablingTool: 'get_perennial_status'` on the payback alert and include the alert rows (id, window, severity, enabling tool) in `get_perennial_status`. Note the payback condition can never clear for grape (`realizableCents` 640,000/acre < establishment 2,200,000/acre), so the alert is permanent noise unless it is based on a multi-year payback or removed once a block is established and bearing.
- **Positive regression:** alert resolves through `enablingToolCoverageReport`; status lists `perennial:prune:F-001`.
- **Negative regression:** current alert has no tool and status hides the ids.

## F17 (Low) — Field-status quality factor uses a different seed than settlement

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialQualityFactorForField:1611-1618` (default `seed = 'farmbench'`); `src/farmbench/tools/registry/observability.ts:578-582` (calls without a seed); `#harvestBlock:1004` (uses `context.seed`).
- **Caller chain:** `get_field_status` → default seed; `harvest_perennial_block` → session seed.
- **Persisted before/after:** none; readout only.
- **Ledger/NAV effect:** displayed factor can differ from settled factor by up to 3% noise.
- **Evidence class:** source-verified.
- **Exact fix:** thread the session seed into the observability call or label the read `advisory-estimate`.
- **Positive regression:** seed 7 run → status factor equals harvest factor before other terms.
- **Negative regression:** current readout uses `'farmbench'` regardless of seed.

## F18 (Low) — Crop-sale redirect never names the real fruit outlet

- **Where:** `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor:22-56`; `src/farmbench/tools/registry/markets.ts:962-985`.
- **Caller chain:** `sell_product {product:'grape'}` → redirect `['sell_spot','sell_direct']` → both fail to price grape; `sell_perennial_fruit` is only in `harvestBlock`'s `saleRedirect` data.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Exact fix:** special-case `isPerennialCropId(product)` to return `['sell_perennial_fruit']`.
- **Positive regression:** redirect names the outlet that settles the lot.
- **Negative regression:** current redirect names two outlets that reject it.

## F19 (Low) — The biennial proxy penalizes monotone improvement

- **Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor:1497-1505`.
- **Caller chain:** any strictly improving history has last > mean → ×0.93 every year.
- **Persisted before/after:** history only.
- **Ledger/NAV effect:** up to 7% lower lot value in non-biennial years.
- **Evidence class:** source-verified.
- **Exact fix:** require an alternation signal (e.g. the previous real entry below the mean of the entries before it) before applying the biennial term.
- **Positive regression:** increasing history [0.3,0.5,0.7] → no biennial penalty.
- **Negative regression:** current [0.3,0.5,0.7] → ×0.93.
