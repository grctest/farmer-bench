# Audit index — Government direct credit (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Caller flags echoed in `ignoredArgs`, calibrated caps, advisory denial marker, horizon guard and Night settlement live. Economic result: No entity economics evidence; horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts.

**Core gap:** GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.

Verdict after renewal: **Partially functional**. Core-gap summary: GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain.

## Stages

- [Stage 1 — Product identity](stage-01-product-identity.md)
- [Stage 2 — Denial gate](stage-02-denial-gate.md)
- [Stage 3 — Plan and cash-flow evidence](stage-03-plan-and-cash-flow-evidence.md)
- [Stage 4 — Disbursement](stage-04-disbursement.md)
- [Stage 5 — Recovery](stage-05-recovery.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
