# Deadline-horizon audit

Prompt source: `prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`.
Lens: payables, named contract dates and the RMA cutoff enter `deadlines` in
time to act.

## Method

Source-only audit. Per `prompt_results/_rerun/RULES.md` no app run, dispatcher
probe, live provider, test suite or full check chain was executed; findings
cite `file#symbol` with their caller chain and runtime behaviour is marked
**not re-probed**. Docs read: non-test `lat.md` only
(`tools.md#Observations`, `finance.md#Obligations, tax, and bankruptcy`) plus
`README.md`.

## Verdict

PASS WITH FINDINGS. The two-horizon design is real: obligations and scheduled
items are near-term (3 days), named contract/insurance/certification/lease/
compliance dates use 60 days, and the RMA Dec 10 cutoff is always present.
Lease notice/renewal and RMA dates are covered well before their action
windows. The defects are in the edges: the payable wall drops overdue items
(so `overdueCents` is structurally zero and `critical` ignores them), the same
obligation gets contradictory due dates between `cashFlow` and `deadlines`, and
several actionable deadlines have no enabling tool.

Severity counts: **3 Medium, 4 Low** (7 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-obligation-source.md` | 2. Obligation source |
| `stage-03-payable-window.md` | 3. Payable window |
| `stage-04-named-deadlines.md` | 4. Named deadlines |
| `stage-05-deadline-slice.md` | 5. Deadline slice |
| `stage-06-action.md` | 6. Action |
| `stage-07-feedback.md` | 7. Feedback |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
  (line 67)
- `src/farmbench/engine/observe-alerts.ts#obligationDeadline` (line 272),
  `#scheduledDeadline` (line 471), `#namedDeadlines` (line 512),
  `#NAMED_DEADLINE_HORIZON_DAYS` (line 232)
- `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS` (line 34),
  `#buildObservationTail` (line 4246; deadlines at 4462-4492)
- `src/farmbench/engine/observe.ts#buildObservation` (line 3336)
