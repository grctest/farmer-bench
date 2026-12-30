# Findings and fixes

Severity-ranked source-verified findings for the valuation/refusal/distressed-sale audit.
Evidence class: `source-verified` throughout. No runtime probe was performed.

## Resolved since prior audit

The previous report in this folder (2026-12-28) was anchor-only and recorded no numbered
findings (`"No static-reference findings were found"`); there are therefore no old findings
to mark resolved. Its "Not verifiable" verdict is superseded by this source-verified
audit. Two of its claims now need qualification: every cited anchor exists, but
`withPersistedRefusalReason` and `contractSaleRefusal` have zero live callers, and several
refusal codes emitted from handlers are not registered in `tools/tool-codes.ts`.

## F1 — High — Emitted refusal codes are unregistered and become `HARNESS_ERROR`

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`,
  `#DOMAIN_REJECTION_CODES`, `#isKnownToolCode`;
  `src/farmbench/runner/dispatcher.ts#invokeTool` (the
  `if (!isKnownToolCode(result.code))` branch turns the result into `HARNESS_ERROR`);
  `src/farmbench/tools/registry-types.ts#toolStatusForCode`.
- **Emitted codes absent from the taxonomy (confirmed literals not found in
  `tool-codes.ts` or `core/errors.ts#ERROR_CODES`):**
  - `NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED` from
    `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` refusal, returned as
    `code:` by `markets-tool-sell-spot.ts` (`sell_spot`, lines ~678), `logistics.ts`
    (`settle_elevator`, ~1927), `market-channels.ts` (`sell_direct`, ~1340),
    `markets-specialty.ts` (`settle_specialty_contract`, ~1432), `markets.ts`
    (`sell_forage`, ~1288), `livestock/registry-livestock-sales.ts` (`sell_product`,
    ~778).
  - `RESIDUE_HOLD_ACTIVE` from `food-safety.ts#lotConsumptionBlock` (and
    `lotGradeHoldQuarantineBlock`) returned by `markets-tool-sell-spot.ts:435`,
    `market-channels.ts:974`, `community.ts` donation path, `insurance.ts` via
    `insuranceOutletLotDecision`.
  - `LOT_QUARANTINED`, `FEED_SAFETY_HOLD` from
    `livestock-sale-gate.ts#lotFoodSafetyBlock` returned directly as `code:` by
    `livestock/registry-livestock-sales.ts:698`,
    `livestock/registry-livestock-depth.ts:322/564`, and
    `livestock/registry-livestock.ts#liveHeadSaleGateBlock` (~2745).
  - `CONTROL_ZONE_BLOCK` from `livestock-sale-gate.ts#livestockSaleGate`, returned via
    `gate.code` in every live-animal outlet.
  - `LOT_NOT_REFUSED` / `LOT_NOT_CONTAMINATED` from
    `food-safety.ts#disposeRefusedLot` / `#disposeContaminatedEggs`, returned by
    `species-husbandry.ts` (`dispose_contaminated_eggs`), `market-channels.ts` and
    `community.ts` disposal branches.
  - Latent: `PROCESSOR_CAPACITY_OVERFLOW` (`livestock-processing.ts:100`) has no tool
    caller that returns it as a result code.
- **Caller chain:** handler returns `{ code: settledPricing.refusal.code }` (or
  `lotHoldBlock.code`, `gate.code`, `result.code`) -> `dispatcher.ts#invokeTool` checks
  `isKnownToolCode(result.code)` -> false -> `HARNESS_ERROR`, `harness: true`.
- **Persisted before/after:** state unchanged (the refusal path returns the pre-audit
  state, which is correct), but the agent receives a harness fault instead of a domain
  refusal; harness-error counters and attempt validity records are polluted.
- **Ledger effect:** no ledger write on the refusal (correct); the defect is the result
  classification, not double posting.
- **Why the static inventory missed it:** `tests/unit/tools/result-code-inventory.test.ts`
  only walks `code:` literals/const objects and cannot follow an imported
  `SaleRefusal` field (`settledPricing.refusal.code`), so it does not see these engine
  codes.
- **Exact fix:**
  1. Add the emitted codes to `TOOL_RESULT_CODE_LITERALS` in `tools/tool-codes.ts`
     (and to `DOMAIN_REJECTION_CODES` so `toolStatusForCode` returns `rejected`):
     `NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`, `RESIDUE_HOLD_ACTIVE`,
     `LOT_QUARANTINED`, `FEED_SAFETY_HOLD`, `CONTROL_ZONE_BLOCK`, `LOT_NOT_REFUSED`,
     `LOT_NOT_CONTAMINATED` (and either wire or delete `PROCESSOR_CAPACITY_OVERFLOW`).
  2. Extend the result-code inventory scanner to follow `refusal.code`-style members on
     imported engine types, or export a typed `REFUSAL_RESULT_CODES` tuple from
     `tool-codes.ts` and use it as the union.
- **Paired regressions:**
  - **Positive:** dry-bean lot with 24% moisture sold via `sell_spot` returns status
    `rejected`, code `CROP_QUALITY_REFUSED`, stateHash unchanged, ledger cash unchanged;
    potato lot without an open contract returns `rejected` / `NO_CONTRACT`; a `honey`
    lot inside a withdrawal window returns `HONEY_WITHDRAWAL_ACTIVE`; a quarantined feed
    lot returns `LOT_QUARANTINED`; no `HARNESS_ERROR` is recorded.
  - **Negative:** an unregistered/fabricated handler code still falls through to
    `HARNESS_ERROR` (regression locks the boundary safety net).

## F2 — High — Specialty settlement bypasses buyer standing and never records standing

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/tools/registry/markets-specialty.ts` (whole file has no
  `buyerStandingBlock`, `getBuyerStanding` or `recordBuyerSale` import/call),
  `settle_specialty_contract` and `sign_specialty_contract`;
  contradicted by the prompt's buyer-standing row and by the live checks in
  `markets-tool-sell-spot.ts:198/321`, `market-channels.ts:523`, `logistics.ts:1658`,
  `markets.ts:192/1891`.
- **Caller chain:** `settle_specialty_contract` validates lot, programme, documents,
  delivery day and lot grading, then posts settlement through `postSpecialtySettlement`.
  It accepts a `buyer`/`outlet` argument for potato grading and processor slots but never
  resolves the buyer standing key (`standingKeyForBuyer`) or runs
  `buyerStandingBlock(state, buyer)`.
- **Persisted before/after:** `extendedSystems.marketSalePaths.blacklistedBuyers` and
  `counterpartyStanding` are not read for the block; `reputation.counterparties` is not
  updated for the settled sale. A blacklisted buyer remains usable through specialty
  contracts and a good specialty sale leaves standing unchanged.
- **Ledger effect:** the specialty settlement still posts cash/receivable and inventory
  consumption; only the standing gate and standing write are missing.
- **Exact fix:** resolve the buyer key with `standingKeyForBuyer(state, buyer)`, call
  `buyerStandingBlock` before any quote/settlement (return `BUYER_SUSPENDED` with
  `enablingTool`), and call `recordBuyerSale` on successful settlement, exactly like
  `sell_spot`/`settle_elevator`. Cover the case of a buyer blacklisted after signing.
- **Paired regressions:**
  - **Positive:** blacklisted contract buyer -> settle returns `BUYER_SUSPENDED`,
    inventory and cash unchanged; after an appeal and clean sale the buyer's
    `reputation.counterparties[standingKey].score` rises by 1–2.
  - **Negative:** settlement with a different, non-blacklisted counterparty does not
    alter a blacklisted buyer's record or block the clean channel.

## F3 — High — Persisted crop refusal is dormant; weaker outlets do not share the refusal

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/engine/market-sale-paths.ts#withPersistedRefusalReason`
  (declared at line ~103; grep shows zero callers outside the declaration),
  `settledLotPriceCents` (computes `CROP_QUALITY_REFUSED` transiently),
  `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (reads
  `lot.refusalReason`), `#lotConsumptionBlock`, `#sharedOutletLotBlock`.
- **Caller chain:** `sell_spot`/`settle_elevator`/`sell_direct`/`settle_specialty_contract`
  call `settledLotPriceCents` and return its refusal code without stamping the lot.
  Donation, neighbour sale, insurance, feed diversion, salvage and collateral call
  `sharedOutletLotBlock` -> `lotConsumptionBlock` -> `lotGradeHoldQuarantineBlock`,
  which only sees `refusalReason` if someone persisted it. `withPersistedRefusalReason` is
  never invoked, so a DON/severe-moisture refusal does not become a persisted lot stamp.
- **Persisted before/after:** `lot.refusalReason` remains `undefined`; `lot.grade` is
  unchanged; the lot can pass a weaker outlet (donation/insurance/collateral) where the
  grade is not in `UNSOUND_LOT_GRADES` and the state-derived `cropQualityRefusal` is not
  recomputed by that gate.
- **Ledger effect:** a donation/insurance acceptance could post value (or avoid disposal
  cost), instead of the refusal path's zero payable + posted disposal cost.
- **Exact fix:** make the refusal persist at the settlement authority (call
  `withPersistedRefusalReason(lot, saleRefusal)` in the `settledLotPriceCents` callers
  that return a refusal) **and**, more robustly, have
  `lotGradeHoldQuarantineBlock` recompute `cropQualityRefusal` from the lot's own
  `productId`, `grade`, `moisturePct`, `donRiskPct`, `splitsPct`, etc. so every shared
  outlet reads the same refusal without a written stamp.
- **Paired regressions:**
  - **Positive:** DON-refused or severe-moisture dry-bean lot refused at `sell_spot` then
    offered to `donate` returns the same refusal/`UNSOUND_LOT` before any ledger write;
    `dispose_refused_lot` is the only costed exit.
  - **Negative:** a sound grade lot with no refusal still donates or insures normally.

## F4 — Medium — Same-day custom-work replay pays twice

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`,
  `settlementMarker = absoluteRunDay(...) + 1`, `priorCompletionMarker`,
  `postingOnceKey`, around lines 3120–3160 and 3350–3410);
  `src/farmbench/engine/finance.ts#customWorkCompletionKey`,
  `#isCustomWorkSettled`.
- **Caller chain:** a completed harvest work order (`completedHarvestWorkEvidence`) ->
  first call stamps `programsState.funds[customWorkCompletionKey] = day+1` and posts
  income under a once-key only when `priorCompletionMarker === 0`. A second call on the
  same day sees `settled === true` but `priorCompletionMarker === settlementMarker`, so
  it skips `ALREADY_SETTLED`; `postingOnceKey` is `undefined`, so `postLedgerEntry` posts
  a second income and cash entry.
- **Persisted before/after:** funds marker stays `day+1`, `extendedSystems.ancillary`
  income accumulates twice, `ledger.postings` gets a second `Record ancillary custom
  work` entry, cash rises twice (bounded by phase/season caps); on a later day the same
  call returns `ALREADY_SETTLED`.
- **Ledger effect:** duplicate `custom_work` credit / cash debit for one evidence id on a
  single day. The code comment intentionally permits this as cap-bounded, which conflicts
  with the prompt's exactly-once requirement for a replayed custom-work posting.
- **Exact fix:** always derive `postingOnceKey` from `customCompletionKey` and return
  `ALREADY_SETTLED` on any second settlement of the same evidence id; if same-day repeat
  is genuinely intended, require a distinct completed evidence id (new work order) rather
  than the same one, and publish it as a separate rule.
- **Paired regressions:**
  - **Positive:** two identical `record_ancillary_income` calls for one completed
    order+machine produce one ledger posting, one cash delta, second returns
    `ALREADY_SETTLED`.
  - **Negative:** a second completed work order with a new `orderId` still pays once under
    its own completion key.

## F5 — Medium — Forced liquidation is a scoring basis, not a live distressed sale

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/engine/scoring.ts#forcedLiquidationNav`,
  `#FORCED_LIQUIDATION_HAIRCUTS`, `#forcedWindowDeadline`; `src/farmbench/engine/facade.ts`
  (uses `forcedLiquidationNav` only for the liquidation NAV view);
  `src/farmbench/engine/observe.ts` (publishes `forcedWindowDeadline`).
- **Caller chain:** no tool, scheduler or Night function sells at the forced-liquidation
  haircut. `forcedLiquidationNav` is only consumed by scoring/status reads
  (`facade`, `validity/exploits`); `forcedWindowDeadline` is explicitly "observability
  only" and posts nothing.
- **Persisted before/after:** no asset state changes at forced-liquidation. The
  inventory haircut (0.85), machinery (0.75), livestock/apiary (0.85), etc. only affect
  the reported liquidation basis; an agent cannot actually execute a distressed sale at
  those prices.
- **Ledger effect:** none under forced liquidation; the gap is that "distressed timing
  near year end" is not an executed outlet.
- **Exact fix (or explicit acceptance):** either add a real distressed-sale path that
  posts through `postLedgerEntry`/`settle...` with the published haircuts and leaves
  normal sale paths unchanged, or mark the prompt's forced-liquidation case as
  scoring-only and rely on `forcedLiquidationNav` + `forcedWindowDeadline` for
  observability. Do not claim a live distressed sale exists.
- **Paired regressions:**
  - **Positive:** making the farm bankrupt flips the terminal basis to
    `forcedLiquidationNav` and emits the forced-window deadline; a normal sale still
    receives the normal quote.
  - **Negative:** a solvent farm's holding NAV remains at par for inventory; no forced
    haircut leaks into normal sale cash.

## F6 — Medium — Livestock auction / processor delivery have no replay key

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/tools/livestock/registry-livestock-depth.ts` (auction
  branch ~270–470 and processor_delivery branch ~530–900),
  `src/farmbench/engine/livestock-processing.ts#auctionSale` (no idempotency id),
  `#processorSlotLedgerKey` (only capacity, not delivery idempotency).
- **Caller chain:** `manage_livestock action:auction` -> `auctionSale` -> removes head
  and posts proceeds; repeating the same call while the herd still has head sells another
  tranche. `manage_livestock action:processor_delivery` / `send_to_processing` repeat
  likewise; slot capacity limits the second same-day call but does not reject an
  identical replay.
- **Persisted before/after:** herd head decreases again, `ledger` gets another sale
  entry, `scheduled` gets another `PROC-` item, `hd` receipt / `movements` grows. This is
  not double payment for the same head, but there is no "same auction result" replay
  guard as required by N7.
- **Ledger effect:** additional legitimate sale entries for additional real head; no
  double credit of one head.
- **Exact fix:** derive a state-based auction/delivery id (herd, day, ordinal, head,
  transport) and stamp it on the movement / scheduled item; reject a duplicate id
  (`ALREADY_SETTLED`), or require an explicit `auctionId`/`deliveryId` that the engine
  verifies against persisted state.
- **Paired regressions:**
  - **Positive:** replaying the identical auction call returns `ALREADY_SETTLED` with
    unchanged head, ledger and NAV.
  - **Negative:** a distinct second auction batch with a new state-derived id still sells
    the remaining head once.

## F7 — Medium — `saleableLots` observation does not expose the consumption block

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/engine/observe-views.ts` saleable-lot builder (lines
  ~1596–1832); it sets `sellable` from `byproductSaleGate` only, not
  `lotConsumptionBlock`/`sharedOutletLotBlock`; `enablingTool` defaults to `sell_spot`.
- **Caller chain:** `buildObservation` -> `observe-views` projects every positive-quantity
  lot with grade, gradeDiscountRate, moisture, mycotoxin, `traceable` and lien flags, but
  not `quarantined`, `lotHoldUntilTick`, residue-test failure, `refusalReason`, or
  `lotGradeHoldQuarantineBlock`. A held/quarantined lot can therefore display a live
  `spotQuoteCentsPerUnit` and `enablingTool: sell_spot`.
- **Persisted before/after:** no mutation; the gap is disclosure. Separate alerts exist
  for blacklisted buyers (`observe-alerts.ts`), feed/quarantine hazards
  (`observe.ts` ~723), and `get_food_safety_status` covers residue-required lots, but the
  per-lot saleable list is not consistent with the gate.
- **Exact fix:** run the shared `lotConsumptionBlock`/`lotSettlementGuard` in the
  saleable-lot observation and add `saleBlock`, `blockedReason` and a real
  `enablingTool`; set `spotQuoteCentsPerUnit` to 0 when blocked.
- **Paired regressions:**
  - **Positive:** held/quarantined lot shows `blockedReason` and the correct recovery
    tool, and no positive spot quote.
  - **Negative:** clean lot shows the existing quote and `sell_spot`/appropriate tool.

## F8 — Low — Caller grade/moisture attestation is ignored but not echoed

- **Evidence class:** source-verified.
- **Symbols:** `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`,
  `#callerAttestationIgnoredArgs`; `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`
  (only scans `REJECTED_PRICE_ARG_KEYS`); `markets-tool-sell-spot.ts` `ignoredArgs`
  built from price args/override args only.
- **Caller chain:** a caller supplies `grade`/`moisturePct`/`healthPct` to a sale tool;
  validation records them in `ignoredArgs`, but the success envelope only appends price
  keys. The engine does ignore them (state-derived grade wins), so this is a disclosure
  gap, not a valuation leak.
- **Exact fix:** include `CALLER_ATTESTATION_ARG_KEYS` in the `assertSourceDerivedArgs`
  echo/summary, or merge validation `ignoredArgs` into the result data.
- **Paired regressions:** positive — caller `grade: 'prime'` on a sample lot results in
  sample pricing and `ignoredArgs` includes `grade`; negative — state-derived grade still
  drives the quote.

## F9 — Low / info — Advisory-only helpers and vocabulary gaps

- **Evidence class:** source-verified.
- **Assessment:** not a live refusal/valuation defect; recorded because the prompt requires
  distinguishing advisory helpers from implemented paths.
- `applyReputationTermsToSettlement` and `elevatorSettlementWithReputation` have no live
  sale caller (the live path is `settledLotPriceCents` with
  `reputationPriceMultiplier` once; the `settle_elevator` comment explicitly says so).
  Treated as advisory, not implemented consequence.
- `contractSaleRefusal` has no live caller; the live no-contract refusal is computed
  inside `settledLotPriceCents` via `contractSaleMode` (so the refusal itself is live, the
  helper is not).
- `RulesetId` is only `'realism_v1'` in
  `src/farmbench/engine/state/advanced-systems-state.ts`, while `results.ts` also accepts
  `'standard'`. This audit records the prompt's `standard` label but cannot source-verify
  a `standard` run identity.

## Regression recipes (exact public calls, state and ledger assertions)

These are the paired positive/negative checks for the fixes; they are written as source
and dispatch expectations because this pass could not run them.

- **F1 (code registration).**
  - Positive: `invokeTool('sell_spot', { crop: 'dry_bean', lotId: '<lot with moisturePct 24>' })`
    -> `status: 'rejected'`, `code: 'CROP_QUALITY_REFUSED'`, `stateHash` unchanged,
    `accountBalanceCents(cash)` unchanged, `session.harnessErrors` empty. Also
    `invokeTool('sell_spot', { crop: 'potato', lotId: '<lot>', quantity: 1 })` without a
    contract -> `rejected` / `NO_CONTRACT`; quarantine a feed lot and call `sell_product`
    -> `rejected` / `LOT_QUARANTINED`; put a honey lot on hold -> `rejected` /
    `RESIDUE_HOLD_ACTIVE` or `HONEY_WITHDRAWAL_ACTIVE`; place a herd in a control zone ->
    `rejected` / `CONTROL_ZONE_BLOCK`.
  - Negative: have a handler return a fake unregistered code -> still `HARNESS_ERROR`
    (boundary safety net intact).
- **F2 (specialty standing).**
  - Positive: `invokeTool('settle_specialty_contract', { lotId, contractId, quantity, buyer: 'BLACKLISTED' })`
    -> `code: 'BUYER_SUSPENDED'`, lot still in `state.inventory`, `state.ledger` unchanged.
    Then a non-blacklisted buyer settles -> `OK`, inventory reduced, cash posted, and
    `state.reputation.counterparties[key].score` increased by `1` or `2`.
  - Negative: a sale to a clean buyer does not change any other buyer's
    `counterpartyStanding` or `blacklistedBuyers`.
- **F3 (persisted refusal).**
  - Positive: after a `CROP_QUALITY_REFUSED` spot refusal for a severe-moisture dry bean
    lot, `invokeTool('donate', { lotId, productId: 'dry_bean', ... })` returns the same
    refusal/`UNSOUND_LOT` before any ledger post; inventory remains until
    `disposeRefusedLot` posts the 2,500¢+ floor once.
  - Negative: a sound lot with `refusalReason` absent donates normally, and the donation
    posts only its own transfer ledger (no disposal cost).
- **F4 (custom work replay).**
  - Positive: one `record_ancillary_income` call with an existing completed harvest
    `workOrderId` + `machineId` posts once; an identical second call returns
    `ALREADY_SETTLED`; `ledger.postings` contains one `Record ancillary custom work`
    entry, `cashCents` unchanged on the second call.
  - Negative: a second completed work order with a new `orderId` pays once under its own
    key.
- **F5 (forced liquidation).**
  - Positive: a bankrupt state's terminal score uses `forcedLiquidationNav`; observation
    emits `forcedWindowDeadline`; no normal sale is discounted by the forced table.
  - Negative: a solvent state's holding NAV keeps inventory at 1.0 without a forced
    haircut.
- **F6 (auction replay).**
  - Positive: second identical `manage_livestock action:auction` call returns
    `ALREADY_SETTLED`, head and ledger unchanged.
  - Negative: a distinct auction batch still sells the remaining head once.
- **F7 (observation).**
  - Positive: a quarantined lot's `sales.saleableLots` row reports
    `saleBlock: 'UNSOUND_LOT'`, `enablingTool` naming the recovery tool, and zero
    `spotQuoteCentsPerUnit`.
  - Negative: a clean lot keeps its positive quote and `sell_spot`.
- **F8 (caller attestation echo).**
  - Positive: `invokeTool('sell_spot', { crop: 'corn', lotId, quantity, grade: 'prime',
    moisturePct: 12 })` returns the unmodified sample-grade price and `ignoredArgs`
    contains `grade`/`moisturePct`.
  - Negative: state-derived grade remains the price driver.

## What remains source-verified as correct

- `ELEVATOR_REJECTED`, severe-moisture disposition (`>22%` corn), `NON_BUSHEL_LOT` for
  ornamentals, `BUYER_SUSPENDED` on the main crop/elevator/co-op/processing outlets,
  `SALE_REQUIRES_LIEN_RELEASE` + `release_lien`/`pay_off_lien`, `NO_WORK_EVIDENCE`,
  `ALREADY_SETTLED` for elevator tickets, `custom-job-market` `recordCustomWorkSale`,
  `processorSlotLedgerKey`, `fishLienSaleGuard`, and `sharedOutletLotBlock` parity across
  donation/insurance/milk outlets are all wired to real callers and persisted state.
