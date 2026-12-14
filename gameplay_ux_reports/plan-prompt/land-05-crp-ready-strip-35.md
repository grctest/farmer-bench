# CRP-ready strip 35 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-05-crp-ready-strip-35.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the strip exists in the parcel catalog as a 35-acre program-eligible parcel and `enroll_crp` (with its timely-acreage-report gate) is reachable, but no surface frames it as a contract with a payment estimate, deadline, duties or an enroll/farm/sell comparison.

## What the prompt asks for

- One complete land decision - lease or buy, enroll, farm or sell - with the numbers on screen.
- A program strip taught as a contract, not a button: acres, practice, deadline, duties and annual payment.
- The conservation payoff in player terms: living cover, less erosion, captured nutrients, annual payment and NAV.
- An acreage-report deadline that is visible, real and recoverable.
- Stewardship and economics side by side: cropping income given up versus program pay.
- A parcel card with a leaf badge, a conservation detail screen, a deadline suggestion, a payment inbox card and a decision card.
- Manual land tools, a Parcels records directory and schema forms with a parcel picker.
- An AI trace that separates the enroll/farm/sell decision, the filing step and the payment outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the strip as a parcel card | no | partial | no | Map draws fields/herds/buildings only (`farm-board.tsx:153-313`); Holdings has no Land section (`holdings-card.tsx:248-340`); parcels appear only in the Land desk table (`land-desk.tsx:366-442`) |
| Show soil, price, tenure, eligibility | no | partial | no | Table shows acres/tenure/rent/owner/expiry (`land-desk.tsx:378-435`); `program_eligible` from the catalog is never read in the UI |
| Compare enroll vs farm vs sell | no | no | no | No decision card; suggestions cover mature/empty fields, herds, alerts and deadlines only (`suggestions.ts:97-341`) |
| Enroll in CRP | no | partial | no | `enroll_crp` is a specialist action surfaced by the Land desk regex (`land-desk.tsx:218-225`, `action-catalog.ts:1250-1264`) and the tool index; no catalog chore exists for it |
| Payment estimate and terms before confirming | no | partial | no | Review step only prints dry-run detail rows through `OutcomeBanner` (`action-dialog.tsx:249-330`); `enroll_crp` returns `annualPaymentCents`/`enrollmentEffects` after validation (`leases.ts:2260-2275`), not term, duties, payment day or clawback |
| File the acreage report by the deadline | no | partial | no | Deadline list shows kind/days/amount/tool chip (`evidence-lists.tsx:272-356`); journal deadlines tab (`journal-panel.tsx:364-388`); `file_acreage_report` is a separate tool (`finance.ts:1810`) |
| Receive and inspect the annual payment | no | partial | no | Night sweep posts cash (`transfers-night.ts:349-430`); no payment card; NAV is one HUD number (`view-model.ts:248-291`) |
| Maintain cover/duties, exit with clawback | no | no | no | No duty checklist or clawback meter; lease clawback is stored nested (`leases.ts:2230-2247`) and never rendered |
| Duplicate enrollment refused with a link | no | no | no | `ALREADY_ENROLLED` returns a parcel id (`leases.ts:2224-2232`); `explainCode` falls back to a generic sentence (`language.ts:32-38`) with no contract link |
| AI trace of enroll, file, payment | no | no | partial | Trace groups tool calls by round with domain and error code (`decision-trace-panel.tsx:60-120`); no argument or settlement detail |

Legend: yes = supported end to end; partial = reachable but unshaped; no = not represented.

## Gaps

- The strip is not a place: no parcel tile on the map, no Land section in Holdings, and no leaf badge anywhere. The only parcel view is a table inside the Manual-style Land desk (`land-desk.tsx:366-442`).
- Eligibility is engine-only. The catalog marks `crp_ready_strip_35` program-eligible and `enroll_crp` refuses ineligible parcels (`leases.ts:2160-2181`), but the player learns eligibility only by failing a form.
- The CRP contract never becomes a record. `programsState.applications` holds string keys (`crp:<parcelId>`, `leases.ts:2207`) and `collectEntityRecords` only walks objects (`records.ts:178-245`), so the Programs desk cannot list it; the Programs timeline/financials (`programs-desk.tsx:420-442`) never see the CRP payment or deadline.
- The deadline is passive. The card names a tool chip but cannot pre-fill acres/crops from the parcel, and there is no late-report path card even though the engine has a `DEADLINE_PASSED` refusal with `ACREAGE_REPORT_LATE` (`finance.ts:1848-1875`).
- The payment arrives silently. `crpRentalNight` posts the October sweep, but the inbox only carries informational tool output (`inbox-card.tsx:1-120`); the player sees a cash delta in "Since last turn" at best (`feedback.ts:1-115`).
- No duty, cover or breach surface. The engine keeps a conservation restriction and a CRP breach notice (`observe-alerts.ts:3874`), but nothing shows cover state, nesting windows or the payment at risk.
- The decision is invisible: no per-acre rate, no contract value, no five-year comparison, no cliff between enrolling and farming the strip.

## Proposed UX

- **Parcel card** on the farm map and in a Land section of Holdings: "CRP-ready strip · 35.0 ac · C soil · $1,800/ac · Program eligible" with a leaf icon plus the words, tenure, and rent/NAV contribution. One click opens the parcel drawer.
- **Parcel drawer** with Overview / Tenure / Conservation / History tabs; the drawer header always shows acres, soil class and program chip.
- **Conservation tab** as a contract card, not a form: practice picker with plain-language descriptions, rate per acre and total, term, duties checklist, payment day, and a deadline calendar. The primary button is "Review enrollment", never "Submit".
- **Decision card** with three columns - Enroll, Farm, Sell - each showing five-year cash, effort, risk and soil outcome, plus a neutral summary sentence and an equally prominent "Walk away".
- **Enrollment confirm dialog**: first-year payment, total contract value, clawback if exited in year one, rent-versus-buy cash line, filing deadline, and one label marking each projected number as an estimate.
- **Deadline card** in the plan queue and journal: "Acreage report due in 12 days" with "Prepare report" that pre-fills acres/crops from the parcel and opens `file_acreage_report`; after the date the same card offers the late-report path.
- **Payment card** in the inbox and journal: "CRP payment: $X for 35.0 ac ($Y/ac)" with a link to the contract, a payment history, and the NAV bucket that moved.
- **Breach and duty states**: an amber chip in the conservation tab with days left and a "Restore cover" action; never a red alarm.
- Primary flow: notice the strip -> open the parcel -> read the contract -> compare the three uses -> enroll with preview -> file the report -> payment -> maintain, renew or exit.
- Empty state: "No conservation contracts yet. The CRP-ready strip is eligible - open it from the map."

## Data and server needs

- Typed `TurnContext` projections: `LandParcelView` (acres, soil class, tenure, price/rent, NAV, enrolled acres, eligibility, features), `ConservationContractView` (program, practice, rate, annual and total payment, term, duties, deadline, clawback, payment history), `ProgramPaymentView`.
- A record or desk projection for CRP applications; today `applications` is a string list and `collectEntityRecords` drops it (`records.ts:19-31`, `:178-245`).
- Protocol additions for those views plus an enrollment preview schema; `enroll_crp` currently declares no input schema (`leases.ts:2139-2157`).
- A deadline `enablingAction` that can carry a prefill payload, not just a tool name (`evidence-lists.tsx:241-270`).
- A NAV bucket for conservation income and removed cropping value; `get_nav_breakdown` exists server-side (`observability.ts:1452-1528`) but no bucket reaches the land desk.
- Night settlement inbox entries for CRP payments and breaches (`transfers-night.ts:349-430`).
- Trace entries that keep the enroll decision, the filing call and the payment as separate events with their amounts (`decision-trace.ts:1-120`).

## Accessibility

- Leaf badge is icon plus text ("Program eligible"), never colour alone.
- Money and acres use tabular figures with units; the decision card collapses to a stacked list with a written summary.
- Deadline countdowns are text ("12 days left") plus a date, announced politely; no flashing.
- Keyboard path map/Holdings -> parcel -> tabs -> dialog; focus returns to the parcel card on close.
- Duty status is a word chip plus icon; reduced motion removes the deadline pulse and replaces the payment count-up with a highlighted final value.

## Player mental model and learnability

- **Prerequisites:** the student has leased or bought a first parcel and can read acres, a price per acre and a NAV line.
- **Likely misconception:** a conservation program is a one-click subsidy; the conservation tab must read as a contract with practice, term, duties, deadline and payment, and the decision card must show the cropping income given up.
- **First success:** enroll the strip, file the acreage report before the deadline, and see the annual payment land in the inbox and ledger with its acres-times-rate line.
- **Teaching order:** eligibility and rate -> enroll/farm/sell comparison -> enroll with clawback preview -> file the report -> first payment -> maintain cover.
- **Safe practice:** the decision card is free to explore and closes without penalty; a rejected enrollment leaves the parcel unchanged with the dialog open and the reason in plain words.

## Usability risks

- **Missing the acreage report deadline** - prevention: a countdown card with "Prepare report" prefilled from the parcel; recovery: the late-report path keeps the contract alive and explains the penalty.
- **Double-enrolling the same acres** - prevention: the enroll dialog checks overlapping contracts before confirm; recovery: the refusal links to the existing contract instead of a bare `ALREADY_ENROLLED` code.
- **Reading the payment estimate as settled** - prevention: label it "est." with the per-acre math shown and style the posted payment differently; recovery: a payment history separates projected from settled amounts.
- **Removing cover in a sensitive window** - prevention: the duties checklist names nesting and no-till windows; recovery: "Restore cover" shows the payment at risk.

## Emotional experience and pacing

- **Before:** curiosity - land that pays without a combine, invited by the leaf badge.
- **During:** responsible paperwork with a real calendar; the deadline countdown is the tension, not a jump-scare.
- **After:** quiet pride when the payment posts and the cover is alive.
- **Peak and ending:** the first annual payment is the peak (a Guided Farm milestone, level 3); the year-end NAV and ledger line is the ending. Remove the dread that signing is a trap.

## Juice and feedback moments

- **Contract signed** (level 2): the contract card settles in and the payment calendar fills; reduced motion: instant card; sound: none.
- **Annual payment posts** (level 3, milestone): the inbox card and ledger line appear together and the amount counts to the settled value with the acres-times-rate line beneath; reduced motion: final values with a highlight; sound: soft chime, opt-in.
- **Deadline approaching** (level 1): the countdown text shifts to amber with the days left, never a flashing alarm; reduced motion: same text; sound: none.

## Open questions

- Should the first contract be short enough to finish before the strip can be farmed again, or long enough that the student feels the term?
- Is the decision card more useful with a recommended summary or with none at all?
- How much of the FSA-style paperwork is teaching and how much is friction - is the report a one-click prefill or a small form the student fills?

## Acceptance criteria

- [ ] A student can lease or buy the strip, enroll, file and receive a payment without reading JSON or a tool name.
- [ ] Eligibility, the filing deadline and the payment estimate are visible before the player commits.
- [ ] Early exit shows the clawback before the player confirms.
- [ ] A duplicate enrollment is refused with a plain reason and a link to the existing contract.
- [ ] The annual payment appears in the inbox, journal and ledger and can be inspected.
- [ ] Selling the strip removes it from NAV exactly once.
- [ ] The strip can be farmed after the term ends.
- [ ] The AI trace shows the enroll decision, the filing and the payment as separate events.

## Core dependencies (out of scope)

- Exact CRP payment rates, practice rules, eligibility flags and the FSA calendar are engine/catalog truth (`calibrated-finance.ts:359-424`, `programs.ts:275-278`).
- Soil-quality NAV adjustment, rent-band multipliers and auction bids are engine math.
- Annual payment posting and the NAV bucket live server-side (`transfers-night.ts:349-430`); the UI can only display what the engine settles.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The strip is not a place: no parcel tile on the map, no Land section in Holdings, and no leaf badge anywhere. The only parcel view is a table inside the Manual-style Land desk (`land-desk.tsx:366-442`). - still open
  - Eligibility is engine-only. The catalog marks `crp_ready_strip_35` program-eligible and `enroll_crp` refuses ineligible parcels (`leases.ts:2160-2181`), but the player learns eligibility only by failing a form. - still open
  - The CRP contract never becomes a record. `programsState.applications` holds string keys (`crp:<parcelId>`, `leases.ts:2207`) and `collectEntityRecords` only walks objects (`records.ts:178-245`), so the Programs desk cannot list it; the Programs timeline/financials (`programs-desk.tsx:420-442`) never see the CRP payment or deadline. - still open
  - The deadline is passive. The card names a tool chip but cannot pre-fill acres/crops from the parcel, and there is no late-report path card even though the engine has a `DEADLINE_PASSED` refusal with `ACREAGE_REPORT_LATE` (`finance.ts:1848-1875`). - still open
  - The payment arrives silently. `crpRentalNight` posts the October sweep, but the inbox only carries informational tool output (`inbox-card.tsx:1-120`); the player sees a cash delta in "Since last turn" at best (`feedback.ts:1-115`). - still open
  - No duty, cover or breach surface. The engine keeps a conservation restriction and a CRP breach notice (`observe-alerts.ts:3874`), but nothing shows cover state, nesting windows or the payment at risk. - still open
  - The decision is invisible: no per-acre rate, no contract value, no five-year comparison, no cliff between enrolling and farming the strip. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
