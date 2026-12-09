# The risk-first / insurance-and-survival farmer

## Verdict

Playable with manual fallback - insurance, aid, incident and obligations tools are all registered, but Guided Farm exposes none of them, so the defensive loop is a Manual-only exercise of raw schema forms.

## Player loop

Buy appropriate crop and non-crop policies, keep upkeep, payroll, PPE and filings current, watch event and forecast notices, file loss claims inside their windows, appeal denials, claim prevented planting and disaster aid, and respond to incidents before their deadlines. The goal is to end the season solvent with a small profit while avoiding bankruptcy; the repeat test is a second policy/claim cycle including one denied or late claim and one unmitigated incident.

## Required actions

- Orientation: `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`
- Coverage: `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`
- Prevention and obligations: `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools
- Incident response: `open_incident`, `respond_to_incident`, `get_incident_status`
- Claims and aid: `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`
- Settlement and solvency: `get_fsa_payment`, `get_nav_breakdown`, `get_upcoming_obligations`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Insurance status / non-crop policies | No | Yes | Agent can call | No policy or coverage card |
| Obligations / cash-flow projection | No | Yes | Agent can call | Guided deadlines tab shows kind/amount but no action |
| Weather / work windows | Partial - today only | Yes (forecast card, `manage_work_windows`) | Agent can call | No work-window planner in Guided |
| Events | No | Yes | Agent can call | No event feed |
| Enroll / renew insurance | No | Yes; policy ids typed | Agent can call | No enrollment wizard, APH/profile display or premium preview |
| Acreage report | No | Yes | Agent can call | No deadline reminder tied to the filing |
| Upkeep / payroll / tax / labour filings | No | Yes | Agent can call | No obligations checklist |
| Buy PPE | No | Yes | Agent can call | No safety-compliance surface |
| Open / respond to incident | No | Yes | Agent can call | No playbook, deadline or loss preview |
| Incident status | No | Yes | Agent can call | Inbox-only |
| Report crop loss / claim prevented planting | No | Yes | Agent can call | No claim wizard or document checklist |
| Appeal denial | No | Yes | Agent can call | No denial code explanation |
| Non-crop loss / disaster aid / grant | No | Yes | Agent can call | No aid eligibility view |
| FSA payment / receivables | No | Yes | Agent can call | No receivables ledger |

## Critical gaps

- No risk dashboard. Policy, coverage level, premium, sales-closing date, acreage-report deadline and APH/profile data are spread across raw tool output; nothing aggregates them.
- No claim workflow. The player cannot see which event/policy/asset evidence a claim needs, whether it is timely, whether an adjuster hold is active, or what a denial code means before appealing.
- No incident console. `open_incident` / `respond_to_incident` exist but there is no playbook checklist, countdown or expected cash cost, so the one-unmitigated-loss rule is invisible until it bites.
- The payable wall is text. Guided's deadline tab prints kind, days and amount but offers no enabling-tool button (Manual's `DeadlineList` does).
- Policies, claims, incidents and grant receivables have no entity pickers; every id is typed by hand into the generic form.
- Non-crop policy coverage is not linked to the asset it protects, so the player cannot see what is underinsured.
- The AI cockpit cannot be aimed at a defensive posture; it launches a generic model run with no persona or risk policy.

## Recommended UX

- Risk cockpit card: active policies (crop and non-crop), coverage, premium due, key deadlines, and an "underinsured assets" list.
- Claim wizard: choose event/loss -> show eligible policy and required documents -> file -> track adjuster hold/decision -> appeal with the denial reason explained.
- Incident console: playbook steps, deadline countdown, cash cost, containment status, and the consequence of missing each step.
- Obligations wall shared across Guided and Manual: grouped by due window, each row with an action button.
- Aid/receivables tracker: prevented planting, disaster aid, grants, FSA payments in one ledger.
- Add a "Defensive" stance or prompt field to AI job launch.

## Priority

P1: risk cockpit and obligations wall. P2: claim wizard and incident console. P3: aid tracker and AI posture input.

## Acceptance script

1. Open `/game`, start a farm, and note the current obligations and deadlines.
2. Enroll a crop policy and a non-crop policy from Manual; file an acreage report.
3. Look for a policy card in the UI; record its absence, then read `get_insurance_status` from the inbox.
4. Trigger or wait for a loss event; report a crop loss and inspect the claim status.
5. Appeal a denied claim; confirm the denial reason is visible.
6. Open an incident and respond to each playbook step; check the deadline and cash cost.
7. Complete upkeep and payroll before their due dates; confirm no late penalty.
8. Claim disaster aid and check `get_fsa_payment`; reconcile receivables into NAV at year end.

## Core dependencies (out of scope)

- `advanceIncidentsNight` charges one unmitigated loss then escalates, so later-night recurrence is not observable - known F16-02 (Low).
- Insurance, aid and incident economics are engine/catalog contracts; the UI can only surface and sequence them.
- There is no defensive or insurance-oriented opening preset.
