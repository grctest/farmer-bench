# Agritourism-season-revenue farmer — audit index

Narrow sales lens: seasonal offerings, headcount gating, the non-crop policy requirement, standing-scaled gross and separate labour postings produce real agritourism cash.

- **Overall verdict: Partially functional**
- **Technical result:** `offer_agritourism` is a real, gated, ledger-posting action with separate revenue and labour entries and a standing effect.
- **Economic result:** revenue is real and standing-scaled; the weak seams are the insurance gate (any active non-crop policy unlocks unlimited headcount) and owner-hour accounting (agritourism keeps a private 8h cap that is not reconciled with the farm-wide owner-hour budget).

Evidence setup (not re-probed): seed 42 (shared brief; prompt example `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Links

- [Stage 1 — Orientation](./stage-1-orientation.md)
- [Stage 2 — Gates](./stage-2-gates.md)
- [Stage 3 — Engine-authoritative gross](./stage-3-engine-gross.md)
- [Stage 4 — Separate postings](./stage-4-separate-postings.md)
- [Stage 5 — Outcome](./stage-5-outcome.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

Finding counts: Critical 0 · High 0 · Medium 2 · Low 2.
