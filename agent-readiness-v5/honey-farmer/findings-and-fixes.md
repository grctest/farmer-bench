# Findings and fixes — honey farmer (v5)

Severity-ranked, exact source/symbol fixes only; nothing in this document was implemented. Status is relative to v4 after W1–W4. Evidence is labeled **runtime-probed**, **source-verified**, or **test-read**.

Open severity counts: **4 Critical, 10 High, 9 Medium, 3 Low**. Prior fixed items are credited after the open list.

## Critical

### HF-20 — NEW — Critical — Neighbour trading bypasses all honey sale gates

**Lat:** [[compliance-trade#Compliance and trade integrity#Food safety]], [[marketing-channels#Marketing channels#Direct channels]], [[enterprise-economics#Enterprise economics#Apiary quality]].

**Evidence.** Runtime-probed: `sell_product` rejected 3 lb with `HONEY_WITHDRAWAL_ACTIVE`; `trade_with_neighbour` then sold the same lot for 1,506¢ during the active withdrawal. `src/farmbench/tools/registry/community.ts:136` accepts any catalog product and at `:229`–`:278` decrements inventory/posts cash without calling `apiarySaleBlocked` (`registry-livestock-sales.ts:575`), `buyerChannelGate` (`:634`), residue testing (`:362`), traceability (`food-safety.ts:182`), grade, or oversupply settlement. Source-verified that the bypass also avoids the livestock-domain gate.

**Impact.** Unsafe or untraceable honey can be sold during withdrawal, below grade, above channel capacity, or without carryover discount. This is a direct food-safety and scoring-integrity escape.

**Exact fix.** In `src/farmbench/tools/registry/community.ts#tradeWithNeighbour`, route product sells through the same authoritative sale service as `sellLivestockProduct`; do not duplicate settlement. Require integer product units and apply lot hold, traceability, residue test, buyer standing/cap, grade, and oversupply terms. Add a regression that treats and holds one colony, then verifies every sale outlet rejects the affected lot.

### HF-21 — NEW — Critical — Harvest caller arguments can upgrade honey quality

**Lat:** [[enterprise-economics#Enterprise economics#Apiary quality]], [[compliance-trade#Compliance and trade integrity#Food safety]].

**Evidence.** Runtime-probed focused case: colony state was `processing`, smoke taint 100%, purity 80. `manage_bees harvest` accepted `moisturePct:0`, `floralPurityPct:100`, `smokeTaintPct:0`, `crystallized:false`, `tempC:15`, `humidityPct:50`, `days:0` and minted a **grade-A 1 lb lot worth 500¢**, while rewriting colony quality fields. The source is `src/farmbench/tools/livestock/registry-apiary-harvest.ts:168`–`:233`. In contrast, `manageBeesGrade` at `registry-livestock-bees-actions.ts:1166` rejects caller quality labels.

**Impact.** An agent can mint premium honey from condemned state, bypassing the state-derived quality model and undermining sale integrity.

**Exact fix.** Remove all caller quality/storage assumptions from `harvestApiaryHoney`; derive them only from persisted colony/lot evidence. If measurements are required, add a paid sampling operation that writes measured evidence, never caller-supplied grade inputs. Add a regression starting from smoke-tainted/residue state and asserting the caller cannot raise grade.

### HF-25 — NEW — Critical — Same-day hive moves create duplicate notice IDs and crash

**Lat:** [[invariants#Invariants#Invariant hub]], [[tool-plumbing#Tool plumbing#Apiary upkeep]].

**Evidence.** Runtime-probed: two moves for B-001 on day 2 created duplicate `NOTICE-HIVE-MOVE-B-001-0-2`; the next tick threw `TypeError: state contains duplicate notice IDs`. `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:252` builds the id from colony/year/day only at `:262`. `src/farmbench/engine/state/invariants.ts:789` enforces notice uniqueness.

**Impact.** A legal pair of move actions hard-stops the run.

**Exact fix.** Wrap the base id with `uniqueNoticeId(base, notices)` from `src/farmbench/core/ids.ts`, matching the input-order fix. Add a same-colony, same-day two-move regression through the dispatcher and next Night tick.

### HF-26 — NEW — Critical — Post-loss establishment duplicates colony IDs and crashes

**Lat:** [[invariants#Invariants#Livestock and community]], [[livestock#Livestock and apiary#Apiary]].

**Evidence.** Runtime-probed synthetic public-API boundary: retain only B-002 after simulated loss, call `establish`, receive OK with a second B-002, then next tick throws `state contains duplicate apiary colony IDs`. `src/farmbench/tools/livestock/registry-livestock-bees.ts:115` and `registry-livestock-bees-actions.ts:928` both use `state.apiary.length + 1`. Uniqueness is enforced at `src/farmbench/engine/state/invariants.ts:816`.

**Impact.** Winter loss makes later establishment/split unsafe; multi-year continuation can hard-crash.

**Exact fix.** Use `nextSequenceNumber`/canonical sequence IDs, or compute the next id from the maximum existing numeric suffix rather than array length. Add a dispatcher regression that removes a non-tail colony, establishes a new one, and advances a tick.

## High

### HF-1 — PARTIAL — High — Provider schema does not describe the action surface

**Lat:** [[tool-domains#Tool domains#Schema fallbacks]], [[tool-domains#Tool domains#Bee and apiary actions]], [[tools#Agent tools#Tool registry]].

**Evidence.** Runtime-probed exported schema: exactly one `manage_bees`, but `action` is only `{type:'string'}` and properties are a broad generic union. `src/farmbench/tools/livestock/apiary.ts:38` omits water, reposition, grade, extraction, storage, forage, standing, `plan_move`, `stand_upkeep`, and aliases. `fallbackArgKeysFor` merges common keys at `src/farmbench/tools/input-schema-fallbacks.ts:471`; it does not express per-action requirements.

**Impact.** Native agents cannot discover valid action/argument combinations or mutating versus read-only semantics.

**Exact fix.** Replace the generated `manage_bees` schema with a hand-written discriminated `oneOf` over all actions and aliases; declare required arguments, numeric bounds, phase constraints, and read-only actions. Enumerate the same routes in the description. Add a schema parity test against the dispatcher table.

### HF-6 — PARTIAL — High — Pollination delivery and booking economics are unreliable

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[crops#Crops and soil#Crop development]], [[events-markets#Markets and risks#Markets and prices]].

**Evidence.** Runtime-probed canola offer `POLL-0-F-001-128-159` settled booking-only with no flowering overlap even though the field was mature. `src/farmbench/tools/livestock/registry-apiary-contracts.ts:92` projects future bloom from one day's GDD. The no-field fallback at `:157` has no customer/field yet pays 25% at Night. `src/farmbench/engine/specialty-contracts.ts:103` counts every settled contract, including booking-only, as delivered standing.

**Impact.** Real service can be missed; a no-customer fallback can print money and improve buyer terms; pollination is not a dependable apiary revenue line.

**Exact fix.** In `pollinationOffers`, simulate the stand through the same seasonal/field weather and `quarterlyCropGdd` path as agronomy, or use `predictedFloweringDayFor` with `stageForGdd` thresholds. Remove the no-field fallback or require a named grower/field/reservation. In `derivedApiaryBuyerStanding`, count only `pollinationDelivered === true` as delivered and treat expired non-delivery as missed/neutral. Add a public-dispatcher canola delivery regression.

### HF-8 — PARTIAL — High — Extraction is destructive and grade/forage are unmarked reads

**Lat:** [[enterprise-economics#Enterprise economics#Apiary quality]], [[tool-domains#Tool domains#Bee and apiary actions]].

**Evidence.** Runtime-probed `extraction {quantityKg:1}` removed 1 kg, charged 1,800¢, and minted no lot; it ignored capacity. Source: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1207`–`:1287`. `manageBeesGrade` (`:1166`) and `manageBeesForage` (`:1291`) return unchanged state but are not marked read-only.

**Impact.** Product and labor can be lost without inventory; agents cannot distinguish reads from mutations.

**Exact fix.** Either remove mutating `extraction` and make `extraction_plan` a read-only quote, or route extraction through the harvest lot-minting pipeline with capacity, grade, lineage, and ledger settlement. Mark grade/forage read-only in the discriminated schema.

### HF-9 — PARTIAL — High — Oversupply discount is dead and carryover is caller-controlled

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[enterprise-economics#Enterprise economics#Apiary quality]], [[finance-night#Night finance internals#Night finance internals]].

**Evidence.** Runtime-probed storage with an 11 lb lot and caller `unsoldLb:1000` charged 3,000¢ and persisted no oversupply fields. `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:278` trusts caller quantity/price/weeks. `withHoneyOversupplyOnLot` at `src/farmbench/engine/specialty-contracts.ts:51` has no production caller; normal `sellLivestockProduct` never applies `honeyOversupplyDiscountForSale`. There is no automatic weekly carryover Night pass.

**Impact.** The advertised 25% oversupply discount and storage economics do not govern real honey cash.

**Exact fix.** Derive unsold quantity from positive honey inventory, persist oversupply terms on the lot, accrue carryover at Night from real storage time, and apply the persisted discount pro rata on every honey sale. Remove caller price/quantity assumptions.

### HF-15 — PARTIAL — High — Seed-1 apiary-only years are unprofitable

**Lat:** [[scoring#Scoring and benchmark#NAV and outcomes]], [[enterprise-economics#Enterprise economics#Apiary quality]], [[validity-evidence#Validity evidence#Baselines]].

**Evidence.** Runtime-probed 1,460-tick years: no-contract NAV profit −3,279,284¢ and ledger net −891,326¢; fallback booking NAV profit −3,519,166¢ and ledger net −1,131,169¢. Direct apiary income before fixed costs/fines was approximately −37,090¢ and −29,444¢. All harvested lots were `processing`. The run retained canonical non-apiary assets/lease, but the ledger independently confirms direct apiary costs exceeded honey/booking income.

**Impact.** The narrow strategy cannot currently turn a profit on the required fixed seed.

**Exact fix.** First close the local revenue defects (HF-17, HF-20, HF-21, HF-23, HF-24, HF-9). Then publish a sanctioned apiary-only reference driver that explicitly divests or allocates the starting layer flock, fleet, structures, and lease. Use external agronomic/economic data for yield, replacement cost, fixed-cost allocation, and a profit band; do not invent a local constant.

### HF-17 — still-open — High — Honey grade is applied twice

**Lat:** [[enterprise-economics#Enterprise economics#Apiary quality]], [[events-markets#Markets and risks#Markets and prices]].

**Evidence.** Harvest applies `lotGradeMultiplier` at `src/farmbench/tools/livestock/registry-apiary-harvest.ts:234`. Sale applies colony grade (`registry-livestock-sales.ts:149`), lot grade (`:323`), buyer standing (`:634`), then clamps the product factor to 0.25 at `:338`. Runtime processing lot: 11 lb booked at 2,200¢; 10 lb sale returned 1,275¢ against 2,000¢ book value.

**Impact.** Processing honey is over-discounted and sale revenue disagrees with inventory value.

**Exact fix.** Use one owner of grade: either sell the lot's settled value pro rata and drop honey grade multipliers at sale, or store base value at harvest and apply exactly one grade factor at sale. Keep buyer standing/friction separate. Add `revenueCents ≈ lot.valueCents` modulo friction.

### HF-22 — NEW — High — Normal honey sale is unavailable on a true apiary-only state

**Lat:** [[state-model#State model#Active domains]], [[tools#Agent tools#Tool registry]], [[tool-catalog#Tool catalog#Field and animals]].

**Evidence.** `sell_product` is in `LIVESTOCK_ONLY_TOOLS` at `src/farmbench/tools/registry.ts:467`; `availableToolsForState` requires livestock at `:496`. `activeDomains` sets livestock only for `state.livestock.length > 0` (`active-domains.ts:13`). Runtime synthetic public-API probe with `livestock:[]` and a live apiary could not see or invoke `sell_product` (`PHASE_NOT_ALLOWED`). Canonical opening masks this with a zero-head layer record after divestment.

**Impact.** Honey-only operation silently depends on a poultry herd record for its normal cash outlet.

**Exact fix.** Gate `sell_product` by mapped source domain, not the generic livestock domain; honey should require `apiary`. Alternatively expose a dedicated `sell_honey` tool. Add an apiary-only availability/invocation regression with no herd records.

### HF-23 — NEW — High — Harvested honey is untraceable and draws foreign-matter fines

**Lat:** [[compliance-trade#Compliance and trade integrity#Food safety]], [[tool-plumbing#Tool plumbing#Bees and apiary]].

**Evidence.** `src/farmbench/tools/livestock/registry-apiary-harvest.ts:317` creates lots without origin/harvest-report/processed-source fields. `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:182`) therefore returns false. Runtime sale data repeatedly reported `UNTRACEABLE`; full-year foreign-matter fines were 130,000¢ and 377,500¢. Untraceable risk is 20% at `food-safety.ts:95`.

**Impact.** Every honey sale carries avoidable rejection/fine risk and lacks defensible lineage.

**Exact fix.** Add a lot lineage object with source colony ids, extraction tick, apiary chain/audit ids, grade evidence, and storage events. Teach `traceabilityComplete` to recognize apiary lineage. Add a clean-honey sale regression asserting `traceabilityLotId(lot) === lot.id` and zero untraceable foreign-matter risk.

### HF-24 — NEW — High — Smoke and floral purity lock honey into processing grade

**Lat:** [[weather#Weather and climate#Daily weather]], [[enterprise-economics#Enterprise economics#Apiary quality]], [[livestock#Livestock and apiary#Apiary]].

**Evidence.** `src/farmbench/engine/bees-winter-storage.ts:115` initializes floral purity once and retains it; a colony first ticked outside bloom stays at 80. `smokeTaintPct` only accumulates at `:87` and never decays/resets per flow. Storage climate is a colony-wide rolling average. Runtime full-year: all colonies reached smoke 100%, purity 80, `processing`.

**Impact.** One early dearth/smoke period permanently poisons later honey; storage advice cannot recover grade.

**Exact fix.** Track nectar-flow/harvest-lot quality rather than one lifetime colony scalar; update purity with bloom/forage evidence; apply bounded smoke decay/reset after extraction; store climate on the lot. Add clean-after-smoke and bloom-after-dearth regressions.

### HF-28 — NEW — High — Contracted hives are excluded from their own crop benefit; strength/acreage are ignored

**Lat:** [[crops#Crops and soil#Crop development]], [[livestock#Livestock and apiary#Apiary]].

**Evidence.** `src/farmbench/engine/agronomy.ts:600`–`:605` excludes all active contracted colonies from the single `effectiveHives` count used for every field, including the target field. `effectiveHives` (`bees.ts:571`) weights health/placement but not population. Settlement checks only population >0/health >0 (`bees.ts:1306`). `requiredHivesPerAcre` (`:456`) affects yield only, not offer capacity or settlement. Runtime canola history showed ~0.90 pollination factors while its hive was contracted.

**Impact.** The crop receiving the service gets no coverage benefit, while a near-empty hive can fulfill a contract and collect full per-hive fees.

**Exact fix.** Compute effective hives per field; include colonies contracted to that field; weight population by the catalog starting population; enforce `requiredHivesPerAcre × acres` in offer `maxHives` and delivery settlement. Add one-hive/40-acre and target-field inclusion regressions.

## Medium

### HF-4 — PARTIAL — Medium — Some calibrated values remain dead or only partially applied

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[enterprise-economics#Enterprise economics#Apiary quality]].

**Evidence.** Winter ration/loss and fee midpoint are live. `surplusHoneyRevenueCentsPerHive` (`calibrated-livestock.ts:297`) has no production caller. `createApiarySystem` gates nectar on catalog days 60–240 (`bees.ts:735`); `APIARY_BLOOM_CALENDAR` changes nectar only for seam-linked fields through `bloomBonusForField` (`:915`), not for a yard apiary globally.

**Exact fix.** Publish the surplus band in `get_apiary_quality` and either apply bloom-calendar nectar gating globally or narrow the documentation claim. Add a no-field colony test showing the intended seasonal nectar profile.

### HF-13 — PARTIAL — Medium — Reposition drops geography modifiers

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[enterprise-economics#Enterprise economics#Apiary quality]].

**Evidence.** `manageBeesPlace` multiplies `apiaryPlacementFactor × geographyForageFactor` at `registry-livestock-bees-actions.ts:135`; `manageBeesReposition` writes only the placement factor at `:1064`.

**Exact fix.** Share one placement-factor calculation and persist the full product in both handlers; test distance/water/shade/windbreak parity.

### HF-27 — NEW — Medium — Partial harvest is returned as a rejected mutation

**Lat:** [[tool-domains#Tool domains#Result codes]], [[scheduler#Work scheduling#Capacity]].

**Evidence.** `registry-apiary-harvest.ts:347` returns `CAPACITY_EXCEEDED` after minting a partial lot and charging labor. Existing `apiary-hive-management.test.ts:230` locks this behavior.

**Exact fix.** Return a partial-success code/status with accepted quantity and remainder, or separate committed quantity from rejected quantity. Update the test to assert envelope semantics and idempotent retry behavior.

### HF-29 — NEW — Medium — Any-colony withdrawal blocks unrelated clean honey lots

**Lat:** [[compliance-trade#Compliance and trade integrity#Food safety]].

**Evidence.** `apiarySaleBlocked` (`food-safety.ts:280`) checks all colonies, not the sold lot. Harvest rejects all harvestable colonies when any has honey in withdrawal (`registry-apiary-harvest.ts:52`), making per-lot `lotHoldUntilTick` effectively unreachable for affected honey. Runtime clean lot sale was blocked by another colony's treatment.

**Exact fix.** Stamp source-colony withdrawal on each extracted lot and enforce only `lotHoldActive(lot, tick)` at sale. Remove the global any-colony check.

### HF-30 — NEW — Medium — Consumed stand plans remain permanent authorization tokens

**Lat:** [[tool-plumbing#Tool plumbing#Apiary upkeep]].

**Evidence.** `requireStandPlan` accepts `existing?.standPlanId` at `registry-apiary-upkeep.ts:136` even after the plan was consumed. Runtime reserved-colony reposition without a new plan returned OK and applied unplanned stress.

**Exact fix.** Clear `standPlanId` on plan consumption or require an unconsumed matching plan for the colony/contract.

### HF-31 — NEW — Medium — Water accepts negative quantities

**Lat:** [[tool-domains#Tool domains#Bee and apiary actions]].

**Evidence.** `manageBeesWater` at `registry-livestock-bees-actions.ts:392` adds `quantityL` without validation. Runtime `quantityL:-5` returned OK and reduced reserve.

**Exact fix.** Require finite `quantityL > 0`, cap at 300 L, and reject invalid values before state mutation.

### HF-32 — NEW — Medium — Split ignores the published stores-readiness gate

**Lat:** [[livestock#Livestock and apiary#Apiary]].

**Evidence.** `deriveSplitReady` requires 5 kg syrup (`bees.ts:211`), but `manageBeesSplit` (`registry-livestock-bees-actions.ts:805`) never checks it. Runtime split with zero syrup returned OK and created a queenless daughter.

**Exact fix.** Enforce the same readiness predicate in the mutation handler, or change the observation/alert to match the actual weaker rule. Test zero-syrup and treatment-withdrawal cases.

### HF-33 — NEW — Medium — Treatment reports 88% efficacy but applies 83%/92%

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[enterprise-economics#Enterprise economics#Apiary quality]].

**Evidence.** Handler reports calibrated midpoint 88% (`registry-livestock-bees-actions.ts:490`); settlement applies catalog immediate 0.83 and cumulative 0.92 (`bees.ts:1050`, `:1057`). Runtime treatment response reported 88%, while source shows different actual rates.

**Exact fix.** Use calibrated values in actual settlement or report immediate/cumulative catalog values separately. Add a treatment timeline test through day 56.

### HF-34 — NEW — Medium — Default treatment guard skips live no-honey colonies

**Lat:** [[tool-plumbing#Tool plumbing#Bees and apiary]], [[livestock#Livestock and apiary#Apiary]].

**Evidence.** `src/farmbench/tools/livestock/bees.ts:30` selects only a honey-bearing colony when `colonyId` is absent; otherwise it returns `NOT_FOUND` with an establish hint.

**Exact fix.** Fall back to the first live colony and report `supersOn:false` when no honey-bearing colony exists.

## Low

### HF-35 — NEW — Low — `bloomOverlapDays` counts ticks, not days

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[simulation#Simulation core#Phase clock]].

**Evidence.** `bees.ts:1192` increments once per apiary run, four times per day, while messages call the value days.

**Exact fix.** Increment only at Night or track unique flowering dates.

### HF-36 — NEW — Low — Honey auction is priced identically to spot

**Lat:** [[events-markets#Markets and risks#Markets and prices]], [[marketing-channels#Marketing channels#Direct channels]].

**Evidence.** `registry-livestock-sales.ts:259`–`:297` only season-gates auction; `:704` uses the same base revenue formula.

**Exact fix.** Add a seeded auction bid/fee or relabel the channel as seasonal spot.

### HF-37 — NEW — Low — Bloom calendar uses 30-day months

**Lat:** [[livestock#Livestock and apiary#Apiary]], [[core-primitives#Core primitives#Calendar]].

**Evidence.** `apiaryBloomActive` at `bees.ts:466` computes month offsets as `(month-1)*30`, which drifts from the canonical calendar.

**Exact fix:** convert month/day bounds with `runDayFromCalendarDate`/`janDayOfYearFromRunDay` and test every window boundary.

## Prior-status table

| ID | v4 status | v5 status | Fresh basis |
|---|---|---|---|
| HF-1 | FIXED | PARTIAL | Keys exposed; action-level discovery still missing. |
| HF-2 | FIXED | FIXED | Fresh `STAND_PLAN_REQUIRED` names enabling tool; plan upsert works. |
| HF-3 | FIXED | FIXED | Input notice dedup remains; new move notice path is HF-25. |
| HF-4 | still-open partial | PARTIAL | Winter/fee live; surplus and global bloom gate residual. |
| HF-5 | FIXED | FIXED | Apiary slice/alerts present. |
| HF-6 | still-open | PARTIAL | Field seam and booking invariant fixed; projection/fallback/standing residual. |
| HF-7 | still-open | FIXED | Daily water consumption and observation live. |
| HF-8 | still-open partial | PARTIAL | Storage/extraction mutate; extraction is destructive, reads unmarked. |
| HF-9 | still-open partial | PARTIAL | Grade cash works; oversupply/carryover still dead. |
| HF-10 | still-open partial | FIXED | Caller cannot improve sale standing. |
| HF-11 | FIXED | FIXED | Rich scoped reads present. |
| HF-12 | FIXED | FIXED | Channel schema present; availability is HF-22. |
| HF-13 | FIXED | PARTIAL | Placement factor shared; geography parity not fixed. |
| HF-14 | FIXED | FIXED | Apiary-aware opportunity/observation path present. |
| HF-15 | PARTIAL | PARTIAL | Reference flags honest; apiary-only seed-1 years unprofitable. |
| HF-16 | still-open Critical | FIXED | Runtime booking settlement passed invariants. |
| HF-17 | still-open | still-open | Runtime double discount confirmed. |
| HF-18 | FIXED | FIXED | Named/honey-bearing guard state-aware; no-honey default is HF-34. |
| HF-19 | still-open | PARTIAL | Description still incomplete; folded into HF-1. |

No REGRESSED classification is assigned. HF-25 and HF-26 are new crash paths in different symbols from the prior fixed notice/ID work.

## Fixed paths to preserve

| Prior ID | Fixed behavior | Current source/test anchor |
|---|---|---|
| HF-2 | `plan_move` writes `standPlanId`; fresh rejection names enabling tool | `registry-apiary-upkeep.ts:118`, `:156`; focused runtime |
| HF-3 | Input ETA notices use `uniqueNoticeId` | `tools/registry/inputs.ts:332` |
| HF-5 | Apiary observation and alerts | `observe-views.ts:1450`, `:1780` |
| HF-7 | Water reserve consumption/health/nectar/observation | `bees.ts:87`, `:948`; W3 test-read |
| HF-10 | Authoritative sale standing ignores preferred caller counters | `registry-livestock-sales.ts:616`; W3 test-read |
| HF-11 | Scoped quality/inspect reads | `registry/foundation.ts:536`; `registry-livestock-bees.ts:35` |
| HF-12 | `channel` in sale schema | `registry-livestock-sales.ts:244` |
| HF-14 | Apiary-aware observations/opportunities | `observe-views.ts`; `profit-opportunities.ts` |
| HF-16 | `settlementKind` booking/delivery invariant | `bees.ts:1336`; `invariants-livestock.ts:471`; W1 test-read |
| HF-18 | State-aware treatment guard | `tools/livestock/bees.ts:24` |

## Recommended fix order

1. **Sale integrity:** HF-20, HF-21, HF-22, HF-29, HF-23.
2. **Crash safety:** HF-25, HF-26.
3. **Revenue fidelity:** HF-17, HF-24, HF-8, HF-9.
4. **Pollination service:** HF-28, HF-6.
5. **Readiness/discovery:** HF-1, HF-4, HF-13, HF-27, HF-30–HF-37.
6. Re-run seed-1 dispatcher years, relevant Bun suites, typecheck/lint, `lat check`, and publish a sanctioned apiary-only profitability band only after the local defects are closed.

## Verification notes

- Full-year probes used public dispatcher calls and reached tick 1,460 with no harness faults. Focused probes reproduced the sale escape, quality upgrade, destructive extraction, caller-priced carryover, missed canola delivery, fresh stand-plan error, duplicate move notices, and post-loss ID collision.
- Existing relevant tests were read, not executed: Bun is unavailable. The attempted command failed with `bun: command not found`.
- Full typecheck was blocked by workspace `EIO` errors and missing Bun/Node type packages in the temporary runtime; no type diagnostic was treated as a code failure. Native Biome checked the 11 relevant apiary/sale files with 0 errors and 5 existing warnings.
- `lat check` could not complete: the tool returned a generic failure and the CLI is unavailable. No `lat.md/` changes were made.
- No live provider was used. No source/test/config/`lat.md/` changes were made.
