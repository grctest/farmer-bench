# Findings and fixes — food-safety residue lab

Source-first, read-only audit. Every finding below was re-derived from current `src/`; no runtime probe was authorized. Severity: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

| ID | Severity | One-line finding |
|---|---|---|
| FSL-01 | Critical | No agent-invocable residue-test service: `residueTestRequired`/`residueTestOutcome` are library exports only; no test/fee/booking/cancel tool exists. |
| FSL-02 | High | Multi-lot sales are gated on a single lot; the aggregate `residueTestAcrossLots` result is persisted but never checked at sale. |
| FSL-03 | High | `RESIDUE_TEST_FINE_CENTS` re-posts on every rejected sale attempt (no once-only marker), draining cash. |
| FSL-04 | Medium | `get_residue_status` uses "any herd in withdrawal" instead of product-matched withdrawal, so the preview can report false failure risk/fines. |
| FSL-05 | Medium | `milk_test` description advertises a residue readout but returns no residue field. |
| FSL-06 | Medium | `apiarySaleBlocked` ignores `chemicalResidueViolation`; an unresolved residue issue only downgrades honey grade/standing, not sale eligibility. |
| FSL-07 | Medium | Raw-product lot lineage only raises probabilistic foreign-matter risk; only finished goods and honey neighbour trades hard-block on lineage. |
| FSL-08 | Medium | Calibrated 18–28 d / 5–7 d / 72–96 h antibiotic windows are not the live treatment clock; main table uses fixed ticks (mastitis 96 ticks = 24 d, not 96 h). |
| FSL-09 | Low | Persisted `residueTestResult` and `lotHoldUntilTick` are unvalidated seams (undeclared/cast-on lot; no invariant). |
| FSL-10 | Low | No residue-test-specific NAV adjustment; `traceabilityCreditCents` is a generic verification credit, not driven by residue lineage. |

---

## FSL-01 — Critical — no agent-invocable residue-test service

**Evidence (source-verified).** `residueTestRequired` (`src/farmbench/engine/food-safety.ts:42`) and `residueTestOutcome` (`:119`) are exported as public library symbols (`src/farmbench/public/engine.ts:763-764`, `src/farmbench/public/engine-operations.ts:46-47`) but no `ToolDefinition` declares their names or an action that buys a result (`grep` across `src/farmbench/tools/**`). The only residue-lab-adjacent tools are read-only: `get_food_safety_status` (`tools/registry/w3-read-tools.ts:358`), `get_residue_status` (`tools/registry/quotes.ts:648`), `milk_test` (`tools/registry/observability.ts:675`). There is no fee constant, booking, lead time, cancellation or service-ID argument (`tools/input-schema-fallbacks.json`: no `testKind`/`labId`/`fee` keys). The result is an automatic seeded buyer draw inside sale handlers (`tools/livestock/registry-livestock-sales.ts:457`).

**Why it matters.** The persona's defining action — buy a residue result, then check the gate — cannot be performed. The agent can only read status and trigger a sale whose outcome is decided by a deterministic draw. Advertised capability "lab testing service" is dead as a tool surface.

**Exact fix.** Add a single provider-visible tool (e.g. `run_residue_test`, domain `observe`/`livestock`, phase `M/A/E`) in a new entry array wired into `TOOL_REGISTRY` (`tools/registry.ts:113-193`): hand-written `inputSchema` admitting `lotId`/`productId`, `testKind` (`antibiotic-screen|foreign-matter`), and `sampleId`; handler calls `residueTestOutcome` with state-derived seed/withdrawal/traceability, persists via `withPersistedResidueResults` (`food-safety.ts:272`), and posts a rule-derived fee from a new `RESIDUE_TEST_FEE_CENTS` constant via `postLedgerEntry`. Add a `cancel_residue_test` action with a non-destructive `UNKNOWN_LOT`/`ALREADY_TESTED` code. Keep the sale-time gate consuming the persisted result (fix FSL-02) so a test cannot be bypassed.

**Positive regression.** A fixed-seed run: treat a dairy cow, wait out withdrawal, call `run_residue_test(lotId, testKind='antibiotic-screen')`, observe a persisted result and a single fee posting, then sell the lot and see the gate consume that exact persisted result.

**Negative regression.** Calling `run_residue_test` during active withdrawal returns a specific `WITHDRAWAL_ACTIVE` rejection and posts no fee; re-calling the same `(lotId,testKind)` returns the same result and does not double-charge; a caller-supplied `passed:true` argument is ignored/rejected.

---

## FSL-02 — High — multi-lot gate tests only one lot

**Evidence (source-verified).** `livestockResidueTest` (`engine/livestock-sale-gate.ts:109-129`) selects a single lot (`input.lots.find(qty>0) ?? lots[0]`, `:115-116`) and calls `residueTestOutcome` once. `sellLivestockProduct` computes `availableQuantity` as the sum of all lots (`tools/livestock/registry-livestock-sales.ts:396-399`) and deducts across all lots (`:819+`). `residueTestAcrossLots` (`food-safety.ts:220-269`) tests every saleable lot and aggregates `failedLotIds`, but `markets.ts` `sell_product` only persists its result (`tools/registry/markets.ts:631-648`) and never checks `passed` before delegating to `sellLivestockProduct`. Thus a contaminated second lot can ship while only the first is tested.

**Exact fix.** In `sellLivestockProduct` (`registry-livestock-sales.ts:457`), replace the single-lot `livestockResidueTest` call with `residueTestAcrossLots({ seed, productId, clock, withdrawalActive: matchingWithdrawalActive(...), lots })` and gate on `outcome.passed`, returning `RESIDUE_REJECTED` with `failedLotIds` when false. Mirror this in `livestockResidueTest` itself so any outlet using it is consistent, and remove the unused persist-only result in `markets.ts:631-648` (or make the persisted result authoritative in both paths). Add an invariant that every `residueTestResult` on a saleable lot is well-formed.

**Positive regression.** Two lots of `milk` where lot B draws a residue failure: `sell_product` of quantity spanning both lots returns `RESIDUE_REJECTED` and moves no inventory/cash.

**Negative regression.** A single clean lot still settles; an empty first lot with a contaminated second lot does not hide the failure (currently `residueTestAcrossLots` already filters `quantity>0`, so the fix preserves that guard).

---

## FSL-03 — High — residue fine is not once-only

**Evidence (source-verified).** The rejection branch (`tools/livestock/registry-livestock-sales.ts:463-528`) calls `recordViolation` (`:467`) and posts `postLedgerEntry` fines/cash (`:471-490`) on every failing sale, gated only by `cashCents >= fineCents`. No per-lot/per-sale marker exists (contrast `livestockEvasionFines` in `engine/livestock-sale-gate.ts:33,184-228`). The dispatcher idempotency key includes round (`runner/dispatcher.ts:775-792`), so a retry in a later round re-executes with a fresh key and re-posts the fine. `recordViolation` appends duplicate violations (`engine/compliance.ts:826-834`).

**Exact fix.** Add an `extendedSystems.marketSalePaths.residueFinePosted?: Readonly<Record<string, true>>` keyed by `${productId}:${lotId}:${yearIndex}` (declare in `engine/state/types.ts` and validate in `state/invariants.ts`), check it in the rejection branch before posting, and set it atomically with the ledger post. Derive the `recordViolation` id from the same key to avoid duplicate rows. Alternatively call a shared `postResidueFine(state, key, fineCents)` helper used by every outlet.

**Positive regression.** Two failed `sell_product` attempts on the same failing lot in different rounds post exactly one 30,000-cent fine and one violation row.

**Negative regression.** A genuinely new lot (different key) in the same year can still be fined; a sale with insufficient cash posts no fine and leaves no "already posted" marker.

---

## FSL-04 — Medium — preview uses "any herd" withdrawal

**Evidence (source-verified).** `get_residue_status` (`tools/registry/quotes.ts:671-679`) sets `withdrawalActive: state.livestock.some(h => herdWithdrawalActive(h, ticks))` — any herd — whereas the actual sale gates use `matchingWithdrawalActive(state.livestock, product, ticks)` (`food-safety.ts:70-90`; `livestock-sale-gate.ts:122-126`; `markets.ts:641-645`). With a treated sheep and an untreated dairy cow, previewing `milk` reports 65% residue risk and a 30,000-cent fine risk, but the sale gate sees no dairy withdrawal and passes.

**Exact fix.** In `quotes.ts:675-677`, replace the `some(...)` with `matchingWithdrawalActive(state.livestock, productId, state.clock.ticks)` (and pass `sourceHerdIds` for processed goods from the lot lineage). Reuse the identical helper the sale path uses so preview and gate cannot diverge.

**Positive regression.** With only a treated sheep, `get_residue_status(productId='milk')` reports `withdrawalActive:false`, `riskPct:0`; selling milk is not fined on withdrawal grounds.

**Negative regression.** With a treated dairy cow, `get_residue_status('milk')` reports 65% risk and the fine, matching the sale outcome.

---

## FSL-05 — Medium — `milk_test` advertises residue but returns none

**Evidence (source-verified).** Description at `tools/registry/observability.ts:680` says "Lab milk quality per cow plus tank aggregate: fat, protein, SCC, residue." The return object (`:746-769`) contains `bulkScc`, `milkFatPct`, `milkProteinPct`, `tankLbDay`, `dumpedLbDay`, per-cow rows — no `residue` key. The word `residue` appears nowhere else in the tool body (only `:1184` crop residue). `dairyPerCow` has no residue output.

**Exact fix.** Either add a real per-cow/tank residue field computed from persisted treatment withdrawal state (e.g. `residueRiskPct` from `herdWithdrawalActive` / `withdrawalTicksRemaining`) to the `milk_test` return, or remove "residue" from the description at `observability.ts:680`. Prefer the former for the lab entity; expose `residueScreen: 'REQUIRED'|'CLEAR'` with `enablingTool: 'get_residue_status'`.

**Positive regression.** `milk_test` on a treated dairy herd returns a residue-risk field that matches `get_residue_status('milk')`.

**Negative regression.** `milk_test` on an untreated herd returns a clear screen and no fine implication.

---

## FSL-06 — Medium — apiary block ignores chemical residue violation

**Evidence (source-verified).** `apiarySaleBlocked` (`food-safety.ts:397-411`) checks only `honeyWithdrawalUntilTick` via `honeyLotHoldUntilTick`/`lotHoldActive`. `chemicalResidueViolation` is set by forced apiary treatment (`tools/livestock/registry-livestock-bees-actions.ts:578-580`) and consumed only for honey grade (`engine/apiary-quality.ts:611`) and buyer-standing residue count (`tools/livestock/registry-apiary-harvest.ts:280,299`, `engine/specialty-contracts.ts:112-119`). No sale gate reads it as a block.

**Exact fix.** Extend `apiarySaleBlocked` (`food-safety.ts:397`) to return true when any colony of the sale lineage has `chemicalResidueViolation === true` (with a distinct reason code `HONEY_RESIDUE_VIOLATION` and enabling tool for disposal/re-sample), or add a dedicated `honeyResidueBlocked` helper called in `honeyTradeBlocked` (`registry-apiary-harvest.ts:35`), `neighbourSaleBlock` (`community.ts:214`), `markets.ts:613`, `market-channels.ts:493`, and `sellLivestockProduct` honey branch (`registry-livestock-sales.ts:312`). Define a clearance path (disposal lot or verified re-sample) so the block is recoverable.

**Positive regression.** A forced-treated colony with `chemicalResidueViolation` cannot sell honey until the residue issue is cleared, across all outlets.

**Negative regression.** Clean colonies with no violation and no withdrawal still sell honey.

---

## FSL-07 — Medium — lineage is probabilistic for raw products

**Evidence (source-verified).** `traceabilityComplete` (`food-safety.ts:297-320`) requires a stable id/product plus an origin. In `residueTestOutcome`, untraceable lots only raise `foreignMatterRisk` to 0.2 (`:113,143-146`); they are not hard-blocked. Only `finishedGoodSaleBlock` (`:329-339`), `neighbourSaleBlock` for honey (`community.ts:229-234`) and value-added batches (`value-added-processing.ts:269`) hard-block on lineage. The persona expects lineage proved on *every* sale.

**Exact fix.** Add a hard `TRACEABILITY_INCOMPLETE` rejection in `sellLivestockProduct` before the residue draw for any residue-tested raw product whose lot fails `traceabilityComplete` (`registry-livestock-sales.ts:456`), mirroring the finished-good gate; keep the probabilistic foreign-matter draw as an additional check for traceable lots. Ensure lot minting paths harvest/extract always write an origin so the gate is reachable but not permanently blocking.

**Positive regression.** A raw milk lot with no `seedLotId`/`origin`/`processedFromLotId` is rejected with `TRACEABILITY_INCOMPLETE` and no cash moves.

**Negative regression.** A lineaged lot passes the lineage gate and is judged only by the residue draw.

---

## FSL-08 — Medium — calibrated withdrawal bands not wired to treatment clock

**Evidence (source-verified).** `ANTIBIOTIC_WITHDRAWAL_DAYS` (`engine/calibrated-livestock.ts:400-406`) publishes injectable 18–28 d, feed 5–7 d, milk discard 72–96 h, with midpoint helpers (`:410-431`). The main treatment table `TREATMENT_PRODUCT_RULES` (`engine/livestock-husbandry.ts:774-831`) uses fixed ticks: mastitis 96, antibiotic-la 72, antibiotic 48, wormer 48, sedative 120. The only calibrated consumer is `herd-health-programme.ts:224` (`(milkDiscardMaxHours/24)*4 = 16` ticks). With 4 ticks/day, mastitis 96 ticks = 24 days, not the documented 96 hours (16 ticks); antibiotic 48 ticks = 12 days, outside the 5–7 d feed window (20–28 ticks). Helpers are re-exported by `engine/livestock-reportable.ts:3-9` but have no other live caller.

**Exact fix.** In `applyTreatment` (`engine/livestock-husbandry.ts:859-1023`), derive `withdrawalTicks` from `ANTIBIOTIC_WITHDRAWAL_DAYS` by product route: injectable → `injectableWithdrawalDays()*4`, medicated feed → `medicatedFeedWithdrawalDays()*4`, mastitis/intramammary → `Math.round(milkDiscardHours()/6)` (ticks are 6 h), keeping over-dose extensions (`livestock-husbandry.ts:929-1019`). Publish the chosen band in the treatment record and status readout.

**Positive regression.** A mastitis treatment writes 16 withdrawal ticks; `get_food_safety_status` shows ~4 days (`ticksRemaining`) and milk can be sold after the window.

**Negative regression.** An injectable treatment writes 88–112 ticks (22–28 d), and a sale before that returns `WITHDRAWAL_BLOCKED`.

---

## FSL-09 — Low — persisted residue result and lot hold are unvalidated seams

**Evidence (source-verified).** `withPersistedResidueResults` writes `residueTestResult` by casting (`food-safety.ts:102-104,287`), but `InventoryLotState` (`engine/state/storage-state.ts:27-59`) has no such field. `assertStateInvariants` (`engine/state/invariants.ts:89`) validates lot ids/quantities (`:807,892-894`) but not `residueTestResult` shape or `lotHoldUntilTick` (declared at `storage-state.ts:58`, grep across `invariants*.ts`: none).

**Exact fix.** Add typed optional fields `residueTestResult?: ResidueTestResult` and a bounded `lotHoldUntilTick` to `InventoryLotState` (`storage-state.ts:27`), and validate them in a new `assertFoodSafetyState` composed into `assertStateInvariants` (`invariants.ts:89`): `tested` boolean, `passed` boolean, `reason ∈ {OK,RESIDUE,FOREIGN_MATTER}`, integer `fineCents >= 0`, safe-integer non-negative `lotHoldUntilTick`.

**Positive regression.** A lot with a well-formed persisted result and hold survives `runTick` and persisted-read invariant checks.

**Negative regression.** A lot with `residueTestResult.reason:'FORGED'` or negative `lotHoldUntilTick` fails `assertStateInvariants` with a named error.

---

## FSL-10 — Low — no residue-specific NAV adjustment

**Evidence (source-verified).** `environmentalQualityBreakdown` (`engine/scoring.ts:406-425`) reads `traceabilityCreditCents` from `extendedSystems.verification`, produced by `recordVerificationOutcome` (`verification.ts:543-575`, generic clean-audit credit). No residue-test function writes it; `traceabilityComplete` is never consulted by scoring (grep across `scoring.ts`: none). Residue failures affect cash via fine and price via standing, but not NAV directly.

**Exact fix.** Add a signed NAV bucket (e.g. `residueComplianceCents`) derived from persisted lot `residueTestResult` values and blocked lots, composed into `environmentalQualityBreakdown` (`scoring.ts:418-425`); document it in `lat.md/scoring.md` (done outside this audit). If product decision is to keep scoring neutral, explicitly record that the lab is standing/cash-only and close this finding as a documented product decision.

**Positive regression.** A season with all lots passing residue tests shows a nonnegative residue NAV contribution; a failed, unsold lot shows a negative one.

**Negative regression.** Absent residue state leaves the bucket neutral (no crash, no phantom value).
