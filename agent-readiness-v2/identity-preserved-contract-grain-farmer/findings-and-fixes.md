# Consolidated findings and fixes (v2 re-analysis)

Actionable index across the seven stage documents. **Probe** = reproduced with a live dispatcher probe on seed `1`; **code-read** = confirmed by direct source inspection. All line numbers are from the current tree. Each v1 finding (v1 `F1`–`F12`) is mapped to a v2 ID with its current status.

## Critical

### F-01 — Successful `manage_sprayer clean` kills the run (still-open, NEW, probe)

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts:293-303` (`machines[index] = { ...machine, residueProductId: undefined, residueMode: undefined, loggedYearIndex: undefined, loggedDay: undefined, ... }`); `src/farmbench/engine/facade.ts:308-315` (`stateHash(run.state)`); `src/farmbench/runner/dispatcher.ts:1135,1149` (state assigned, then `envelope()` calls `snapshot()`).
- **Symptom:** register OK, then `manage_sprayer {action:'clean', machineId:'utility_tractor_75'}` throws `TypeError: Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:90`) instead of returning a tool envelope. Because `session.run` is replaced before `envelope()`, the state is left containing undefined-valued fields and **every subsequent tool call throws** in the post-call snapshot. This is the documented cleanout stage of this persona.
- **Why untested:** the only dispatcher test of `clean` uses a `NO-SUCH` machine and asserts `NOT_FOUND`, so the successful mutation path is never exercised through `invokeTool` (`tests/unit/engine/sprayer-hygiene.test.ts:325-342`).
- **Fix:** in `cleanSprayer`, drop the residue keys instead of assigning `undefined`: destructure `const { residueProductId, residueMode, loggedYearIndex, loggedDay, ...rest } = machine as SprayerResidueRecord; machines[index] = { ...rest, lastCleanoutYearIndex: clock.yearIndex, lastCleanoutDay: clock.day };` (the record's fields are optional, `src/farmbench/engine/sprayer-hygiene.ts:54`). Add a dispatcher regression test: register a real machine, call `clean`, assert an `OK` envelope and that a following `get_observation` succeeds and `stateHash` is computable.
- **v1 relation:** NEW. v1 stage 4 said `manage_sprayer` was a working priced seam; that was only true at the engine level, not through the public dispatcher.

### F-02 — IP premium reaches cash (FIXED since v1, probe) — v1 F1

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:236-257, 364-387, 444-479` (`ipPayableCents = Math.max(amount, ipSettlementCents)` passed as `payableCents` to `postSpecialtySettlement`).
- **Evidence:** probe `settle_specialty_contract({lotId:'L-IP-1', quantity:1000, passedSpec:true, ipPremiumCentsPerBu:150, ...})` → `ipSettlementCents:600000`, `payableCents:600000`, cash delta **+600,000c** (v1 paid 450,000c). Caller IP premium is bounded by `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`src/farmbench/engine/market-sale-paths.ts:177`, `markets-specialty.ts:238-248`), so it cannot mint money.

### F-03 — Malting pass and fail settle at different cash (FIXED since v1, probe) — v1 F2

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:325-362` (`feedPrice = price - MALTING_FEED_DISCOUNT_CENTS_PER_BU`, `contractPrice = price + MALTING_PREMIUM_CENTS_PER_BU`, `maltingBarleySettlementCents` posted as `payableCents`); constants `src/farmbench/engine/market-sale-paths.ts:175-176`.
- **Evidence:** probe protein 11 → `grade:'malting'`, cash **+600,000c**; protein 14 → `grade:'feed'`, cash **+356,000c** (spread 244,000c; a feed grade also carries the published 12% grade haircut, `market-sale-paths.ts:30`). Caller `feedPriceCentsPerBu`/`maltingPriceCentsPerBu` are listed in `ignoredArgs`.

### F-04 — Elevator malting premium paid; drying not double-charged (FIXED since v1, code-read) — v1 F3

- **Where:** `src/farmbench/tools/registry/logistics.ts:640-644` (`dryingFeeCents = raw - dryingFeeAlreadyPaidCents`), `:744-769` (malting premium folded into the per-unit `price` before `sellSpotLot`), `:790-814` (`finalRevenue = sale.revenueCents - adjustment`; grade discount already inside price, not deducted twice), `:861-872` (`buildSettlementTicket` with `gradeDiscountCents: 0`).
- **Evidence:** the premium now rides the per-unit price into `sellSpotLot` (`:801-812`), so `cashCents` is recomputed from the posted ledger (`:815-816`). `maltingBarleySettlementCents` is sourced from engine constants, not caller marks.

### F-05 — Duplicate-notice crash fixed (FIXED since v1, probe) — v1 F4

- **Where:** `src/farmbench/engine/market-system.ts:411-428` calls `uniqueNoticeId` for `NOTICE-MARKET-SALE-{year}-{day}`; `src/farmbench/core/ids.ts:112-125` suffixes repeats.
- **Evidence:** probe seeded `marketSalePaths` mid-day and advanced phases: two notices `NOTICE-MARKET-SALE-0-1` and `NOTICE-MARKET-SALE-0-1-2`, no duplicate-id throw and no run death.

## High

### F-06 — No specialty contract can be signed (still-open, code-read + probe) — v1 F6

- **Where:** `src/farmbench/tools/registry/markets.ts:783` (`sign_marketing_contract` is a generic forward); `src/farmbench/tools/registry/markets-specialty.ts:42-84` (`get_specialty_terms` is read-only); `src/farmbench/tools/registry/observe.ts:113-131,1367` (`SPECIALTY_CONTRACT_DOC_ROWS`); `src/farmbench/engine/specialty-contracts.ts:313-407` (`SPECIALTY_PROGRAMME_TERMS`). Grep confirms `sign_specialty_contract`/`file_specialty_document` do not exist anywhere in `src/`.
- **Symptom:** probe `sign_marketing_contract({crop:'barley', type:'forward', qty:1000, deliveryDay:200, deliverySlot:'morning'})` returns `FWD-0-1-0001` at 470c (the +4.5% forward premium), but with no programme id, premium schedule, tolerance, cleanout hours, refuge share, isolation distance, or audit terms. `approved_seed_sku`/`isolation_record`/`cleanout_log`/`off_type_sample`/`malting_spec` exist only as strings in `specialty-contracts.ts` and `observe.ts`.
- **Fix:** add `sign_specialty_contract` writing a `SpecialtyContractState` (programmeId, premiumCentsPerBu, tolerancePct, refugePct, cleanoutHoursRequired, isolationM, deliverySlot, priceBasis, status) into a state seam; add `file_specialty_document` writing each paperwork row to that seam; require the contract id and filed documents at `settle_specialty_contract`. Link it to the forward contract record so one lot cannot settle twice.

### F-07 — Identity gates are caller data or dead helpers (still-open, probe + code-read) — v1 F5 / stage3 F2 / stage5 F1–F6

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:258-264` (both gates computed from caller args) and `:349-361,376-386` (echoed in `data` only, never used to refuse or downgrade); `src/farmbench/engine/specialty-contracts.ts:50-86,155-204` (`cleanoutHoursRequired`, `isolationDistanceMet`, `stewardshipAudit`, `SAVED_TRAIT_SEED_FINE_CENTS` are referenced only by public barrels — grep-verified); `src/farmbench/engine/input-market.ts:287-304` (refuge check is order-side report only).
- **Symptom:** probe `cleanoutHoursLogged:0, cleanoutHoursRequired:10, offTypePct:5` returned `cleanoutMet:false, offTypeMet:false` and still paid 600,000c. Probe `savedTraitSeed:true` returned `PLANTING_BLOCKED` with **no 50,000c fine**. No tool writes isolation distance, planted refuge acres, or a sampled off-type percentage to state.
- **Fix:** persist cleanout/refuge/isolation/off-type/audit records on field/lot/programme seams; source `cleanoutHoursLogged` from the sprayer hygiene `lastCleanoutDay` records and `cleanoutHoursRequired` from the field's equipment/bin count via `cleanoutHoursRequired`; refuse or price down settlement when a persisted gate fails; call `stewardshipAudit` at plant and settle and post `SAVED_TRAIT_SEED_FINE_CENTS` to `marketing`/`losses`; add a seeded `sample_lot` action instead of trusting caller `offTypePct`.

### F-08 — `specialty_sale` profit lever gated on the wrong lot prefix (still-open, NEW, probe)

- **Where:** `src/farmbench/engine/profit-opportunities.ts:41-45,158-159` (`case 'specialty_sale': return state.inventory.some((lot) => lot.id.startsWith('VAL-LOT-'));`); `VAL-LOT-` is emitted only by `src/farmbench/engine/value-added-processing.ts:320`; grain harvest lots are `L-<order.id>` (`src/farmbench/engine/crop-completion.ts:905`).
- **Symptom:** probe `get_profit_levers` with a real `L-*` barley lot omitted `specialty_sale`; with a synthetic `VAL-LOT-*` lot it appeared. An agent orienting via profit levers cannot discover the specialty tree with an actual grain lot.
- **Fix:** gate on inventory lots whose `productId`/`grade` matches a specialty programme (e.g. `barley` with `grade === 'malting'`, or any lot carrying a `programmeId`/`contractId`) instead of the value-added prefix; add a regression test asserting the lever appears for a harvested `L-*` barley lot.

### F-09 — No barley N-planning tool; germination unreachable (still-open, code-read) — v1 F7 / stage4 F2

- **Where:** `src/farmbench/engine/crop-nutrients.ts:73-91` (`barleyProteinPctFromNitrogen` used internally at `crop-operations.ts:262` and `crop-completion.ts:771` but exposed by no tool); `src/farmbench/engine/nutrient-recommendations.ts:38-88` (MRTN bands are corn-after-soybean/corn-after-corn only); `src/farmbench/engine/crop-completion.ts:781-786` (`germinationPct: 96` hardcoded).
- **Symptom:** an agent cannot compute a target N rate from any tool, and the `germinationPct < 95` gate in `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:679`) can never fail from real state.
- **Fix:** add `get_malting_n_guidance` returning the protein response surface, the N-rate band for the 9–12.5% target, and the 1.6/1.2/1.0 timing uplifts; derive germination from the seed lot's `germinationPct`/`vigor`/`storageCondition` (`src/farmbench/engine/input-market.ts:246-264,430-464`) and carry it into `proteinInputs`/`harvestReport`; surface `proteinForecastPct` in the field view.

### F-10 — No profitable contract year (still-open, code-read) — v1 F9

- **Where:** `docs/reference/scripted-year-baseline.json:9-44` (seed 1 −5,549,834c; seeds 2/3 −5,007,120c / −4,858,164c); `scripts/check-reference-year.ts:40-48` (checks recorded values only, no profitability floor); `README.md:3-7` ("not yet a complete, proven-playable scored benchmark"); `src/farmbench/runner/` has no malting/contract-grain persona or driver (grep-verified).
- **Symptom:** even with premiums now reaching cash, there is no closed contract-grain strategy to learn or score, and the generic driver still loses ~$50k at every published seed.
- **Fix:** add a `malting_contract_year` driver/persona that signs a programme, plants barley to protein spec, cleans out, harvests to a `malting` lot, settles and asserts premiums in cash; then add a profitability floor to `check-reference-year.ts` for that driver (external calibration data still required for the generic reference, see implementation-status.md:181-183).

### F-11 — Harvest quality/grade reaches cash (FIXED since v1, probe + code-read) — v1 F8 / stage4 F3

- **Where:** `src/farmbench/engine/market-sale-paths.ts:21-36` (extended `GRADE_DISCOUNTS`), `:96-172` (`settledLotPriceCents` resolves lot value/grade with an anti-mint guard); used by `sell_spot` (`src/farmbench/tools/registry/markets.ts:430`), specialty settlement (`markets-specialty.ts:195-227`), and elevator settlement (`logistics.ts:673-706`).
- **Evidence:** graded lots now price from their settled value, not a flat spot quote; caller price marks are ignored (`markets-specialty.ts:228-230,311-324`).

## Medium

### F-12 — Contract deadlines observable (FIXED since v1, code-read) — v1 F8/F10

- **Where:** `src/farmbench/engine/observe.ts:1292-1317` pushes `contract_delivery` and `contract_payment` deadlines from `state.market.contracts`. Cleanout/refuge/audit deadlines remain unmodelled (folded into F-07).

### F-13 — Specialty profit lever added (FIXED since v1, probe) — v1 stage1 F1

- **Where:** `src/farmbench/engine/profit-opportunities.ts:41-45` (`specialty_sale` → `settle_specialty_contract`). Availability is wrong; see F-08.

### F-14 — Delivery windows not enforced for specialty slots (still-open, code-read) — v1 F11

- **Where:** `src/farmbench/engine/market-system.ts:537-551` scans `state.scheduled` for `kind:'delivery'` only; specialty reservations live under `extendedSystems.marketSalePaths.directSales` counter keys (`src/farmbench/tools/registry/markets-specialty.ts:396-435,480-515`). The two never meet.
- **Fix:** on `reserveSlot:true`, create a `kind:'delivery'` scheduled item with the buyer and quantity so `applyDeliveryWindowMisses` can lower standing and post `DELIVERY_WINDOW_MISSED`; consume/cancel that item on settlement.

### F-15 — Saved-seed licence default too permissive (still-open, code-read) — v1 F12

- **Where:** `src/farmbench/engine/input-market.ts:447` (`traitLicensed = options?.traitLicensed ?? (saved ? undefined : true)`); activation blocks only on `traitLicensed === false` (`src/farmbench/tools/registry-work-order-activation.ts:328`, `src/farmbench/tools/registry-work-order-planting.ts:398`).
- **Fix:** default saved seed to `traitLicensed: false` and require an affirmative relicensing action/tool to clear it.

### F-16 — Specialty rejections lack recovery guidance (still-open, probe + code-read) — v1 F8/F10 / stage1 F5 / stage6 F6

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:106-114,129-136,147-158,294-307` return `reason`/`settlementCents:0` but no `enablingTool`. `enablingTool` exists elsewhere (`src/farmbench/runner/dispatcher.ts:881,916`, `src/farmbench/tools/registry-work-orders.ts:217`) but not on this path.
- **Fix:** attach `enablingTool:'get_specialty_terms'` to `MALTING_SPEC_REQUIRED` with the expected protein/moisture/germination ranges, and `enablingTool:'order_input'` to licence/shortfall failures.

### F-17 — No approved-SKU check for IP acres (still-open, code-read) — v1 stage3 F4

- **Where:** `seedSkuId` is stored on planting work orders and zone state but never compared to a programme SKU set; `approved_seed_sku` exists only as a paperwork string (`src/farmbench/engine/specialty-contracts.ts:318,340,361,382`; `src/farmbench/tools/registry/observe.ts:118-127`).
- **Fix:** add a per-programme approved SKU set to `SpecialtyProgrammeTerms`, validate at planting activation, and record the SKU on the lot for settlement.

### F-18 — Refuge arguments and check wired (FIXED since v1, probe) — v1 stage3 F5

- **Where:** `src/farmbench/engine/input-market.ts:287-304` (`seedOrderRefugeCheck` now calls `refugeComplianceMet` with a 0.2 default); fallback schemas merge common arg keys (`implementation-status.md:113-116`).
- **Evidence:** probe `order_input({product:'seed-corn', refugeAcres:1, refugeTotalAcres:100})` → `OK`, `SEED_REFUGE_SHORTFALL` notice; check reports non-compliance. The check is still report-only (F-07).

## What is confirmed working (do not break)

- All named tools are registered and reachable: orientation reads, `get_contractor_rate`, `sign_marketing_contract`, `order_input`, `plant_field`, `get_field_status`, `settle_specialty_contract`, `settle_elevator`, `manage_sprayer` (status/register).
- `sign_marketing_contract` mutates `state.market.contracts` with a real +4.5% forward price (470c from 450c spot); `order_input` posts prepaid cash, schedules delivery and returns refuge status; `pendingInputs` lists undelivered orders.
- N fertilizer writes `field.proteinInputs`; `maltingBarleyQuality` grades the lot; `settledLotPriceCents` pays graded value; malting/elevator/IP premiums reach cash; caller price marks are ignored.
- `uniqueNoticeId` closes the duplicate-notice invariant crash; contract deadlines are in observation; dispatcher envelopes, phase gating, idempotency, work orders, RNG streams, NAV and persistence are shared with the working generic loop.
- `manage_sprayer` **status** and **register** work through the dispatcher; **clean** is broken (F-01).

## Suggested verification after fixes

```sh
bun run check
bun run reference:check
bun run farmbench run --driver scripted_farm_year --seed 1
```

Add a contract-focused probe that, on seed 1: signs a specialty programme, orders refuge-compliant seed, plants barley to 11% protein, registers and cleans the sprayer, harvests a `malting` lot, settles it, advances three days past delivery, and asserts (a) no dispatcher throw, (b) cash increases by the premium, (c) a failed-spec lot pays the published feed-discount price, and (d) `get_profit_levers` exposes `specialty_sale`.
