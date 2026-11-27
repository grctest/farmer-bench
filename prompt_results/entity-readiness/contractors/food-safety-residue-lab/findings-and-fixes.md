# Findings and fixes — Food-safety residue lab

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 4, 10 | Agent-invocable residue test cannot produce a positive antibiotic screen and zeroes the published fine |
| L-1 | Low | 1 | Prompt cites `residueTestRequired`/`residueTestOutcome` as exposed tools; they are engine helpers |
| L-3 | Low | 8 | cancel_residue_test cannot cancel a pending test because tests are synchronous |

## H-1 — Agent-invocable residue test cannot produce a positive antibiotic screen and zeroes the published fine (High)

**Evidence (source-verified).** `src/farmbench/engine/food-safety.ts#residueTestOutcome` sets `BASELINE_RESIDUE_RISK = 0` and `WITHDRAWAL_RESIDUE_RISK = 0.65` (lines 123-124), so a RESIDUE outcome requires `withdrawalActive: true`. `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` refuses to run when `matchingWithdrawalActive` is true (`WITHDRAWAL_ACTIVE`, lines 102-122) and hard-codes `fineCents: 0` in the persisted outcome (line 156), while the engine returns `RESIDUE_TEST_FINE_CENTS = 30_000` on a failing draw. The fine is posted only by the buyer-side path in `registry-livestock-sales.ts:639-690`.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`, allow a screening test during withdrawal with the engine-derived risk and persist the returned `fineCents` (posting the fine under a once-per-lot marker when the result fails), or document that the lab service is negative-screen-only and rename the advertised positive-screen path as a buyer-side test in `lat.md/compliance-trade.md`.

**Positive regression scenario.** A treated milk lot tested during withdrawal can return a RESIDUE outcome, block the sale and post one 30,000c fine with a violation marker.

**Negative regression scenario.** A clean lot still passes with only the 1,500c fee, and a re-test of the same lot never re-rolls or double-charges.

## L-1 — Prompt cites `residueTestRequired`/`residueTestOutcome` as exposed tools; they are engine helpers (Low)

**Evidence (source-verified).** `src/farmbench/engine/food-safety.ts#residueTestRequired` (line 42) and `#residueTestOutcome` (line 132) are exported engine functions. The registered tools are `run_residue_test`, `cancel_residue_test` and `clear_honey_residue` in `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries` (lines 51-313).

**Fix (exact file/symbol).** Update the audit prompt and `lat.md/tool-catalog.md#Info, compliance, and systems` to cite the registered tool names, keeping the engine symbols as their implementation authorities.

**Positive regression scenario.** Provider schemas list only the three registered tool names and each has a live handler.

**Negative regression scenario.** No alias or shadow registration is introduced by the documentation fix.

## L-3 — cancel_residue_test cannot cancel a pending test because tests are synchronous (Low)

**Evidence (source-verified).** src/farmbench/tools/registry/food-safety-residue-lab.ts#cancelResidueTest (lines 203-260) only returns UNKNOWN_LOT or ALREADY_TESTED; `run_residue_test` persists and charges in one synchronous call (lines 142-198), so there is never a pending lab request to cancel.

**Fix (exact file/symbol).** Rename the action to `get_residue_result` (read-only) or implement a real staged lab request with a due day and a cancel marker before the fee posts.

**Positive regression scenario.** A caller sees a clear no-pending-result response, or a staged request can be cancelled without a fee.

**Negative regression scenario.** Cancelling never erases a persisted result or refunds a fee for a completed screen.

## Absent or stale symbols noted

- `residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `traceabilityComplete`, `apiarySaleBlocked`, `RESIDUE_TEST_FEE_CENTS` and `RESIDUE_TEST_FINE_CENTS` all exist in `src/farmbench/engine/food-safety.ts`.
- `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries` exists and is provider-visible, contrary to an older audit's 'unwired lab' claim.
- `get_food_safety_status` is a registered read tool in `w3-read-tools.ts`.
