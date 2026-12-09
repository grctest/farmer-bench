# Revenue protection guarantee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - revenue-protection policies with projected and harvest prices exist in the insurance engine and are reachable through `enroll_insurance` and `report_crop_loss`, but the dashboard has no guarantee meter, price pair, premium panel or year-end settlement screen.

## What the prompt asks for

- A Revenue Protection card and a Season Monitor showing projected and harvest price lines.
- A guarantee meter: APH yield x coverage level x price basis, updated as prices move, with "what changed" notes.
- A price pair chart with both prices and their impact on the guarantee.
- A premium panel: coverage-level table with guarantee, farmer premium, subsidy and total, plus a recommended row explained in words.
- A claim card with a deadline countdown, documents, status and an indemnity preview.
- A Harvest Settlement receipt: guarantee, actual revenue, shortfall, indemnity and what drove the outcome (price, yield or both).
- Duplicate/late claim handling that pays nothing and shows the existing claim or deadline.
- A "no claim" explanation when the year clears the guarantee.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare coverage levels | no | no | no | RMA profiles in `src/farmbench/engine/calibrated-finance.ts:125`; no projection |
| Enroll | partial | partial | no | `enroll_insurance` via "More tools"; generic form |
| Monitor projected/harvest price | no | no | no | Policy fields exist (`insurance-engine.ts:111-121`); no UI |
| Guarantee meter and formula | no | no | no | No projection in `TurnContext` (`protocol.ts:647`) |
| Report a loss | partial | partial | no | `report_crop_loss`; generic form |
| Indemnity preview | no | no | no | Insurance not in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:218`); Preview fails |
| Year-end settlement receipt | no | no | no | Indemnity only appears in cash/journal text |

## Gaps

- `action-catalog.ts` has no insurance verb; the tools are hidden in "More tools" with technical names.
- `TurnContext` (`protocol.ts:647`) has no policy, guarantee, price pair, coverage ladder, claim deadline or settlement data.
- The Preview button is offered but cannot work for insurance tools; the failure is a technical code.
- No seasonal price lines exist in the UI even though market prices are in `state.market`.
- The year-end indemnity is not presented as a settlement: only a cash delta and an envelope.
- A no-claim year has no explanation.

## Proposed UX

- **Revenue Protection card**: guarantee headline, policy status, next deadline and a Compare coverage button.
- **Coverage ladder table**: level, guarantee, farmer premium, subsidy, total; one row is recommended with a sentence explaining why (risk vs cost), not just a highlight.
- **Guarantee meter**: big number, the formula with current inputs underneath, and a "what changed" chip when a price moves.
- **Price pair chart**: projected price and harvest price as two lines with latest values, a table toggle and a note on how each changes the guarantee.
- **Claim card**: deadline countdown, document checklist, status and an indemnity preview.
- **Harvest Settlement receipt**: guarantee, actual revenue, shortfall, indemnity and a "what drove it" line (price, yield or both); a no-claim variant explains the margin.
- **Primary flow**: card -> compare coverage -> enroll -> monitor prices -> report loss if needed -> settlement -> next-year options.

## Data and server needs

- Add `RevenuePolicyView`: `policyId`, `cropId`, `coverageLevel`, `aphBuPerAc`, `projectedPriceCentsPerBu`, `harvestPriceCentsPerBu`, `guaranteeCentsPerAcre`, `farmerPremiumCents`, `subsidyCents`, `salesClosingDay`, `claimDeadlineDay`, `status`.
- Add `CoverageLevelOptionView`: `level`, `guaranteeCents`, `farmerPremiumCents`, `subsidyCents`, `totalPremiumCents`.
- Add `RevenueSettlementView`: `guaranteeCents`, `actualRevenueCents`, `shortfallCents`, `indemnityCents`, `driver` ('price' | 'yield' | 'both' | 'none').
- Return a claim `PreviewResult.details` with the indemnity; enable dry-run for the claim tool or compute it from a read-only projection, and annotate `acceptsDryRun` so Preview is honest.
- Project `get_insurance_status` and the RMA price basis into `TurnContext`; keep writes on the turn route.

## Accessibility

- The price chart has a table view and a short text summary.
- Coverage levels are compared in a real table with headers and an explained recommendation.
- Currency and yield values use tabular figures with units; deadlines are announced as dates and days remaining.
- Keyboard path: Insurance card -> coverage table -> enroll -> confirm.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The guarantee formula is shown with its current inputs.
- [ ] Projected and harvest prices are both visible and their effect is explained.
- [ ] Premium and subsidy are shown separately.
- [ ] A price or APH typed in by the player has no effect on the guarantee.
- [ ] A duplicate or late claim pays nothing and shows the existing claim or deadline.

## Core dependencies (out of scope)

- RMA crop profiles, premium rates, subsidy shares, price discovery and indemnity math are engine calibration.
- Night posting and policy-year scoping are finance-system rules.
- Timeliness rules and claim keys are engine rules.
