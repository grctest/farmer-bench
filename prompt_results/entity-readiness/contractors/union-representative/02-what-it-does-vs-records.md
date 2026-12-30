# 02 — What it actually does versus what it only records

## Scope

Determine whether a union-rep consultation changes real wage or
working-condition outcomes or only appends a record; whether the handler
produces advice that a labour or cost gate consumes; whether the 0.80/0.06 draw
shapes a real decision; and whether any path charges the fee without the advice
materialising.

## Evidence matrix

| Gate | Public tool / action | Registration / predicate | Handler → engine | Persisted state | Observation | Check | Evidence |
|---|---|---|---|---|---|---|---|
| Booking record | `consult_union_rep` / `manage_consultation request` | M/A/E, no gate | `requestConsultation` (`:375-575`) | `extendedSystems.consultations.requests[]` | `consultationAlerts` pending card (`replyState:'pending'`) | pass | source-verified |
| Reply generation | Night (`advanceConsultationNight`) | `now >= arrival` | `uniform(seed,'consult.reliability',day,'reply:<id>')`; `confidence = clamp(0.3,1, round((accuracy*briefQuality - bias + (draw-0.5)*0.2)*1000)/1000)` | `confidence`, `suggestion` | `replyState:'ready'` alert; `status` shows suggestion/confidence | pass | source-verified |
| Advice → gate | `pay_payroll` | `labor-payroll.ts:51` calls `unionRepLabourBlock(state)` | block when latest union advice is stale or `suggestion==='seek_second_opinion'` or `confidence<0.6` | — | refusal `ADVICE_EXPIRED` / `BELOW_ACTION_THRESHOLD`, `enablingTool:'manage_consultation'` | pass (gate exists) | source-verified |
| Advice → wage/condition term | none | no writer of `hourlyWageCents`, shift/condition fields reads consultations | — | — | — | **absent** | source-verified |
| Suggestion semantics | — | shared `CONSULT_SUGGESTIONS` set (`treat/change_plan/investigate/no_action/seek_second_opinion`) | not specialised by topic | `suggestion` string | `consultEnablingTool` maps labour to crop tools (URN-01) | **defect** | source-verified |
| Paid-without-advice path | request | horizon guard + arrival inside the year | fee posted at request; reply resolves at arrival night | fee + record together | pending alert while unresolved | pass | source-verified |
| Advice values hidden truth | — | draw is seeded on `consult.reliability`, independent of hidden farm truth | — | only confidence/suggestion | no truth field published | pass | source-verified |

## Complete trace

- **Exposed:** `consult_union_rep` and `manage_consultation request` are
  provider-visible with closed schemas.
- **Reachable:** cash ≥ 5,000, brief ≥ 12 chars, no `labour` prerequisite.
- **Executed:** `requestConsultation` posts one balanced ledger entry
  (`professional_fees` debit / `cash` credit, 5,000c) and appends a
  `ConsultationRecord`. At the arrival night, `advanceConsultationNight`
  resolves the record with a seeded `confidence` and a `suggestion`.
- **Effective:** the only consumer is `unionRepLabourBlock`, called by
  `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts:51`) and by
  `namedDeadlines` for the payroll obligation (`observe-alerts.ts:1135`). A
  stale or low-confidence reply refuses payroll payment until rebooked.
  Nothing changes a wage rate, shift rule, working condition, compliance
  record, or labour capacity. A fresh confident reply is a **no-op** (the farmer
  could already pay).
- **Observable:** pending/ready/expired alerts; `status` shows suggestion,
  confidence, expiry; the payroll deadline carries `unionHold` when blocked.
- **Settled:** fee posts at request time; no second ledger path.
- **Economics:** the 0.80/0.06 draw is consequential *only negatively*: a
  low roll produces `seek_second_opinion` (probability rises sharply for briefs
  near the 12-char minimum, where `briefQuality ≈ 0.66` → `skill ≈ 0.53` →
  expected confidence ≈ 0.47). The reply can block payroll but can never
  improve a wage/condition outcome.

## Assessment

- Does the consultation change a **wage** outcome? **No.**
- Does it change a **working-condition** outcome? **No.**
- Does it change any **consequential** outcome? **Yes** — it can block
  `pay_payroll` (`BELOW_ACTION_THRESHOLD`/`ADVICE_EXPIRED`), which then exposes
  the farm to the compounding 7-day late-payroll penalty through
  `payrollPenaltyNight`.
- Is there a path that charges the fee and never resolves the advice? Only if
  the 365-day run ends before the arrival night; the horizon guard refuses such
  a booking up front (`arrival.yearIndex > clock.yearIndex`). Otherwise the
  advice always resolves.

## Status

**Partially functional** (source-verified; not runtime-probed).

The entity is not merely a recorded receipt — the draw feeds a live payroll
gate — but the advertised wage/working-condition advice product does not exist.

## Findings

- URN-02 (Medium): no wage or working-condition term is ever changed.
- URN-01 (High): the ready reply's enabling tool points at crop tools, not the
  real consumer `pay_payroll`.
