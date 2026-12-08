# Noncrop-insurance-claim farmer — audit index

Narrow sales lens: policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice rule turn a damaged bin or structure into a real, bounded indemnity.

- **Overall verdict: Partially functional**
- **Technical result:** policies round-trip, premiums post at Night, `claim_non_crop_loss` posts a real indemnity, and a persisted settled-claim key blocks duplicates.
- **Economic result:** the coinsurance haircut is not applied to the payout, the notice window trusts a caller-supplied loss date, and a book-value fallback can pay an indemnity with no loss event at all.

Evidence setup (not re-probed): seed 42 (shared brief; prompt example `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.

Enhancement pass: original verdict **Partially functional -> enhanced verdict Partially functional** (unchanged). Counts: 4 confirmed, 0 corrected, 0 invalidated, 1 new finding (see [findings-and-fixes.md](findings-and-fixes.md)).

## Links

- [Stage 1 — Policy integrity](./stage-1-policy-integrity.md)
- [Stage 2 — Coinsurance](./stage-2-coinsurance.md)
- [Stage 3 — Notice window](./stage-3-notice-window.md)
- [Stage 4 — Bounded recovery](./stage-4-bounded-recovery.md)
- [Stage 5 — Outcome](./stage-5-outcome.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

Finding counts (enhanced): Critical 0 · High 1 · Medium 3 · Low 1.
