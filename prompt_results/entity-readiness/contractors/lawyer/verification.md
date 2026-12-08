# Verification - lawyer

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.lawyer` (30,000c, 6 days, 0.84, 0.03, no conflict); `CONTRACT_REVIEW_VERDICTS` (115) and `contractReviewVerdict` (124); shared caps, brief rules, staleness, second opinion and enabling-tool helpers.
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.

## Not verified

- Which verdicts the lawyer can return and whether they bind any contract acceptance gate.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, the harness,
providers and the `lat` CLI were not run).

- **Re-verified (source-verified):** `SPECIALISTS.lawyer` (`consultation.ts:68-75`);
  `CONTRACT_REVIEW_VERDICTS`/`contractReviewVerdict` (`115-133`); single
  `manage_consultation` entry (`tools/registry/consultation.ts:35-39`); the
  contract-review gate is consumed at `tools/registry/markets.ts:168,706,940`
  and `tools/registry/market-channels.ts:448` (this resolves the original "not
  verified" row about whether the verdict binds a gate); brief and capacity
  rules (`consultation.ts:95-107,351-399`); cancellation outcomes
  (`consultation.ts:1412-1462`).
- **Corrected:** the original stage row "7 | Second opinion | Fully functional |
  `resolveSecondOpinion`" is wrong for this entity: `resolveSecondOpinion`
  rejects lawyer consults (`consultation.ts:1019-1027` - only agronomist/crop
  or nutritionist/nutrition).
- **Invalidated:** none.
- **New:** `LAW-N1` (Medium) - the `downgraded` verdict has no consumer;
  `contractReviewBlock` acts only on `blocked`/stale (`consultation.ts:1284-1306`).
- **Not re-verified:** economic value of the 30,000c fee; any runtime path.

Queries used: `grep SPECIALISTS|CONTRACT_REVIEW_VERDICTS|contractReviewVerdict|contractReviewBlock|resolveSecondOpinion|cancelConsultation`
over `engine/consultation.ts`; `grep contractReviewBlock` over `src/farmbench`;
`grep cancel|second_opinion|resolveSecondOpinion|cancelConsultation` over
`tools/registry/consultation.ts`; direct reads of `consultation.ts:30-209,380-709,1000-1099,1260-1510`.

Evidence classes: source-verified only. No committed artifact or historical
evidence was used to establish current status.
