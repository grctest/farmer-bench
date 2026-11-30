# Specialist-consultant second-opinion farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** sale/payroll gates resolved; second opinion is single-source (F111-01) and alias hidden (F111-02). **Still open:** F111-01 Medium; F111-02 Low. **Resolved since prior audit:** single registry entry, contractReviewBlock/unionRepLabourBlock, forgery rejection, caps.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Consultation booking, graded replies, paid-fee ledger posting, per-specialist caps and the contract-review/payroll sale-and-wage gates are live. Two gaps remain: `resolveSecondOpinion` clears a single agronomy conflict from one bulletin draw rather than reconciling two paid replies (F111-01), and the documented `request_consultation` name is a `findTool` alias absent from exported provider schemas (F111-02). **Technical support:** partial (1 Medium, 1 Low). **Economic viability:** **Not verifiable** — no authorized fixed-seed 365-day advice-driven run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `default crop farm with cash for consultations`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = dated `lat.md`/CHANGELOG. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Booking | Catalog fee/lag/accuracy, brief graded, caps | source-verified | F111-02 (alias schema) |
| 2. Reply | Bounded, confidence-scored, no hidden state | source-verified | none |
| 3. Second opinion | Single-source clearance, not two-reply reconciliation | source-verified | F111-01 |
| 4. Sale gate | `contractReviewBlock` blocks sale, enabling tool | source-verified | none |
| 5. Payroll gate | `unionRepLabourBlock` gates wages, stale rebook | source-verified | none |

## Now-fixed / resolved since prior audit

- Consultation tools are one registered entry with action/alias schemas (`consultation.ts#consultationToolEntries:34`; source-verified).
- `contractReviewBlock` and `unionRepLabourBlock` are consumed in live sale/payroll handlers (`markets.ts:139`, `labor-payroll.ts:51`; source-verified).

Full traces: `stage-1-booking.md` … `stage-5-payroll-gate.md`, `findings-and-fixes.md`, `verification.md`.