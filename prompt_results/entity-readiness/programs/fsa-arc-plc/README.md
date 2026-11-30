# FSA ARC/PLC program — re-run against current source

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — eligibility, enrolment, acreage deadlines, integer-cent payment and once-only Night posting are live; three observation/document-boundary gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; payment arithmetic is source-derived only. |

Source-only re-run against current `src/farmbench` and `lat.md` (no `bun test`, no full check chain, no live provider, no dispatcher probe — no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario; seed **7**, horizon 365 days, recorded for documentation only. Runtime behavior is **not re-probed**.
Evidence labels: **source-verified** = direct read of current source; **committed-artifact** = checked-in dated doc/test, not proof of today's runtime; **runtime-probed** = none in this pack; **historical** = prior audit material, used only to identify now-fixed items. A source-only audit can establish a defect or an impossibility; it never claims dispatcher success.

## Entity facts (source-verified)

`fsaEligibility` (`engine/programs.ts:168`) enforces the AGI ceiling 90,000,000¢ and payment limit 12,500,000¢; `arcPaymentCents` uses `FSA_BASE_ACRE_FACTOR_PCT = 85`, `ARC_REVENUE_GUARANTEE_PCT = 86`, `ARC_MAX_PAYMENT_PCT = 10` from persisted base acres in integer cents. Enrolment day 30, acreage-report day 137 and payment day 215 are published via `get_programs` (`tools/registry/observe.ts:1313-1339`). `postFsaArcPlc` runs at Night (`engine/finance/lending-night.ts:127`) with a `fsa_paid:` once guard, the day-215 standing-crop spot check and a document-closure withhold (`programs.ts:1219-1300`).

## Current findings (count: 3)

| ID | Sev | Summary |
|---|---|---|
| FA-01 | Medium | `get_programs` eligibility uses current day, not the recorded election day |
| FA-02 | Medium | No published default document set for `arc_plc` in `close_program_documents` |
| FA-03 | Low | `signupWindowUnenforced` readout field/comment is stale |

All findings are `source-verified`; none is `runtime-probed`.

## Now-fixed / resolved items (verified against current source)

- `fsaEligibility` is live in `engine/programs.ts:168`, called from `tools/registry/programs.ts:663` and `observe.ts:1292` (the prompt's "stale doc" disagreement is resolved).
- `crpEnrollmentEffects` **has** a live caller at `tools/registry/leases.ts:1739`; the prompt's "no production caller" claim is false in current source.
- `postFsaArcPlc` is wired at `engine/finance/lending-night.ts:127`, with the `fsa_paid:` once-guard, spot check (`:1262-1283`) and doc closure (`:1284-1300`).
- Caller cannot supply a payment: all amounts derive from persisted base acres, calibrated reference prices and the published factors.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | `stage-01-identity-terms.md` | PASS |
| 2 | `stage-02-eligibility-enrolment.md` | PASS |
| 3 | `stage-03-acreage-deadlines-records.md` | PASS |
| 4 | `stage-04-payment-computation.md` | PASS |
| 5 | `stage-05-night-posting.md` | PASS |
| 6 | `stage-06-live-path-advisory.md` | PASS (crp helper claim resolved) |
| 7 | `stage-07-observation-alerts.md` | PARTIAL (FA-01, FA-03) |
| 8 | `stage-08-profit-invariants-repeatability.md` | PARTIAL (FA-02) |

Supporting: `findings-and-fixes.md`, `verification.md`. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** FA-01/FA-03 resolved; EQIP rate/cost (EQ-01/EQ-02) and acre-year stacking (EB-01/EW-01) still open in the matching audits. No runtime probe.
- **Resolved since prior audit:** 3 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): EQ-01/EQ-02; EB-01/EW-01.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
