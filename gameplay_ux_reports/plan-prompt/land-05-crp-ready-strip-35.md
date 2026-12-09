# CRP-ready strip 35 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-05-crp-ready-strip-35.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `enroll_crp`, `unenroll_crp`, `buy_land`, `sell_land` and `create_lease` are reachable through the generic action catalog and tool browser, but no surface shows a parcel card, eligibility, payment estimate, deadline or enroll/farm/sell comparison.

## What the prompt asks for

- A complete land decision (lease, buy, enroll, farm, sell) with the numbers on screen.
- A program strip framed as a contract: acres, practice, deadline, duties and annual payment.
- The conservation payoff in player terms: living cover, less erosion, captured nutrients, annual payment and NAV.
- A visible, recoverable acreage-report deadline.
- A small, forgiving first land lesson rather than a paperwork trap.
- Stewardship and economics side by side: what farming would make versus what the program pays.
- Parcel card with a leaf badge, conservation detail screen, deadline suggestion, payment inbox card and an enroll/farm/sell decision card.
- Manual land tools, a Parcels records directory and schema-driven forms with a parcel picker.
- An AI trace where the enroll/farm/sell decision, the filing step and the payment outcome are separate inspectable events.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the strip as a parcel/listing card | no | partial | no | Map draws only fields, herds and buildings (`farm-board.tsx:44-68`); Records lists generic entities with kind/id/detail (`records-dialog.tsx:76-105`) |
| Compare enroll vs farm vs sell | no | no | no | Suggestions only cover mature/empty fields, herds, alerts and deadlines (`suggestions.ts:24-113`) |
| Enroll in CRP | partial | partial | no | `enroll_crp` has no catalog definition, so it lands as a specialist button (`action-catalog.ts:624-640`) or a tool-list entry (`PlayScreen.tsx:667-792`) |
| See payment estimate and contract terms before confirming | no | no | no | Action dialog shows schema inputs and a text preview only (`action-dialog.tsx:104-175`); `PreviewResult` carries `changedSections`/`message` (`protocol.ts:690-698`) |
| File the acreage report by the deadline | no | partial | no | Deadline card lists kind, days until, amount and enabling tool (`evidence-lists.tsx:272-356`); journal has a deadlines tab (`journal-panel.tsx:261-284`) |
| Receive and inspect the annual payment | partial | partial | no | Payment arrives as inbox text/journal lines (`journal-panel.tsx:198-241`); HUD shows one NAV figure (`view-model.ts:156-163`) |
| Maintain cover/duties, exit with clawback | no | no | no | No duty checklist, cover state or clawback preview anywhere |
| Duplicate enrollment refused with a link | no | no | no | Tool errors surface as a code plus message (`language.ts:32-38`) |
| Sell with lien awareness and NAV removal | partial | partial | no | `sell_land`/`release_lien` are tools; NAV is a session badge (`PlayScreen.tsx:463-465`) with no portfolio breakdown |

## Gaps

- No land/parcel entity in any view: the Guided Farm map is field/herd/building only, and Holdings has animals, equipment, workers, buildings and inventory - no Land section (`holdings-card.tsx`).
- No conservation screen, contract card, payment calendar or duties checklist; the only conservation UI is a generic tool form.
- No decision card or economic comparison; no payment-per-acre or total-contract-value projection.
- The deadline card is passive: it shows a due date and a tool chip but cannot pre-fill or open a filing flow.
- NAV is a single number in the HUD; no bucket explains easement income versus removed crop value.
- The leaf badge, cover state and erosion/nutrient payoff have no representation.

## Proposed UX

- **Parcels tab in Holdings** listing each parcel with acres, soil class, tenure, price/rent, NAV contribution and a program chip. The CRP-ready strip gets a leaf icon plus the word "Program eligible".
- **Parcel detail drawer**: overview, Tenure, Conservation, History tabs. Conservation shows practice cards with plain descriptions, `$X/ac · $Y total`, term, duties checklist and a deadline calendar.
- **Decision card** with three columns (Enroll / Farm / Sell), each showing five-year cash, effort, risk and soil outcome, plus a neutral summary sentence. A "walk away" action closes it without penalty.
- **Enrollment dialog**: practice picker, acres, payment estimate, total contract value, first-year clawback, filing deadline and a rent-vs-buy cash comparison in one confirm panel.
- **Deadline card** in the plan queue: "Acreage report due in 12 days" with a one-click "Prepare report" that pre-fills acres and crops from the parcel, and a "File late" path after the date.
- **Payment inbox card**: "CRP payment: $X deposited for 35.0 acres" linking to the contract and a payment history.
- Primary flow: map/ Holdings -> parcel -> Conservation -> compare -> enroll -> deadline -> payment -> maintain or exit.

## Data and server needs

- Add typed projections to `TurnContext`: `LandParcelView` (acres, soil class, tenure, price/rent, NAV, enrolled acres, eligibility), `ConservationContractView` (practice, rate, payment, term, duties, deadline, clawback), `ProgramPaymentView`.
- Protocol: `LandParcelView`, `ConservationContractView`, `ProgramPaymentView`, `EnrollPreviewView` in `protocol.ts`; routes `GET /api/sessions/:id/land`, `GET /api/sessions/:id/land/:parcelId`, with previews through `POST /api/sessions/:id/preview`.
- `observation.ts` already forwards field/herd/inventory/crop/product projections; parcels and land enterprises must be added there. `records.ts` skips market/evidence/climate (`records.ts:15-29`), so contract details cannot be rebuilt from Records.
- `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`); cover-crop seed and practice ids need a deliberate safe projection.

## Accessibility

- Leaf badge is icon plus text ("Program eligible"), never color alone.
- Deadline is written text ("12 days left") and also a date; countdowns do not rely on animation.
- Money and acres use tabular figures with units; decision-card columns reduce to a stacked list with a text summary.
- Keyboard path: map/Holdings -> parcel -> tabs -> dialog; focus returns to the parcel card on close.
- Reduced motion disables the deadline pulse; duty status uses a word chip plus icon.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Eligibility, filing deadline and payment estimate are visible before committing.
- [ ] Early exit shows the clawback before confirmation.
- [ ] A duplicate enrollment is refused with a plain reason and a link to the existing contract.
- [ ] The annual payment appears in the inbox, journal and ledger, and NAV updates exactly once.
- [ ] Selling the strip removes it from NAV exactly once and the strip can be farmed after the term.

## Core dependencies (out of scope)

- Exact CRP payment rates, practice rules, eligibility flags and the FSA calendar are engine/catalog truth.
- Soil-quality NAV adjustment, rent-band multipliers and auction bids are engine math.
- Annual payment posting and the NAV bucket live server-side; the UI can only display what the engine settles.
