# Findings and fixes — forage-and-hay enterprise farmer

Severity-ranked. Exact file/symbol fix + proposed positive and negative regression for each (proposed only; no tests run).

## F23-02 — Medium — Barn spoilage quantity floors to zero for typical lots; published storage bands do not bite

- **Where**: `src/farmbench/engine/forage.ts#advanceForageNight` lot pass (lines 713–729: `lossKg = floor(floor(trackedKg) × dailyLossRate)` via `consumeInventoryQuantity`); paired branch `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` forage handlingClass branch (`nightlySpoilageOwned:true` → quantity untouched there).
- **Defect**: barn loss = 0.5%/30 d ≈ 0.000167/day. Any lot < 6,000 kg loses exactly 0 kg every night, indefinitely; the quality decrement also fires only with probability = daily rate. Field/bag/bunker lots lose whole kg once above ~750/1,800/3,000 kg. The published `FORAGE_STORAGE.monthlyLossPct` bands (lat.md/crops.md: barn 0.5%, field 4%, bag 1.5%) therefore do not describe realized quantity decay for the default storage kind at small-farm scale, and status presents identical `monthlyLossPct` bands without the floor caveat.
- **Fix**: adopt the cumulative-target pattern already used in `advanceStoredCropQuality`'s forage branch: compute `targetLossShare(elapsedDays)` from the lot's stored ordinal and consume `floor(heldQty × (target − alreadyAppliedShare)/(1 − alreadyAppliedShare))`… equivalently track applied kg on the lot record so fractional daily loss accumulates across nights instead of flooring per night. Simplest exact change: in `advanceForageNight`, derive expected cumulative loss kg from `lot.quantityKg` at bale (store `baledQuantityKg`) × `1−(1−monthly)^days/30`, consume the delta vs `baledQuantityKg − currentQuantityKg`.
- **Regression (positive)**: 2,000 kg barn lot, 90 nights, dry → quantity ≈ 2,000 × (1−0.005)^3 ≈ 1,970 kg (±1 rounding), quality graded per existing ladder.
- **Regression (negative)**: 2,000 kg barn lot, 5 nights → loss ≤1 kg (no per-night floor spike); depleted/sold lots unaffected; field-stack lot loses faster than barn at same elapsed days.

## F23-03 — Medium — Failed mow completion is silent: order completes, costs post, no windrow or notice

- **Where**: `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` mow branch (lines 1234–1245: `return cut.ok ? cut.state : state;`) vs the bale branch's typed `forageBaleBlockedNotice` (lines 1291–1324); scheduler bale-block recovery in `scheduler/index.ts` lines 2352–2371 exists only for bale notices.
- **Defect**: if `beginForageCut` refuses at completion (stand failed/died, already cut that year, acreage now invalid), the work order still completes, fuel/wear post, and the agent receives no windrow, no notice, and no failure code — indistinguishable from a successful cut until they next read status and find no windrow. The bale path proves the intended pattern (typed blocked notice + requeue + cost reversal); mow (and rake's silent `return state` when no windrow exists, line 1250) lack it. The refusal code for already-cut is also `NO_FORAGE_STAND`, conflating three distinct causes.
- **Fix**: mirror the bale seam for mow/rake: on `!cut.ok`, append a `forageBaleBlockedNotice`-style typed notice (`FORAGE_MOW_BLOCKED` with `blockedCode`, `resumable`, enabling tool `manage_forage`/`get_field_status`) and teach the scheduler completion loop to requeue + reverse costs for it (generalize `isForageBaleBlockedResult` check). Split `forageCutBlockReason` already-cut into its own code (e.g. `ALREADY_CUT_THIS_YEAR`) distinct from `NO_FORAGE_STAND`.
- **Regression (positive)**: healthy alfalfa stand, mow completes → windrow exists, costs posted once (unchanged).
- **Regression (negative)**: stand fails between booking and completion → order not completed-as-success; notice `FORAGE_MOW_BLOCKED/NO_FORAGE_STAND` present, costs reversed, retry possible after replant; agent can distinguish from already-cut via the split code.

## F23-04 — Medium — Repeat lab tests compound RFV and duplicate pending tests waste cash

- **Where**: `src/farmbench/engine/forage.ts#advanceForageNight` test-resolution + `lotsWithResults` (lines 814–845); `testForageLot` (lines 1329–1382, no per-lot pending guard).
- **Defect**: revaluation is `newPerKg = round(currentPerKg × clamp(rfv/100))`. A second resolved test multiplies the already-RFV-adjusted value again (two RFV-60 results → 0.36× base). Separately, `testForageLot` allows unlimited pending tests per lot (cap is global pending 24): each charges 4,500 ¢, but resolution applies only the first found test per lot that night (`tests.find`), silently discarding the others' results.
- **Fix**: store the pre-test base (`valueCentsPerKgBase` on the lot at bale, or recompute from bale factors) and set `newPerKg = max(6, round(base × clamp(rfv/100)))` on each resolution; in `testForageLot`, refuse a new test when a pending test for the same lot exists (`PRECONDITION_FAILED`, enabling `manage_forage action=status`) unless the prior result has resolved.
- **Regression (positive)**: bale (base 15 ¢/kg) → test RFV 60 → book 9 ¢/kg; second test RFV 120 → book 18 ¢/kg (base × 1.2), not 10.8.
- **Regression (negative)**: order test, order second test same lot while pending → refused, cash charged once; after resolution a new test is accepted.

## F23-05 — Medium — Night budget closure buys emergency feed regardless of cash

- **Where**: `src/farmbench/engine/forage.ts#applyForageBudgetClosure` (lines 599–677); guard is notice-id presence (`FORAGE-EMERGENCY-FEED-<year>`).
- **Defect**: when a budget is set and stock is short, the Night pass mints emergency hay/silage at nominal 30 ¢/kg and posts `inventory` debit / `cash` credit with no check of `finance.cashCents`. A cash-negative farm (or one that spent the same day) still receives a full-budget purchase; cash is ledger-derived so it simply goes more negative, with no debt posting, refusal, or partial purchase. The once-per-year guard also depends on notice retention rather than a persisted purchase stamp.
- **Fix**: in `applyForageBudgetClosure`, cap purchasable kg at `floor(max(0,cashCents)/30)` (partial purchase + shortfall notice retained), or post the excess as debt via the finance seam; replace the notice-presence guard with a persisted stamp on the forage budget record (`emergencyPurchaseYearIndex`).
- **Regression (positive)**: cash ≥ full closure cost → full purchase, lots minted, stamp set, no second purchase that year (unchanged behavior when affordable).
- **Regression (negative)**: cash = 0 (or negative) with a budget shortfall → no lots minted (or partial ≤ cash), cash does not decrease, shortfall notice still emitted with `enablingTool:'sell_forage'`/finance path named; next year with cash restored, purchase proceeds.

## F23-01 — Low (residual of historical High) — Caller `cropId` still accepted for hay lots without provenance storage quality

- **Where**: `src/farmbench/tools/registry/markets.ts` `sell_forage` invoke lines 662–685 (certification crop resolution); provenance lots fixed (persisted `storageQuality.cropId` wins, mismatch reported in `ignoredArgs`).
- **Defect**: for lots with no `storageQuality.cropId` (emergency-feed lots, any non-forage hay inventory), certification coverage is resolved at the caller-supplied `cropId` (default `alfalfa`) and the caller value is **not** echoed as ignored — an agent can claim alfalfa certification treatment for a generic hay lot. Impact is bounded (certification premium % and proration basis only; price base remains catalog hay), hence Low rather than the historical High.
- **Fix**: when `provenanceCrop` is undefined, ignore caller `cropId` entirely (resolve certification at the lot's `productId` consequence — i.e. no forage-crop certification), and echo `cropId` in `ignoredArgs`.
- **Regression (positive)**: provenance alfalfa lot + caller `cropId:'cover_mix'` → certification resolved as alfalfa, `cropId` in `ignoredArgs` (current behavior preserved).
- **Regression (negative)**: emergency hay lot + caller `cropId:'alfalfa'` → certification resolved without alfalfa coverage, `cropId` in `ignoredArgs`, premium 0.

## F23-06 — Low — `sell_forage` without `lotId` sells the first matching lot, possibly emergency feed

- **Where**: `src/farmbench/tools/registry/markets.ts` `sell_forage` lot selection (lines 573–578: first `productId === product && quantity > 0`).
- **Defect**: with multiple hay lots (tested provenance lot + emergency lot + older lot), an agent omitting `lotId` sells whichever row is first — plausibly the emergency lot bought at 30 ¢/kg nominal, realizing ~18 ¢/kg×factors and stranding the tested lot. The tool description does not state the first-fit rule.
- **Fix**: either require `lotId` when more than one matching lot exists (`VALIDATION_ERROR` listing candidate lot ids, enabling `manage_forage action=status`), or prefer provenance lots over `FORAGE-EMERGENCY-FEED-` lots in first-fit; document the rule in the tool description either way.
- **Regression (positive)**: single hay lot, no `lotId` → sells as today.
- **Regression (negative)**: two hay lots, no `lotId` → refused with both ids named, no state change; named `lotId` sells exactly that lot (current behavior).

## F23-07 — Low — `manage_forage` status is phase-locked to M/A/E and its forecast is regional, not field-local

- **Where**: `src/farmbench/tools/registry-work-order-forage.ts` tool definition (phase `'M/A/E'`, line 41) and status branch forecast (lines 266–269, `dailyWeather(seed, clock.day + offset)`).
- **Defect**: the read-only `status` action is unavailable at night/reflection (where an agent would check windrows before planning the morning) because phase gating is per-tool, not per-action. The 3-day cut window also uses regional `dailyWeather`, while agronomy uses per-field weather — status can advise "dry enough to cut" on a field whose local weather is wet (curing uses the same regional function, so cure and advice agree with each other but not with field truth).
- **Fix**: split registration or add a phase-`*` read entry for `action=status` (handler already branches by action; other multi-action tools solve this with per-action availability), and/or compute the window from `weatherForField` per windrow field when a seed/context is present.
- **Regression (positive)**: M/A/E status payload unchanged for existing callers.
- **Regression (negative)**: night-phase `action=status` returns the same payload (no mutation); a wet-local/dry-regional fixture field shows `canCut:false` for that windrow.
