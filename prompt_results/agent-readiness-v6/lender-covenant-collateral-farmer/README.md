# 43 — Lender-covenant and collateral farmer: audit index

## Verdict

**Overall: Partially functional** (source-only; runtime **not re-probed**)
**Technical support:** Partially supported — the core lender loop (orientation → covenant preview → Night check → pledge/release → package filing → rollover → credit disbursement) is live in source, but permanent covenant markers, a guarantee double-add, and a payoff seam break cure/promised economics.
**Economic viability:** **Not established.** No fixed-seed persona run was probed, and source defects (guarantee 1.9× disbursement, irreversible breach markers) distort pricing enough that "bankability edge" cannot be claimed from generic reference profitability.

Method: manual source trace only (read/glob/grep/lat_locate). No bash, tests, lint, typecheck, `lat check`, or provider run. Every material claim is labelled **source-verified**, **historical**, or **committed-artifact**. Prior IDs (M-43-1, M-43-3, L-43-4) are historical only; current status below is re-derived from today's source.

## How to read this pack

| File | Stage (prompt §3) |
|---|---|
| `01-orientation.md` | get_lender_status / get_credit_status / get_upcoming_obligations |
| `02-covenant-tests.md` | previews vs Night `checkLenderCovenants` |
| `03-collateral.md` | pledge / release / pay_off_lien / lien guards |
| `04-review-windows.md` | file_lender_package, day 1/30/275/306, rollover |
| `05-guarantees.md` | government_guaranteed vs whatIf guarantee preview |
| `06-distress-interaction.md` | emergency micro, returned payment, supplier hold, denial provenance |
| `07-credit-access.md` | applications → disbursement → loans → cash/debt/NAV reconciliation |
| `findings-and-fixes.md` | severity-ranked findings with exact fixes + regressions |
| `verification.md` | what was/was not verified; proposed probes (not run) |

Evidence basis recorded per prompt §1/§2: seed/ruleset/opening/horizon for any runtime claim = **none** (not re-probed; 365-day horizon is the design horizon only). Design docs read (selective offsets): `lat.md/finance.md`, `finance-night.md`, `enterprise-economics.md`, `land-water.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `marketing-channels.md` (lien outlets), root `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do not exist as direct files under `lat.md/` in this checkout (glob source-verified) — treated as absent, not as proof.

## Top findings (full detail in findings-and-fixes.md)

1. **High** — Guarantee disbursement double-adds the guaranteed portion (90%): `request_credit government_guaranteed` schedules `amount + guaranteedCents ≈ 1.9×amount`. (`finance-credit.ts#financeCreditToolEntries:request_credit`, `finance.ts#settleDueCreditDisbursements`)
2. **High** — Covenant breach markers are irreversible: `new_debt_without_consent` and `collateral_sold_without_consent` are never cleared, and `lender_consent:new_debt` is never read by `covenantInputsFromState`. Cure path is dead after first trigger.
3. **Medium** — `pay_off_lien` grants the payoff marker at zero operating-loan balance even when a term-loan pending pledge is outstanding.
4. **Medium** — Package documents other than `cash_flow_projection` are caller-named strings; completeness can be self-attested.
5. **Medium** — `record_returned_payment` is repeatable caller-forged distress (fee + rating downgrade + hold every call, no payment object, no idempotency key).
6. **Historical, resolved in current source** — M-43-1: `eligibleCollateralFromState` now computes livestock-with-ID and insured growing crops (not zero). M-43-3/L-43-4 are likewise superseded by current code (live guarantee fee posting; single `lenderFiledDocuments` path) — labels historical only.

## Gate summary

Exposed: Partial (aliases are separate registry entries; `get_lender_status` has no declared schema). Reachable: Mostly pass (M/A/E finance tools; phase `*` reads). Executed: Pass in source for Night covenant/rollover/interest/disburse. Effective: Partial (markers/guarantee/payoff defects). Observable: Partial (rich status reads; preview-vs-Night covenant timing is easy to misread). Settled/durable: Pass in source (balanced `postLedgerEntry`, once-only disbursement removal, NAV via `computeNav`). Repeatable/economical: Not established (no probe; defects above).
