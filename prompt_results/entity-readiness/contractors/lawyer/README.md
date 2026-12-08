# Lawyer (`lawyer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-14-lawyer.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Verdict history: **Fully functional technically -> Fully functional technically**
(unchanged by the enhancement pass); economic result still not established.

`SPECIALISTS.lawyer = { label: 'Lawyer', costCents: 30_000, lagDays: 6, accuracy: 0.84, bias: 0.03, conflict: false }` (`src/farmbench/engine/consultation.ts`) - the longest lag and highest fee, matching the prompt. Re-verified at `consultation.ts:68-75`.

Contract review is a real deliverable kind: `CONTRACT_REVIEW_VERDICTS` and `contractReviewVerdict` (`src/farmbench/engine/consultation.ts:115-139`) bound the lawyer's output to published verdicts. The state-derived verdict is consumed by `contractReviewBlock` (`consultation.ts:1284-1306`) at real sale gates: `tools/registry/markets.ts:168,706,940` and `tools/registry/market-channels.ts:448` (source-verified).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 30,000c, 6-day reply |
| 3 | Accuracy/bias/conflict | Fully functional | 0.84 / 0.03 / no conflict |
| 4 | Topic scope | Fully functional | legal/contract topics (`SPECIALIST_TOPICS.lawyer = ['contract']`, `consultation.ts:165`) |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules (`MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`, `MIN_BRIEF_CHARS`) |
| 6 | Contract-review outcome | Fully functional | verdict enum + `contractReviewVerdict`; gate consumer `contractReviewBlock` |
| 7 | Second opinion | Not available for the lawyer (corrected) | `resolveSecondOpinion` only accepts agronomist/crop or nutritionist/nutrition consults (`consultation.ts:1019-1027`); a lawyer consult returns `PRECONDITION_FAILED`. |
| 8 | Profit/invariants | Not established | 30,000c vs avoided contract loss needs a run |

## Findings

No material finding in the original audit. Enhancement pass adds one:

### LAW-N1 (Medium, source-verified) - The `downgraded` contract-review verdict has no consumer, so a middling legal draw changes nothing

**File / symbol:** `src/farmbench/engine/consultation.ts#contractReviewBlock` (`1284-1306`), `#contractReviewVerdict` (`124-133`).

**Why:** `contractReviewVerdict` publishes three verdicts (`clear`, `downgraded`, `blocked`). `contractReviewBlock` gates a sale only for a stale review or `verdict === 'blocked'` (`consultation.ts:1291-1304`). A `downgraded` review (0.6 <= confidence < 0.75) is persisted and observable but no outlet acts on it, so a poor-but-not-blocked draw is a label only - contrary to the stage-6/7 intent that a poor draw change an outcome.

**Fix:** have `contractReviewBlock` return a distinct downgrade code (e.g. `CONTRACT_REVIEW_DOWNGRADED`) that either holds the sale until a second review or applies a documented haircut/extra verification step at the outlet; keep `clear` neutral.

**Positive regression:** confidence 0.7 review → sale requires verification (code differs from `blocked`). **Negative regression:** confidence 0.9 → sale proceeds; a stale review still returns `CONSULT_STALE`.

Method: [verification.md](verification.md).

## Enhancement pass

Counts: **confirmed 7 · corrected 1 · invalidated 0 · new 1**. Stage row 7 was
corrected (second opinion is not available to the lawyer); one new Medium finding
(`LAW-N1`) was added. No original finding was invalidated. Cancel-before-reply
forfeits the fee by documented design (`consultation.ts:1424-1462`; the tool
description states only accountant and union-rep consults refund), so it was not
reported as a defect.
