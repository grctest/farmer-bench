# FSA ARC/PLC program (`arc_plc`) readiness audit

Entity: `arc_plc` - ARC/PLC price-or-revenue support payment on FSA base acres.
Scope: identity/terms, eligibility and enrolment, acreage/deadlines/records, payment
computation, Night posting and once-only settlement, live path versus advisory,
observation/alerts, profit/invariants/repeatability.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm"
  (`src/farmbench/engine/scenario.ts#buildStartingState`), horizon 365 days,
  persona: an AI agent playing one full season enrolling in ARC/PLC.
- **No runtime probe was performed.** A fixed-seed public-dispatcher probe is not
  authorized for this batch. Every claim is `source-verified`,
  `committed-artifact`, `historical`, or explicitly labelled source-derived
  arithmetic / not re-probed.
- Source read (current tree): `src/farmbench/engine/programs.ts`,
  `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/calibrated-finance.ts`,
  `src/farmbench/tools/registry/programs.ts`,
  `src/farmbench/tools/registry/finance.ts`,
  `src/farmbench/tools/registry/finance-filings.ts`,
  `src/farmbench/tools/registry/observe.ts`,
  `src/farmbench/engine/observe-alerts.ts`,
  `src/farmbench/engine/observe-views.ts`,
  `src/farmbench/engine/finance/lending-night.ts`,
  `src/farmbench/engine/finance-system.ts`,
  `src/farmbench/engine/state/invariants-extra.ts`,
  `src/farmbench/runner/dispatcher.ts`,
  plus `lat.md/information-programs.md`, `lat.md/compliance-trade.md`,
  `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`.
- Prior folder contents were an older run; they were replaced by this audit.
  Prior runs cannot establish current status.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** the core loop is wired end to end in source: election via
  `apply_grant`, acreage via `file_acreage_report`, document closure via
  `close_program_documents`, and once-per-year settlement via `postFsaArcPlc`
  inside Night (`finance/lending-night.ts:132`). Real gates exist: election and
  acreage deadlines, AGI ceiling, spot check, document closure and conservation
  compliance. Gaps: the ARC benchmark **price is caller-supplied**, the payment
  limit is applied **per crop instead of per person**, the document-closure
  marker is **not year-scoped**, and observation does not expose pre-election
  eligibility/base acres or the AGI/limit/base-acre constants. Runtime behavior
  is **not re-probed**.
- **Economic result:** ARC/PLC payments are bounded per crop by
  `FSA_PAYMENT_LIMIT_CENTS` (12,500,000c), but an agent can inflate an ARC
  benchmark to reach that cap with a caller-chosen price, and can reach it on
  corn, soybean and winter wheat independently (up to 37,500,000c/year against a
  statutory per-person limit). Actual profitability is **not re-probed** and is
  not established by this source audit.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | one `apply_grant` entry, phase `M/A/E`, `answers` admitted by the closed schema |
| Reachable | Pass with hidden state | base acres/APH come only from the opening scenario and are not visible before election |
| Executed | Pass | real handler, real state mutation, real Night caller |
| Effective | Partial | payment limit is per crop; ARC price is caller-controlled; closure marker is one-time |
| Observable and recoverable | Partial | `get_programs` is post-election only; `buildObservation` carries no FSA eligibility/deadline slice |
| Settled and durable | Pass with notes | cash/income post once with a marker plus ledger once key; no receivable is booked so NAV sees nothing before day 215 |
| Repeatable and economical | Partial | election and base acres persist and a second year can pay again; economics not established |

## Findings

Counts: **Critical 0 - High 2 - Medium 3 - Low 8** (13 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-identity-and-terms.md` - stage 1
- `stage-02-eligibility-and-enrolment.md` - stage 2
- `stage-03-acreage-deadlines-records.md` - stage 3
- `stage-04-payment-computation.md` - stage 4
- `stage-05-night-posting-and-once-only.md` - stage 5
- `stage-06-live-path-versus-advisory.md` - stage 6
- `stage-07-observation-and-alerts.md` - stage 7
- `stage-08-profit-invariants-repeatability.md` - stage 8
- `findings-and-fixes.md`
- `verification.md`
