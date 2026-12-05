# Findings and fixes - food-safety and traceability farmer

All findings are source-verified from current code unless labelled otherwise. Prior
finding IDs are historical leads only; each was re-checked against current source.
No source, test, catalog, config, `lat.md/` or prompt file was modified.

## Critical

None.

## High

### FS37-H1 - Species-wide withdrawal in the `sell_product` pre-test can permanently condemn a clean lot (prior lead H-37-1, still open)

- **Evidence class:** source-verified. Prior ID H-37-1 is historical.
- **Where:** `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`
  (`:75-100`, species fallback at `:93-99`); `src/farmbench/tools/registry/markets.ts`
  `sell_product` pre-test (`:842-859`); consumed again by
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`:679-718`).
- **Problem:** the pre-test calls `matchingWithdrawalActive` without source-herd ids,
  so any herd of the product's species with an active withdrawal raises residue risk
  to 0.65. `withPersistedResidueResults` then stamps the seeded result on every lot
  of that product before `sellLivestockProduct` performs its lineage-specific
  withdrawal re-check. A clean lot can be stamped failed, and the stamp is permanent
  (FS37-M3).
- **Fix:** derive `sourceHerdIds` per lot with `lotSourceHerdIds(lot, state.inventory)`
  and pass `withdrawalActiveForLot` into the pre-test, mirroring
  `livestockResidueTest` in `engine/livestock-sale-gate.ts:185-225`; alternatively,
  persist the pre-test outcome only after the lineage withdrawal gate passes.
- **Positive regression:** a clean layer flock plus a second layer flock under
  treatment; selling eggs from the clean herd's lot performs the test with
  withdrawal inactive and the lot stays saleable.
- **Negative regression:** eggs whose own source herd is under withdrawal are still
  rejected with `WITHDRAWAL_ACTIVE`/residue risk and are never stamped clean.

### FS37-H2 - Donation and neighbour outlets do not enforce herd withdrawal on raw animal products

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/community.ts#donationOutletDecision` (`:280-302`)
  and `#neighbourSaleBlock` (`:388-453`); `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`
  (`:816-857`, `withdrawalActive: false` at `:845`).
- **Problem:** the shared lot gate never reads herd treatments. A raw egg or milk
  lot from a herd inside an antibiotic withdrawal can be donated to the food bank or
  sold to a neighbour because the lot itself carries no withdrawal hold. The comment
  says herd-based outlets funnel through `livestockSaleGate`, but donation and
  neighbour trade are lot-based and do not call it.
- **Fix:** in `sharedOutletLotBlock`/`lotConsumptionBlock`, for products in
  `PRODUCT_RESIDUE_SPECIES` derive the lot's source herd ids and call
  `matchingWithdrawalActive`; return a `RESIDUE_HOLD_ACTIVE` block with
  `enablingTool: 'get_food_safety_status'`. Alternatively stamp a herd-derived
  `lotHoldUntilTick` at collection and keep the lot gate authoritative.
- **Positive regression:** donating eggs/milk from a treated herd is refused with a
  specific code; the same lot after withdrawal is accepted.
- **Negative regression:** a crop lot with no herd lineage is unaffected.

## Medium

### FS37-M1 - Same-tick treatments on one herd share a treatment id

- **Where:** `src/farmbench/engine/livestock-health.ts#recordTreatment` (`:142-170`,
  id at `:163`); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`
  (`:1082-1088`, precision replacement at `:1133-1138`).
- **Problem:** the id is `TRT-<groupId>-<startedTick>` and `treatLivestock` passes no
  suffix. Two treatments in the same tick collide; the precision record of the first
  is replaced and `blockingTreatmentId` becomes ambiguous.
- **Fix:** pass a unique suffix from a per-herd monotonic sequence (or the product
  id) into `recordTreatment`'s `idSuffix`; validate uniqueness of
  `herd.treatments[].id` in `invariants-foundation.ts`.
- **Positive regression:** treating the same herd twice in one tick yields two
  distinct ids and two precision records.
- **Negative regression:** a replayed identical call is still deduplicated by the
  dispatcher idempotency key rather than by id collision.

### FS37-M2 - A rejected residue sale keeps docking buyer standing after the fine is posted

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (`:723-805`, standing write at `:784-787`).
- **Problem:** `alreadyPosted` suppresses the second fine and violation, but the
  returned state always sets `counterpartyStanding.livestock_buyer` to
  `buyerStanding - 10`. Every retry of the same failing sale loses another 10 points.
- **Fix:** only apply the standing delta when `!alreadyPosted`, and key the standing
  change with the same `fineKey`.
- **Positive regression:** first failed attempt docks 10; a retry with the same lot
  and year docks nothing further.
- **Negative regression:** a different failing lot or a new year still docks once.

### FS37-M3 - A failed residue result can never be re-tested or cleared

- **Where:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (`:209`),
  `#residueTestAcrossLots` (`:329-334`); `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`
  (`:111-127`) and `#cancelResidueTest` (`:274-298`).
- **Problem:** a persisted result short-circuits every future draw, the lab returns
  `alreadyTested` with no fee, and cancellation never erases. The only cure is
  disposal at 2,500c. Combined with FS37-H1 this can condemn a lot for a withdrawal
  that never applied to it.
- **Fix:** add a paid, state-gated re-test (for example `clear_residue_result`) that
  requires the source herd to be outside withdrawal and charges
  `RESIDUE_TEST_FEE_CENTS`; model it on `clearApiaryResidueViolation`
  (`food-safety.ts:977-997`).
- **Positive regression:** a lot stamped during a withdrawal can be re-tested after
  the withdrawal ends and pass.
- **Negative regression:** a lot whose herd is still under withdrawal cannot be
  cleared.

### FS37-M4 - Finished-good live withdrawal misses origin-only lineage

- **Where:** `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`
  (`:433-468`, source herd read at `:449-455`); `#sourceWithdrawalUntilTick`
  (`:413-430`); `src/farmbench/engine/food-safety.ts#lotSourceHerdIds` (`:102-129`).
- **Problem:** the sale gate reads only `sourceLot.sourceHerdId`, while lineage also
  lives in `origin.herdId` and deeper `processedFromLotId` hops. For a `processed_*`
  product with an empty source list, `matchingWithdrawalActive` returns false
  (`food-safety.ts:87-90`), so a treatment started after processing is not seen.
- **Fix:** derive `sourceHerdIds` with `lotSourceHerdIds(sourceLot, state.inventory)`
  and re-derive the latest withdrawal end from live herds at sale time rather than
  trusting only `batch.sourceWithdrawalUntilTick`.
- **Positive regression:** treating the source herd after processing blocks the
  finished-good sale.
- **Negative regression:** an unrelated herd's withdrawal does not block a lot with
  complete lineage to a clean herd.

### FS37-M5 - `record_chain_audit` reports success for rejected evidence

- **Where:** `src/farmbench/engine/chain-audit.ts#recordChainAudit` (`:115-189`,
  silent returns at `:129` and `:130-135`); `src/farmbench/tools/registry/foundation.ts`
  `record_chain_audit` handler (`:1096-1153`).
- **Problem:** an `evidenceTool` outside the duty's tool list returns the unchanged
  state, but the wrapper returns `OK` and echoes the requested `status`; `record`
  may be an unrelated older row. `status` is also echoed even when the engine stored
  `missing`.
- **Fix:** return a discriminated result from `recordChainAudit`
  (`{ok:false, code:'EVIDENCE_TOOL_MISMATCH'|'UNKNOWN_DUTY'}`) and surface
  `VALIDATION_ERROR` in the wrapper; report `record.status` as the authoritative
  result.
- **Positive regression:** an invalid evidence tool returns `VALIDATION_ERROR` and
  no row is written.
- **Negative regression:** a valid complete audit with evidence still writes a
  complete row.

## Low

### FS37-L1 - `finishedGoodSaleBlock` declares `sourceHerdIds` but ignores it

- **Where:** `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` (`:414-424`).
- **Problem:** the input field is never read, so callers passing lineage get no
  effect and may believe withdrawal was lineage-scoped.
- **Fix:** either remove the field from the input type and all call sites, or use it
  to call `matchingWithdrawalActive` instead of the boolean.
- **Positive regression:** a type-level test that the input no longer advertises an
  unused field.
- **Negative regression:** existing callers with a boolean keep their behaviour.

### FS37-L2 - Prompt-referenced design docs are absent from `lat.md/`

- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` (prompt §1).
- **Problem:** only archived copies exist under `latest_plans/archive/`.
- **Fix:** restore current versions in `lat.md/` or update the prompt references.
  (Documentation change only; not made during this audit.)
- **Positive regression:** `lat check` resolves every prompt-referenced path.
- **Negative regression:** n/a.

### FS37-L3 - `residueTestOutcome` accepts an unused `clock`

- **Where:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (`:198-208`).
- **Problem:** `clock` is in the input type but the stable coordinate does not use
  it. Harmless, but it suggests a time-dependent draw that does not exist.
- **Fix:** remove `clock` from the input and update the four call sites, or document
  that the coordinate is deliberately time-stable.
- **Positive regression:** same lot id yields the same result across days (already
  true).
- **Negative regression:** none.

## Prior-finding status

| Prior ID | Claim | Current status |
| --- | --- | --- |
| H-37-1 | `matchingWithdrawalActive` species-falls back when raw-sale callers omit `sourceHerdIds` | **Still open** - confirmed at `food-safety.ts:93-99`; amplified by the persisted pre-test (FS37-H1) |
| M-37-3 | multi-outlet finished-good parity | Not re-reported; `finishedGoodSaleGate` is called from four outlets (`market-channels`, `markets-specialty`, `market-system`, `markets`) |
| L-37-4 | buyer-test preview | Not reproduced; `get_food_safety_status` reports present state only (`w3-read-tools.ts:480-481`) |
