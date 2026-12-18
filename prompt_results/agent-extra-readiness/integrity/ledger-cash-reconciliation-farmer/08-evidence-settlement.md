# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show cash and ledger reconciling at every posting, or is the check advisory?

**Docs:** `lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`, `lat.md/validity.md#Publication gates`.

No `--seed 1` dispatcher probe or season run was executed: the operator brief forbids tests, benchmarks and long season simulations in this environment. The evidence below is the static equivalent the prompt allows: a file/symbol live-caller chain plus committed test artifacts.

## What works

- **The check is structural, not advisory.** Every one of the 1,460 ticks of a season passes through `runTick`, which always runs `assertSummaryInvariants` and throws on a cash/ledger mismatch (`src/farmbench/engine/tick.ts` line 109). Consequently a *completed* 365-day attempt is itself proof that `ledger cash === finance.cashCents` held at every tick boundary: a mismatch would have aborted the run instead of producing a completed outcome. The same argument holds per tool call through the dispatcher's full hub (`dispatcher.ts` lines 1618–1640).
- The reconciliation is observable in two pieces: `get_observation` publishes `finance.cashCents` (`observe.ts` lines 2680, 4337, 4391–4402) and `get_balance_sheet` publishes the `cash` trial-balance row from the ledger (`src/farmbench/tools/registry/finance-tax.ts` lines 443–476).
- Committed tests pin the intended behaviour: `tests/unit/engine/every-tick-validation.test.ts` (cash drift rejected on day ticks, with `validate: false`, and through `endPhase`), and `tests/unit/engine/livestock-husbandry-cash.test.ts` (veterinary fee postings keep cash consistent and survive the next phase advance).

## What is broken or missing

- **The 365-day claim fails for a swine farm.** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` posts the Night swine manure-handling wage to `labor`/`cash` (lines 1689–1713) but the livestock system never mirrors it into `finance.cashCents`: `src/farmbench/engine/livestock.ts#createLivestockSystem` returns `{...state, ledger, ...}` without a finance write (lines 765–775). The next `assertSummaryInvariants` throws, so the first Night after acquiring swine fails the tick. This is the concrete counterexample to "a full year reconciles"; see finding H1.
- **No committed reconciliation trace.** No artifact records cash versus ledger at each posting or at year end. The structural argument above covers the invariant, but there is no probe artifact that demonstrates it, and the old audit's suggestion (a probe that mutates `finance.cashCents` without a posting and records the hub rejection) still does not exist as a committed test beyond the every-tick cases.
- **Terminal settlement is evidence-only.** `src/farmbench/season/attempt.ts#terminalSettlementPosting` returns balanced `ledgerEntries` and `cashAfterCents` on the forced basis, but nothing applies them to the run state; the payout is a manifest record used by scoring, not a posting. That is consistent with the documented design, but an agent's last observed cash is therefore not the liquidation cash.
- Buyer-default pricing on deferred pay exists but no public workflow writes the default marker (`lat.md/marketing-channels.md#Forward contracts and collections`), so that branch is unreachable in a normal season.

## Evidence

- source-verified: `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight`; `src/farmbench/season/attempt.ts#terminalSettlementPosting`.
- committed-artifact: `tests/unit/engine/every-tick-validation.test.ts`; `tests/unit/engine/livestock-husbandry-cash.test.ts`; `tests/unit/entity-readiness/animals-swine.test.ts` (checks only that the handling constant is positive, line 617, so the swine cash path is untested).
- static-chain (swine): `buy_livestock` (swine) → `createLivestockSystem.run` → `advanceHerdForTick` → Night `postLedgerEntry` cash credit → `runTick` → `assertSummaryInvariants` throws.
