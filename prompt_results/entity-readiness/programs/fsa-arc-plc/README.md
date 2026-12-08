# FSA ARC/PLC program (`arc_plc`) readiness audit

Entity: `arc_plc` (ARC/PLC price-or-revenue support payment on base acres).
Scope: eligibility, enrolment, acreage/deadlines, payment computation, Night posting, observation, invariants and economics.

## Evidence setup
- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- **No runtime probe was performed** (a fixed-seed dispatcher probe is not authorized). Every claim is `source-verified`, `committed-artifact`, `historical` or explicitly `not re-probed`.
- Source read: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/finance-filings.ts`, `src/farmbench/tools/registry/observe.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/state/invariants.ts`.

## Overall verdict
**Partially functional.**

- **Technical support:** The core loop is wired end to end: election via `apply_grant`, acreage via `file_acreage_report`, document closure via `close_program_documents`, and once-per-year settlement via `postFsaArcPlc` at Night. Several gates are real (AGI ceiling, spot-check, document closure, conservation). Gaps: the ARC benchmark **price is caller-supplied**, the payment limit is applied per-crop rather than per-person, and observation does not expose pre-election eligibility or the benchmark enabling tool.
- **Economic result:** Payment is bounded by `FSA_PAYMENT_LIMIT_CENTS` per crop, but an agent can inflate an ARC payment toward that cap with a high caller price, and can collect the cap on corn, soybean and winter wheat independently. Actual profitability is **not re-probed** and not established by this source audit.

## Enhancement pass
Re-verified against current source (no runtime probe): verdict unchanged
(Partially functional -> Partially functional). Counts: **6 confirmed, 1 corrected,
0 invalidated, 0 new**. Severity counts remain 0 Critical, 2 High, 2 Medium, 3 Low.
See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Files
- `stage-01-identity-eligibility.md` - stages 1-2 (identity/terms, eligibility and enrolment)
- `stage-02-deadlines-records.md` - stage 3 (acreage, deadlines, records)
- `stage-03-payment-night.md` - stages 4-6 (payment computation, Night posting, live vs advisory)
- `stage-04-observation-repeatability.md` - stages 7-8 (observation/alerts, profit/invariants/repeatability)
- `findings-and-fixes.md`
- `verification.md`
