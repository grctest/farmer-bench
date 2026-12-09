# Certification auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-19-certification-auditor.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Enrollment, record logging and certification reads exist as tools, but there is no certification office, records binder or audit notice, and the premium only resolves through the market sale path, so the transition-and-audit loop has no player-facing surface.

## What the prompt asks for

- Compare six certification programs, enroll, carry a transition timeline, maintain records and sell certified.
- Make the audit honest: audits are seeded and unannounced, not bookable; the UI must say so plainly.
- Teach record discipline: incomplete records fail an audit.
- Make false claims costly: selling a premium without a valid certificate triggers suspension, not quiet profit.
- Provide a real recovery path: suspension, explanation, reinstatement.
- Provide program cards, a transition timeline, a records binder, an audit notice, an audit result, a suspension banner and certified-sale badges.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare six programs | no | no | no | `get_certifications` can be called, but no comparison table or cards |
| Enroll | no | partial | partial | `apply_certification` is a generic tool; Guided only via "More tools" |
| Transition timeline | no | no | no | No projection of years completed/remaining |
| Records binder | no | partial | no | `log_certification_record` is a generic form; no checklist or readiness score |
| Audit notice and result | no | no | no | Seeded audits are engine-side; no banner or result card |
| Suspension and reinstatement | no | partial | no | `reinstate certification` exists as a tool; no suspension banner or fix explanation |
| Certified sale badge | no | partial | no | Market channels resolve certification on sale; the UI shows no base vs premium split |
| Honest "no bookable inspector" copy | no | no | no | No certification office at all |

## Gaps

- `Guided Farm`: no Records -> Certification office, no program cards and no transition timeline. Certification actions are buried among specialist tools.
- No comparison table with transition years, per-acre cost, price premium and audit probability.
- No records binder grouped by production/input/sales/habitat with attached/missing status and a readiness score.
- No audit notice or result card naming the record that failed.
- No suspension banner with the reason, fix and `Reinstate` action.
- `Market` sale UI does not separate base price from certified premium; a false claim shows only as an error code.
- `AIScreen`: no decision line on transition and audit risk; transcript lists tool names.

## Proposed UX

Add a **Records -> Certification office**.

- **Program cards (six):** Organic, Organic transition, Welfare certified, Grass-fed, Local CSA, Pollinator-friendly - each with transition years, audit chance, premium, per-acre cost and a one-sentence trade-off.
- **Transition timeline:** years as filled markers with text ("Year 2 of 3").
- **Records binder:** grouped checklist rows (production, input, sales, habitat) with attached/missing status and a readiness score.
- **Audit notice:** "A certification audit may occur this year" before, "Audit today" when it fires, and the plain note that audits are random and cannot be booked.
- **Audit result:** checks passed/failed, the failing record and the consequence.
- **Suspension banner:** the reason ("Premium claimed on an incomplete certificate"), the fix and `Reinstate`.
- **Market certified badge:** base price and certified premium shown separately.

Primary flow: see premium -> compare -> enroll -> keep records -> audit -> pass or fix -> sell certified or reinstate.

## Data and server needs

- Add a `certification` projection to `TurnContext`: programs (transition years, cost, premium, audit chance), enrolled programs with transition progress, records checklist with status, audit readiness/status and suspension state.
- Add certified-sale resolution data to the market outlet projection so the badge and premium split are visible before the sale.
- Surface `apply_certification` costs and post-enrollment state as typed receipt fields; add `CertificationOfficeView`, `ProgramView` and `BinderRowView` to `protocol.ts`.
- Ensure `certifications` records appear in `records.ts` (the walk already covers non-skipped state keys) and add the certifier as a counterparty if standing exists.
- Reuse `apply_certification`, `log_certification_record`, `get_certifications` and reinstatement.

## Accessibility

- Program comparison is a real table with row and column headers, sortable by keyboard.
- Premium and cost are dollars; percentages are labelled "premium" or "audit chance".
- Transition years use text ("Year 2 of 3") beside markers.
- Audit and suspension banners are announced; reinstatement confirmation is a clear dialog.
- Reduced motion removes badge sparkle; the certified stamp remains as text.
- Records binder rows are checkbox-style with attached/missing text.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare programs and explain why one takes longer but pays more.
- [ ] Enrolling posts the per-acre cost once and starts a visible transition.
- [ ] There is no bookable inspector, and the UI explains seeded audits honestly.
- [ ] An incomplete record visibly fails an audit with the exact gap.
- [ ] A false premium claim leads to suspension, not silent cash.
- [ ] Reinstatement is possible through a clear fix-and-explain flow.
- [ ] A certified sale pays the premium only with a valid certificate.

## Core dependencies (out of scope)

- Audit randomness, premium market depth and the certification state machine are engine-owned; the UX surfaces their results.
- A bookable inspector interaction would require core/registry work; this prompt deliberately presents seeded audits instead.
- Whether the Local CSA program needs an outlet flag is a core/market question; the UI reflects the configured outlets.
- Detailed certification standards and record schemas are compliance content; the binder reads what exists.
