# Biogas digester - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/55-biogas-revenue-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `build_digester`, `settle_biogas_revenue` and `apply_digestate` exist, but there is no requirements checklist, feedstock gauge, revenue ticket, digestate planner or cumulative-revenue card.

## What the prompt asks for

- A digester as a project with requirements: herd size, power, manure supply and capital.
- Feedstock flowing: manure in, gas and digestate out, with a readable gauge.
- Annual revenue posted as a settlement tied to the digester, not a mystery credit.
- Digestate returned to fields as a nutrient benefit the player can apply and see.
- The trade-off taught: capital tied up, dependency on the herd.
- A project card tracking cumulative revenue against capital.
- A locked state that names the unmet requirement and links to the fix.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Biogas card with locked requirements | no | partial | no | `build_digester` is a specialist/raw tool; no requirements are displayed |
| Build preview (capital, revenue, payback) | partial | partial | no | Generic dry-run `PreviewResults` if accepted |
| Feedstock gauge and manure routing | no | no | no | No projection or routing tool is surfaced |
| Annual revenue ticket | no | no | no | Result message only; `sales.energyExport` carries an annual revenue figure but is unrendered |
| Digestate application with nutrient preview | partial | partial | no | `apply_digestate` specialist form; field select from `entity-options.ts` |
| Cumulative revenue versus capital | no | no | no | No project view |

## Gaps

- No Biogas card, requirements checklist or lock reason; the player must find the tool and guess the gates.
- No feedstock state: manure in storage versus daily need is not projected.
- Revenue is a journal message; no ticket, period, cash delta or cumulative total.
- Digestate is a raw application form with no nutrient delta preview, capacity limit or `versus raw manure` comparison.
- No project card or payback tracking.
- The herd-size dependency and power dependency are invisible until the build fails.

## Proposed UX

- **Guided Farm, Diversify > Biogas.** A Biogas card that is visible even when locked, with a requirements checklist: herd size (`90 of 150 cows`), power availability, manure supply and capital, each with a check or a reason and a fix link.
- **Digester card.** Once built: feedstock gauge (`68% full, 12 days of feedstock`), gas output estimate, annual revenue, days since last payment and condition.
- **Build dialog.** Capital, annual revenue, simple payback, feedstock assumption and digestate nutrient value before confirmation.
- **Revenue ticket.** Period, revenue, cash delta and cumulative total in the inbox.
- **Digestate planner.** Field picker, application rate, N-P-K preview, capacity limit and a raw-manure comparison; applying updates the field card.
- **Resale card.** If the digester can be disposed of, the resale share and resulting cash.

Primary flow: Diversify -> Biogas -> requirements -> build -> digester card -> annual ticket -> digestate planner.

## Data and server needs

- Add a `biogas` projection to `TurnContext`: digester (built, capacity, condition, annual revenue, last payment day, cumulative revenue, capital, resale share), requirements (herd size current/target, power, manure supply), feedstock (available, daily need, days), and digestate (stored, field capacity).
- Render the existing `sales.energyExport.digesterAnnualRevenueCents` from `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; add a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Return `get_nutrient_status` and digester status as structured data for the planner.
- Extend `TurnResultView` with a revenue receipt or persist the ticket in the inbox.
- Manure routing may not exist as a tool; if the engine derives feedstock automatically, show it read-only rather than inventing a control.

## Accessibility

- Keyboard path from the Diversify card to the project and planner.
- The requirements checklist uses text plus icon.
- The feedstock gauge also shows a number (`68% full, 12 days`).
- Revenue and nutrient values are tabular with units.
- Reduced motion removes the gas-flame animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The locked state explains what unlocks the digester.
- [ ] Building shows capital, revenue and payback before confirmation.
- [ ] Annual revenue lands in cash with a ticket tied to the digester.
- [ ] Digestate application changes field nutrients visibly.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A failed build leaves the farm unchanged and names the blocker.

## Core dependencies (out of scope)

- Digester capital, annual revenue, gate thresholds and resale share are engine/catalog values.
- Manure production and digestate nutrient content come from the herd/environmental systems.
- Power availability comes from the power system.
- NAV treatment of the digester asset comes from scoring.
