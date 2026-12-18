# CRP-ready strip 35 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-05-crp-ready-strip-35.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Programs desk already treats a conservation record as a contract-like object: it itemises payment, premium, payment limit and clawback rows, derives a `Remaining` row explicitly as an estimate, and shows deadlines and NAV delta with a named basis (`src/_astro/src/components/game/programs-desk.tsx:113-145`, `:162-193`, `:379-390`; `src/_astro/src/game/program-plan.ts:258-306`). A Program application wizard previews a chosen program and acres before opening the form, and the catalog exposes `enroll_crp` (`src/_astro/src/components/game/program-application-wizard.tsx:67-137`; `src/_astro/src/game/action-catalog.ts:1255-1259`). What the prompt needs but the dashboard does not provide is the *strip as a land decision*: no leaf-badged parcel card on the map, no enroll/farm/sell decision card, no practice picker with plain descriptions, no `prepared` versus `filed` state, and no binding refusal for overlapping acres with a link to the existing contract.

## What the prompt asks for

- Make the 35-acre C-soil strip a complete land decision: lease or buy, enroll, farm or sell, with the numbers on screen.
- Teach that a program strip is a contract - acres, practice, deadline, duties and a payment - not a button.
- Show the conservation payoff in player terms: living cover, less erosion, captured nutrients, an annual payment and NAV.
- Make the acreage-report deadline real, visible and recoverable.
- Keep it small and forgiving: a first land lesson, not a paperwork trap.
- Guided Farm: leaf-badged parcel card, `Conservation strip` detail screen, a deadline suggestion in the plan queue, an annual-payment card in the inbox, and a decision card comparing enroll / farm / sell.
- Manual: More Tools > Land and Records > Parcels, with schema-driven forms and a parcel picker.
- AI cockpit: enroll/farm/sell decision, filing step and payment outcome as inspectable trace events.
- Practice picker listing plain descriptions, payment per acre and term; acreage report prefilled from the parcel with the contract cap shown.
- Receipts for enrollment and filing; `est.` on the annual amount until the engine settles the payment.

## Current UX support

Legend: yes = the surface exists and shows the value end to end; partial = something exists but is generic or incomplete; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card with leaf/eligibility badge | partial | partial | no | Land desk prints soil class, tenure and rent (`land-desk.tsx:368-450`); map shows fields only (`farm-board.tsx:21`, `:137-187`); no leaf chip |
| Program/contract record as a contract | partial | partial | no | Programs desk financials, timeline, duties/audit and NAV delta (`programs-desk.tsx:424-446`, `:113-193`) |
| Enroll action | partial | partial | no | `enroll_crp` catalog action with a curated label (`action-catalog.ts:1255-1259`, `tool-labels.ts:34`); wizard previews then opens the form (`program-application-wizard.tsx:82-137`) |
| Practice picker with descriptions/rate/term | no | no | no | Wizard picks a program id/label only (`program-application-wizard.tsx:140-175`); no practice rows |
| Decision card enroll / farm / sell | no | no | no | No comparison surface; program wizard lists one program at a time |
| Deadline countdown + filing step | partial | partial | no | `programPlan` surfaces deadline days with warnings (`program-plan.ts:146-166`); `context.deadlines` listed on the record (`:718-733`) |
| `Prepared` versus `filed` distinction | no | no | no | No filing-state field in the wizard or record sections |
| Annual payment `est.` until settled | partial | partial | no | Desk adds `(est.)` when a record reports an estimate basis (`programs-desk.tsx:37-44`); `Remaining` marked estimate (`program-plan.ts:297-304`) |
| Clawback preview before signing | partial | partial | no | Clawback appears on a record's financials (`program-plan.ts:230`, `:277-285`), not in the application preview (`program-application-wizard.tsx:107-137`) |
| Overlap refusal with link to existing contract | partial | partial | no | `programPlan` warns "check stacking limits" and names the other record (`program-plan.ts:170-185`); it does not refuse or deep-link |
| Enrollment and filing receipts | partial | partial | no | Generic action-dialog receipt with settlement lines (`action-dialog.tsx:1043-1094`); no contract/filing receipt |
| Payment in inbox and ledger | partial | partial | no | Payment rows on the Programs desk (`programs-desk.tsx:113-149`); inbox card is not program-specific |
| Empty state for the eligible strip | partial | no | n/a | Generic "No program records match" (`programs-desk.tsx:613`) |
| AI decision trace for enroll/file/pay | no | no | partial | `enroll_land_enterprise` maps to market (`decision-trace.ts:89`); trace shows tool names/domains only |

## Gaps

- **No strip as a land object.** The land market table shows soil class, tenure and rent (`land-desk.tsx:368-450`) but no leaf badge, eligibility word, cover state or conservation payment estimate; the farm map has no parcel layer (`farm-board.tsx:21`).
- **No comparison of uses.** The prompt's five-year enroll/farm/sell card has no counterpart. `programPlan` only renders lines, warnings and a checklist for one program (`program-plan.ts:115-201`).
- **Practice selection is an id.** The wizard selects from `programChoices` by `record.id`/`label` (`program-application-wizard.tsx:151-173`) - no practice description, per-acre payment or term beside the row.
- **Acres are not bounded.** The acres input is `type="number" min={0}` with no upper bound from eligible acres and no default of all eligible acres (`program-application-wizard.tsx:208-220`).
- **`Prepared` vs `filed` is absent.** The plan queue surfaces deadlines (`program-plan.ts:146-166`) but there is no filing state, so a prepared report can look cleared.
- **Stacking is a warning, not a refusal.** `programPlan` says "avoid stacking two programs" (`program-plan.ts:180-184`) but does not block the action or link to the conflicting contract.
- **Clawback is not in the pre-commit preview.** It is only a financial row on an existing record (`programs-desk.tsx:113-145`), so a first-time enrollee cannot see year-one exit cost before signing.
- **Receipt does not restate the contract.** `ReceiptStage` shows a generic `ToolReceipt` with settlement-key lines (`action-dialog.tsx:1082-1094`, `settlement-preview.ts:63-65`); practice, acres, term, duties and payment day are not on it.
- **Trace is tool-shaped.** `buildDecisionTrace` groups by tool and domain (`decision-trace.ts:175-246`), so the model's enroll/file/pay steps are not separately inspectable.

## Proposed UX

- **CRP-ready parcel card** (Land desk + map inspector): `CRP-ready strip · 35.0 ac · C soil · $1,800/ac`, a text-plus-icon `Program eligible` leaf chip, tenure, rent and NAV contribution. Open the `Conservation strip` detail screen from it.
- **Conservation tab:** a practice picker with one row per practice - plain description, rate per acre, total for the strip's acres, term and duties checklist (cover maintained, no tillage in sensitive windows, setbacks honoured) - plus a deadline calendar.
- **Decision card:** three stacked sections on narrow screens - Enroll, Farm, Sell - each with five-year cash, effort, risk and soil outcome and one plain summary line that states the numbers and recommends nothing.
- **Enrollment confirm:** annual estimate, total contract value, year-one clawback, rent-versus-buy cash comparison and filing deadline, all before commitment; the amount carries `est.` until the engine posts it.
- **Acreage report:** the deadline card reads `Acreage report due in 12 days` with `Prepare report`; the form prefills acres and crops from the parcel, caps acres at eligible acres, and names the day it clears. `Prepared` and `filed` are visibly different states and only a filing receipt clears the deadline.
- **Payment inbox card:** `CRP payment: $X deposited for 35.0 acres` linking to the contract and its acres×rate breakdown.
- **Overlap and duplicate refusal:** a plain reason plus a link that opens the existing contract.
- **Empty state:** `No conservation contracts yet. The CRP-ready strip is eligible - open it from the map.`
- Reuse the **Office desk shell**, **plan queue**, **suggestions**, **inbox**, **action dialog** (preview -> receipt), **schema forms**, **entity pickers**, **Records**, **holdings**, **farm map** and **AI cockpit**; no new desk.

## Data and server needs

- Project a parcel view that carries eligibility, cover state, the conservation payment estimate and the leaf badge; soil class is currently a raw value (`land-desk.tsx:428-435`).
- Publish practices with plain descriptions, per-acre rate, term, duties and eligible acres so the picker need not show ids.
- Expose the filing action state (`prepared` / `filed`) and a filing receipt; today only a generic program action is offered.
- Publish the annual amount with an explicit settled/estimate basis; the desk already has an `honest basis` helper (`programs-desk.tsx:37-44`) that can be carried into the wizard.
- Publish overlapping-contract conflicts as a structured refusal with the contract id for a deep link; currently only a warning string exists (`program-plan.ts:180-184`).
- Carry clawback into the enrollment preview and the contract receipt, not just the record financials.
- Redaction: show practice and parcel names, never `programId`, `parcelId` or tool names; the wizard currently prints `entry.id` (`program-application-wizard.tsx:159`).

## Accessibility

- Leaf badge is text plus icon; deadline countdowns are announced as text (`12 days left`), not only by an icon.
- Money and acres use tabular figures with units; the decision card has a text summary under each section.
- Keyboard path: map -> parcel -> tabs -> dialog; focus returns to the parcel card on close; the action dialog already traps focus and restores it (`action-dialog.tsx:264`, `:284`).
- Reduced motion disables any map pulse; `prefers-reduced-motion` and `data-motion='reduced'` are seeded in `global.css:216-233`, `:263-279`.
- At 360 px the decision card stacks as full-width sections, the duties checklist and calendar do not overflow, practice rows keep 44 px targets, and axe reports no serious/critical violations.
- Names match visible content: the practice picker's accessible name is its description, not `programId`.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be leased, bought and farmed, and that some land earns without a crop.
- **Likely misconception:** a conservation program is a one-click subsidy. The conservation tab must present a contract with a practice, term, duties, a filing deadline and a payment.
- **First success:** enroll the strip, file the acreage report before the deadline, and see the annual payment land in the inbox and ledger.
- **Teaching order:** inspect eligibility -> compare enroll/farm/sell -> enroll -> file the report -> receive a payment -> maintain cover.
- **Safe practice:** the decision card compares five-year cash, effort, risk and soil outcome before any contract is signed; rejected enrollment leaves the parcel untouched.

## Usability risks

- **Missing the acreage-report deadline** - prevention: countdown plus `Prepare report` prefilled from the parcel; recovery: a late report can be reopened.
- **Double-enrolling the same acres** - prevention: enrollment checks overlapping contracts and refuses with the conflict; recovery: the refusal links to the existing contract.
- **Payment estimate read as the contract amount** - prevention: `est.` until the engine settles a payment, with rate and acres visible; recovery: the posted card shows the settled breakdown.
- **Trust risk: `prepared` read as `filed`** - prevention: distinct states and only a filing receipt clears the deadline; recovery: the deadline card reopens the report.
- **A disabled enroll with no reason** - prevention: eligibility and overlap reasons written beside the control; recovery: the link opens the existing contract.
- **A dialog that traps focus** - prevention: Escape closes with a discard guard and focus returns to the parcel; recovery: the form keeps its input.

## Emotional experience and pacing

- **Before:** curiosity - land that pays without a combine.
- **During:** responsible paperwork with real stakes and a clear calendar.
- **After:** quiet pride when the payment posts and the cover is alive.
- **Peak and ending:** the first annual payment is the peak; the year-end NAV and ledger line is the ending.
- **Feeling to remove:** the anxiety of a paperwork trap; keep the first contract small and forgiving.

## Juice and feedback moments

- **Contract signed** (level 2): the contract card appears with the payment calendar; reduced motion: instant card; sound: none.
- **Annual payment posts** (level 3): the inbox card and ledger line appear together with dollars per acre; reduced motion: instant values; sound: none.
- **Deadline approaching** (level 1): the countdown turns urgent in text; reduced motion: same; sound: none.

## Open questions

- Should the first contract be short enough to finish before the strip can be farmed again?
- Is the decision card more useful with a recommended summary line or none at all?
- How much of the FSA-style paperwork is teaching and how much is friction?

## Acceptance criteria

- [ ] A student can lease or buy the strip, enroll, file and receive a payment without reading JSON or a tool name.
- [ ] Eligibility, the filing deadline and the payment estimate are visible before commitment.
- [ ] Early exit shows the clawback before the player confirms.
- [ ] A duplicate enrollment is refused with a plain reason and a link to the existing contract.
- [ ] The annual payment appears in the inbox, journal and ledger and can be inspected.
- [ ] Selling the strip removes it from NAV exactly once.
- [ ] No program code, parcel id or tool name appears on the practice picker or receipt.
- [ ] The practice picker names each practice, its rate and term; acres are bounded to eligibility; the annual amount is labelled `est.` until settled.
- [ ] Enrollment and filing each end in a receipt, and `prepared` is visibly different from `filed`.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; estimates are labelled and missing is not zero.
- [ ] At 360 px the decision card stacks with no overflow and axe is clean for serious/critical; a test names "an overlapping enrollment is refused with a link to the existing contract".

## Core dependencies (out of scope)

- Exact CRP payment rates, practice rules, eligibility flags and the FSA calendar are engine/catalog truth (`src/farmbench` read-only context).
- Soil-quality NAV adjustment, rent-band multipliers and auction bids are engine math.
- Annual payment posting and the NAV bucket live server-side; the UI can only display what the engine settles.
- A binding overlap refusal and a filing-state field require engine support; this report does not invent a settlement path.
