# Findings and fixes — `food_safety_residue_lab`

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. Counts: Critical 0 · High 4 · Medium 2 · Low 1.

All fixes are **proposed only** — no source, test, catalog, config or `lat.md` file was modified during this audit.

---

## FSL-01 — High — Residue fine is waived whenever cash is below the fine

**Finding (source-verified).** Both lab purchase and sale rejection guard the fine posting on `cashCents >= fineCents`:

- `src/farmbench/tools/registry/food-safety-residue-lab.ts:316-337` — `fineLedger = ... violationState.finance.cashCents >= fineCents ? postLedgerEntry(...) : null`; when null, `finance.cashCents` is left unchanged and `residueFinePosted` is **not** set (`:348-362`).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:837-857` — identical guard; `finePosted:false` and no once marker when cash is short.
- `postLedgerEntry` (`src/farmbench/engine/ledger.ts:150`) has no cash floor; `payOrAccrue` (`ledger.ts:373-409`) is the engine authority that debits `fines` for the **full** amount and credits the unpaid remainder to `accounts_payable`, but neither call site uses it.
- Recovery is impossible: `run_residue_test` short-circuits a tested lot as `alreadyTested` (tool:245-263), so the missed fine is never posted later.

This is the prompt's LAB-02, still open in current source. A cash-poor farm escapes a 30,000c compliance cost, and the result data `fineCents: 30000, finePosted:false` can materially mislead the agent into thinking the fine was assessed.

**Exact fix.** In both files, replace the `cashCents >= fineCents ? postLedgerEntry(...a) : null` branch with `payOrAccrue(ledger, clock, 'Residue test fine: <product>', 'fines', fineCents, { onceKey: <stable once key> })`, recompute `finance.cashCents` with `accountBalanceCents`, and set the `residueFinePosted` marker whenever `fineCents > 0` (or detect the posted leg with `hasLedgerOnceKey` from `food-safety.ts`/ledger helpers, matching the sale path's `residueFineOnceKey` at `registry-livestock-sales.ts:826`). In the lab tool, import and use `residueFineOnceKey`/`hasLedgerOnceKey` instead of the bare `fineKey` with no ledger key. Keep the marker/idempotency semantics so a replay never double-posts and a balance site never mints cash.

- **Positive regression:** a farm with 10,000c cash triggers a failing screen → `fines` debited 30,000c, `cash` credited 10,000c, `accounts_payable` credited 20,000c, `finance.cashCents` recomputed to 0, marker set; an immediate replay posts nothing and `cashCents` stays 0.
- **Negative regression:** a farm with 0 cash triggers a failing screen → the full 30,000c is still booked as a payable (no negative cash, no silent waiver); a lot that passes results in `fineCents:0`, no `fines` entry and no marker.

---

## FSL-02 — High — Honey residue clearance ignores `verified` and can be driven by an unrelated passing lot screen

**Finding (source-verified).** `clearApiaryResidueViolation(state, colonyId, _verified)` (`src/farmbench/engine/food-safety.ts:1048-1079`) prefixes the third argument with `_` and never reads it. Clearance instead requires: `disposed = colony.honeyKg <= 0`, or `auditedResample` (a `chainAudit` row with `stage:'residue_test', status:'pass'`), or `lotResample` = **any** `honey_extracted` lot in inventory whose `residueTestResult.tested && passed` (`:1060-1071`). Yet the tool schema declares `verified` and its description states "passing a verified re-sample (`verified:true`)" suffices (`food-safety-residue-lab.ts:448-457`), the handler passes `input['verified'] === true` (`:465-469`), and the result does not echo `verified` in `ignoredArgs`. Because `run_residue_test` screens with `withdrawalActive:false` and does not sample the colony (FSL-04), a passing honey-lot result can clear an unresolved colony violation without disposal or a colony-bound audit. This bypasses the apiary sale gate for the residue-flag branch (the withdrawal clock is still independently enforced by `apiarySaleBlocked`, `food-safety.ts:1024-1039`). It also violates the declared ignored-argument policy (`lat.md/tool-domains.md#Ignored argument policy`).

This is the residual of prompt LAB-01: the literal "caller `verified:true` clears the block" form is gone, but the misleading surface and a lot-level bypass remain.

**Exact fix.** Remove `verified` from `clear_honey_residue.inputSchema` and its description (or, if kept for compatibility, add it to `ignoredResultArgs` and echo it in `data.ignoredArgs` on every result). In `clearApiaryResidueViolation`, bind `lotResample` to the named colony: require a passing `residueTestResult` whose lot lineage resolves to that `colonyId` (e.g. via the lot's `origin`/`sourceHerdId`→apiary mapping or a `colonyId` stamped on the result) rather than scanning all honey lots; keep `disposed` and the colony-keyed `chainAudit` pass as the other two paths.

- **Positive regression:** a colony with `chemicalResidueViolation:true`, positive `honeyKg`, no colony-bound passing audit/sample → `clear_honey_residue` returns `VALIDATION_ERROR` with unchanged state; after a colony-bound passing sample, the flag clears and sale unblocks (withdrawal still active → sale stays blocked).
- **Negative regression:** `clear_honey_residue` with `verified:true` alone, or with a passing screen on a different colony's honey lot, never clears the flag and never mints a sale; an active `honeyWithdrawalUntilTick` still blocks sale even after clearance.

---

## FSL-03 — High — No lawful disposal path for a residue-failed lot

**Finding (source-verified).** A failing screen persists only `lot.residueTestResult` (`withPersistedResidueResults`, `food-safety.ts:406-425`); it does not stamp `lotHoldUntilTick`, `quarantined`, an unsound `grade`, or `refusalReason`. `lotGradeHoldQuarantineBlock` (`food-safety.ts:590-625`) reads exactly those fields and **not** `residueTestResult`. Therefore:

- `disposeRefusedLot` (`food-safety.ts:739-800`) tests `lotGradeHoldQuarantineBlock(lot, clock) === null` and returns `LOT_NOT_REFUSED`.
- Every disposal wrapper declines: `disposeRefusedLotForForcedSale` (`market-channels.ts:209-260`), donation (`community.ts:226`), value-added processing (`registry/value-added-processing.ts:39`), and `refusedLotDisposal` (food-safety.ts:712).
- `lotConsumptionBlock` does refuse the lot as `RESIDUE_HOLD_ACTIVE` but names the read-only `get_food_safety_status` as enabling tool (`food-safety.ts:932-937`); `sample_lot` is specialty-identity only (`markets-specialty.ts:621-688`). The agent has a permanently unsellable, undisposable lot.

This is prompt LAB-03, still open in current source. Note `disposeContaminatedEggs` (food-safety.ts:813) covers only floor-egg contamination, not a `RESIDUE` screen result.

**Exact fix.** Extend `lotGradeHoldQuarantineBlock` to treat a persisted failing `residueTestResult` as a refusal (e.g. return `{code:'RESIDUE_HOLD_ACTIVE', enablingTool:'dispose_residue_lot'}`), and add a single once-keyed, zero-value `disposeResidueLot` posting using `lotDisposalCostCents` (`food-safety.ts:653-667`) that removes the lot and recomputes `finance.cashCents` from `accountBalanceCents`; register a `dispose_residue_lot` tool in `food-safety-residue-lab.ts` (or route the existing disposal wrappers to it). In `runResidueTest`, on failure also stamp `lotHoldUntilTick` and the disposal enabling tool on the lot so observation and disposal agree.

- **Positive regression:** after a failing screen, `get_food_safety_status`/`get_residue_status` show a held lot with `enablingTool: dispose_residue_lot`; one disposal posts `lotDisposalCostCents` to `losses`/`cash`, removes the lot, and a later sale returns `NO_SUCH_LOT` with no receivable.
- **Negative regression:** a passing result cannot be disposed (`LOT_NOT_REFUSED`) and remains saleable; repeating disposal on the same lot returns `NO_SUCH_LOT` with no second charge; a caller grade/hold/price key cannot clear the block (`ignoredLotOutletArgs`, `food-safety.ts:689-694`).

---

## FSL-04 — High — The lab's advertised antibiotic screen can never return a positive residue result

**Finding (source-verified).** `runResidueTest` calls `residueTestOutcome` with `withdrawalActive: false` (`food-safety-residue-lab.ts:264-271`). In `residueTestOutcome`, residue risk is `0.65` only when `withdrawalActive` is true; otherwise it is `0` (`food-safety.ts:241-245, 273-275, 296-304`). Meanwhile `residueLabGate` refuses the entire test while a matching withdrawal is active (`WITHDRAWAL_ACTIVE`, tool:134-177). Therefore the tool's **own draw** can never yield a positive antibiotic screen; the only failure it can generate is `FOREIGN_MATTER` for an untraceable lot (`0.2` risk, `:276-279, 305-312`). It can still *report* `reason:'RESIDUE'` when replaying a result already persisted by a sale-time gate (`residueTestOutcome` persisted replay at `food-safety.ts:263`), but it cannot create one. `testKind` is not read by the engine — it is used only for the ledger memo and the default `sampleId` (tool:210, 244, 286) — so `antibiotic-screen` and `foreign-matter` are behaviourally identical. The genuine positive-screen rejection is a different surface: seeded `milkScreenLivestock` (`registry-livestock.ts:3043-3124`) writes `herd.antibioticScreenPositive`, which refuses milk sale (`registry-livestock-sales.ts:707-719, 965-980`), plus the sale-time `residueTestAcrossLots` that does pass real `matchingWithdrawalActive` (`registry-livestock-sales.ts:777-816`, `markets.ts:1049-1073`).

**Resolved-claim check:** the prompt's "post-remediation" note states H-1 was resolved by having `runResidueTest` compute `withdrawalActive` via `matchingWithdrawalActive` and pass it to `residueTestOutcome`. Current source does **not** do this: `matchingWithdrawalActive` is not imported by the lab tool (imports at tool:3-26), and line 269 is the literal `withdrawalActive: false`. The claim is not reproduced and the finding is reported open (see "Resolved since prior audit" below).

**Exact fix.** In `runResidueTest`, import `matchingWithdrawalActive` and compute `withdrawalActive = matchingWithdrawalActive(state.livestock, productId, state.clock.ticks, lotSourceHerdIds(lot, state.inventory))` (same probe family as `residueTestAcrossLots.withdrawalActiveForLot`), then pass it to `residueTestOutcome` (retaining the early-withdrawal refusal only if early sampling is intentionally disallowed — in which case remove the `antibiotic-screen` option instead). Thread `testKind` into the draw selection so the two advertised kinds differ: `antibiotic-screen` uses the residue draw with the real withdrawal risk, `foreign-matter` uses the lineage draw. Update the tool description to state exactly which conditions can produce a positive.

- **Positive regression:** a lot whose source herd is inside an injectable withdrawal window produces a persisted `reason:'RESIDUE'` result with `riskPct:65` and a `fineCents:30000` consequence (subject to FSL-01), and the lot is refused at every outlet; a clean, traceable lot after withdrawal passes with `feeCents:1500`.
- **Negative regression:** a caller cannot force `passed`/`outcome`/`fineCents` (FORBIDDEN_RESULT_ARGS still ignored, tool:29-41); a duplicate screen on the same lot returns the persisted result with no second fee; a lot with no matching herd cannot be condemned by an unrelated herd's treatment (`lotWithdrawalProbe`, food-safety.ts:188-213).

---

## FSL-05 — Medium — One screen per lot is final; a treated/refreshed lot cannot be re-tested

**Finding (source-verified / committed-artifact).** `run_residue_test` returns `alreadyTested:true` for any lot with `persisted?.tested === true` (tool:245-263) and `withPersistedResidueResults` never overwrites an existing result (food-safety.ts:419-423). A lot tested clean before a treatment, or a lot whose withdrawal context changes, can never be re-screened. This is the prior report's FSL-A1, still source-true. Fresh lot ids per harvest limit the blast radius, but a second cycle that reuses a lot id cannot re-evaluate residue or lineage.

**Exact fix.** Permit a re-test keyed by `(lotId, testKind, withdrawalEndTick)` (or a new `sampleId`) that writes a new result and charges a new fee only when the withdrawal clock/lineage context has changed since the last test; keep same-day duplicate screens refused and never double-charge an unchanged context.

- **Positive regression:** a lot re-screened after its withdrawal clock lapses or with a new sample id can clear and sell; the earlier result is retained as history.
- **Negative regression:** an identical `lotId+testKind+context` replay returns `alreadyTested` with `feeCents:0` and no new ledger row.

---

## FSL-06 — Medium — The lab relationship is largely standing-neutral; only sale rejection moves a separate delivery-standing key

**Finding (source-verified).** The lab tool's failure path calls `recordViolation(feeState, {kind:'residue_test'})` (tool:315), but `recordViolation` (`compliance.ts:1064-1098`) only appends a compliance violation; it never calls `recordViolationReputation` (`reputation.ts:277-300`). The only standing-adjacent effect is in the sale rejection path, which decrements `marketSalePaths.counterpartyStanding.livestock_buyer` by 10 (`registry-livestock-sales.ts:890-893`) — read as "delivery standing" by `getBuyerStanding` (`buyer-standing.ts:162-177`) — while the regulator reputation band moves only if a Night inspection catches the recorded violation. A traceability breach (`TRACEABILITY_INCOMPLETE`) has no standing call at all. Buyer standing cannot override a screen (correct), but the lab service itself does not move a persisted reputation band.

**Exact fix.** Have the lab failure path call `recordViolationReputation(state, 'residue_test')` once alongside `recordViolation` (keyed by the same once-key), and document which band moves; if the service is intentionally standing-neutral, state that explicitly in the tool description and remove the implication that a residue failure affects buyer trust.

- **Positive regression:** a failed lab screen moves the regulator standing score by the published violation hit once; a passing screen leaves standing unchanged.
- **Negative regression:** a replayed failure does not apply the standing hit twice; a caller-supplied standing/grade argument cannot change either outcome.

---

## FSL-07 — Low — `testKind` is an inert advertised argument

**Finding (source-verified).** `testKind` is required by the schema (`tool:205`) and advertised as `antibiotic-screen` or `foreign-matter` (`tool:199-202`), but the handler only uses it for the memo/default sample id (`:210, 244, 286`); `residueTestOutcome` has no `testKind` input (`food-safety.ts:252-262`) and always draws both the residue and foreign-matter streams. This is localized schema/document drift that materially blurs which test the agent bought.

**Exact fix.** Add a `testKind` input to `residueTestOutcome` and select the matching draw (see FSL-04), or remove the enum from the schema and describe one combined screen.

- **Positive regression:** an `antibiotic-screen` purchase reports a residue-based reason/risk; a `foreign-matter` purchase reports a lineage-based reason/risk.
- **Negative regression:** an unknown `testKind` is rejected with `VALIDATION_ERROR` before any fee is posted.

---

## Resolved since prior audit (claims checked against current source)

- **Claimed resolved H-1 — NOT reproduced.** The prompt states `runResidueTest` computes `withdrawalActive` via `matchingWithdrawalActive` and passes it to `residueTestOutcome`. Current source hardcodes `withdrawalActive: false` (`food-safety-residue-lab.ts:269`) and does not import `matchingWithdrawalActive`. Reported open as **FSL-04**; do not treat the note as current status.
- **Claimed resolved LAB-01 literal form — resolved.** `clearApiaryResidueViolation`'s third argument is `_verified` and is never used (`food-safety.ts:1048`), so a bare caller `verified:true` no longer clears the apiary residue block. The remaining misleading schema/bypass is **FSL-02**.
- **Claimed resolved "sale gates, observation, settlement and withdrawal clock have live callers at every outlet" — confirmed source-verified.** `residueTestAcrossLots`/`lotConsumptionBlock`/`apiarySaleBlocked` have live callers at the livestock, market, spot, neighbour, donation, forced-sale, processing and status paths listed in stages 2–6; no finding.
- **Prior-report FSL-A1 (one screen per lot) — still open** as **FSL-05**.
- **Prompt LAB-02 and LAB-03 — still open** as **FSL-01** and **FSL-03** respectively.
