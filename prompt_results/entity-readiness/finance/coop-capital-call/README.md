# Audit index — Co-op capital call and default (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Day-30 engine issue, day-44 settlement, integer-cent sizing, unique id, once-only default guard and capped write-down are live. Economic result: No entity economics evidence; no runtime provider run.

**Core gap:** COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: .

Verdict after renewal: **Partially functional**. Core-gap summary: COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year.

## Stages

- [Stage 1 — Identity and authority](stage-01-identity-and-authority.md)
- [Stage 2 — Amount](stage-02-amount.md)
- [Stage 3 — Deferral](stage-03-deferral.md)
- [Stage 4 — Payment](stage-04-payment.md)
- [Stage 5 — Default](stage-05-default.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
