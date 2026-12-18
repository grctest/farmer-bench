# Ecosystem-credit stacking farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Programs desk is a solid record-and-evidence viewer: a Guided application wizard, a financials section that already books clawback as a debit and marks remaining amounts as estimates, a dated timeline with consequences, spot-check and audit sections, and a NAV delta (`src/_astro/src/components/game/programs-desk.tsx:110-423,448-786`). `programPlan` even warns when two programs cover the same field — "avoid stacking two programs" (`src/_astro/src/game/program-plan.ts:168-184`). What is absent is the *stacking* UX itself: no three program cards with completeness rings, no practice-by-program claim map that makes double-claiming visually impossible, no dated evidence timeline with stale chips, no verification wizard returning a receipt, no permanence reserve ledger with reversals, and no re-enroll action. The programs desk is reached from Office → Programs (`office-dialog.tsx:223-228`), not from a farmstead map card.

## What the prompt asks for

- Enroll in carbon, water-quality and biodiversity programs, seeing what each pays and demands.
- Map every practice to exactly one program; a claim map makes stacking visible and double-claiming impossible.
- Keep dated evidence tied to real field actions, with a completeness ring and an expiry warning per program.
- Verify once per program-year, returning a receipt rather than a vague "submitted".
- Receive one credit payment per verified program-year, with no duplicate across programs.
- Respect permanence: hold a reserve against reversal and see a clawback as a visible debit.
- Re-enroll cleanly: a second season starts fresh without carrying last year's payment forward.
- A Credits desk with three program cards, claim map, evidence timeline, verification wizard, permanence ledger and payment receipt; suggestion cards and journal/inbox lines for verification and clawback.
- The verification wizard's Review step restates program-year, exact cited records, estimated credit range, deadline and permanence window; a receipt ends in-dialog.
- Claim map as a real keyboard-navigable table with frozen practice column at 360 px; no colour-only status; full dates and ages; glossary for permanence, clawback and program-year.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programs desk reached from Office | yes | n/a | no | `office-dialog.tsx:223-228` Programs tab; `programs-desk.tsx:448-786`; no farmstead tile in `farm-board.tsx:480-585` |
| Guided application wizard with program picker and evidence checklist | yes | partial | n/a | `program-application-wizard.tsx:53-140`; `program-plan.ts:115-212` checklist `:187-192` |
| Three program cards with payment range, completeness and deadline | partial | partial | no | `programs-desk.tsx:549-554` only counts applications/certs/leases/deadlines; `TimelineSection` `:158-210` carries day tone; no ring/payment-range card |
| Claim map (practice × program, single owner) | no | partial | no | `program-plan.ts:168-184` warns about stacking on the same field but no grid; no claim-map component anywhere in `src/_astro/src/components/game` |
| Evidence timeline with stale/missing status and age chip | partial | partial | no | `program-plan.ts:187-192` evidence checklist from record keys; `programs-desk.tsx:556-597` hints with enabling tool; no dated row timeline |
| Verification wizard with receipt | no | partial | no | `program-application-wizard.tsx:90-140` verifies via a generic action form; `action-dialog.tsx:115,492` receipt is generic, not credit-specific |
| Payment receipt with gross/fees/net and settled lines | partial | partial | n/a | `programs-desk.tsx:110-156` (`FinancialsSection`) with payment/premium credit and clawback debit `:128-132`; no price basis or credit quantity |
| Clawback shown as a debit with reason | yes | partial | no | `programs-desk.tsx:128-132` maps `/^clawback|repay/` to `debitCents`; `program-plan.ts:230` clawback group; `glossary.ts:722-728` |
| Permanence reserve ledger / reversals | no | no | no | No reserve component; `glossary.ts:832-838` "reserve" is a financial reserve, not a permanence hold |
| Re-enroll action | no | no | no | No re-enroll verb surfaced in `programs-desk.tsx:656-681` quick actions beyond catalog filtering |
| Avoid double-claim across programs | partial | partial | no | `program-plan.ts:168-184` warning "avoid stacking two programs"; no structured refusal surfaced in the desk UI |
| Unverified program shows "not estimated yet", never $0 | partial | partial | n/a | `programs-desk.tsx:145-150` "No payment… reported"; `FinancialsSection` marks estimates `:116-123` |
| Suggestion cards for missing/stale evidence | partial | n/a | no | `programs-desk.tsx:556-597` program hints with enabling tools; `suggestions.ts:436-446` generic deadline card only |
| Glossary for permanence, program-year, stack | no | no | no | `glossary.ts` has `clawback` `:722` and `reserve` `:832` but no `permanence` or `program-year` entry |
| AI credits view of verify calls and cited evidence | no | no | partial | AI cockpit is a job/log stream (`job-list.tsx:26-71`); no credit-specific grouping |

## Gaps

- `src/_astro/src/components/game/programs-desk.tsx:549-554` — only four count chips are shown; there are no per-program cards with an enrolled-acres figure, completeness ring, expected payment range or permanence window.
- `src/_astro/src/game/program-plan.ts:168-184` — the "avoid stacking" warning is computed from overlapping field ids in `programPlan`, but the desk never renders it as a claim map or refusal; the player cannot see which program owns an action.
- `src/_astro/src/components/game/programs-desk.tsx:110-156` — `FinancialsSection` shows payment, AGI, limit, premium and clawback from a record's own fields; it has no credit quantity, price basis or per-program-year settlement receipt.
- `src/_elysia/app/src/protocol.ts` — `DeskViews` has no typed `credits`/`programs` slice; program records arrive as generic `EntityRecordView`s with `unknown`-shaped fields, so a structured claim map cannot be rendered without a projection.
- `src/_astro/src/components/game/program-application-wizard.tsx:53-140` — the wizard is Program → evidence checklist → review and opens a generic form (`confirmLabel="Open application form"` at `:105`); it is not a three-step verify wizard and returns no credit receipt.
- `src/_astro/src/components/game/programs-desk.tsx:604-613` — the record search matches id/kind/label only; there is no dated evidence timeline filterable by program.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — the receipt stage is generic; a verification receipt with seal, credit quantity, price basis, gross/fees/net and settled markers is not implemented.
- `src/_astro/src/game/suggestions.ts:103-459` — no "evidence stale" or "verification window closes in N days" card; the program hints at `programs-desk.tsx:556-597` are the closest but are not in the global suggestion tray.
- `src/_astro/src/game/glossary.ts` — no `permanence`, `program-year` or `stacking` entry; the prompt's first-use teaching is unavailable.
- No re-enroll or reserve verb is surfaced at `programs-desk.tsx:656-681`; whether one exists in the catalog would need a data projection before the UI could offer it.

## Proposed UX

- **Credits desk header:** three program cards — Carbon, Water quality, Biodiversity — each with enrolled acres, a completeness ring (number plus label, not colour alone), verification status, next deadline, expected payment range labelled "estimate", and a permanence window. Reuse the `MetricGauge` and `DateWindow` patterns from `programs-desk.tsx:197-205`.
- **Claim map:** a real `<table>` with practices as rows and the three programs as columns. A claimed cell shows field + date + "owned by Carbon"; an unclaimed cell shows "available"; two owners in one row is structurally impossible because the log form preselects the single owner. Arrow keys move cells; the frozen practice column keeps the table readable at 360 px. This is a new card in the Credits desk, not a new desk.
- **Evidence timeline:** newest first, each row with full date, field, practice, owning program, status (complete / missing / stale) and an age chip ("41 days old"). The "attach evidence" verb opens the existing action dialog with a picker; a stale or hand-built record is refused with a reason and a re-log link.
- **Verification wizard:** three steps — Confirm program-year → Review cited records → Submit. Review restates program, year, exact records, credit range (estimate), deadline and permanence window. Submit ends in the in-dialog receipt with seal, credit quantity, price basis, gross, fees, net and cash/NAV deltas, each marked settled, plus "Verify another". Reuse `ChoreWizard` (`program-application-wizard.tsx:90-140`) and the `action-dialog.tsx` receipt stage (`:115,492`).
- **Permanence ledger:** verified credits still at risk, reserve held, reversals detected, clawback posted as a debit with reason and program-year. A reversal is a persistent card, never a toast.
- **Re-enroll:** one button per program card that starts a fresh year and archives the old receipt; no payment carries forward.
- **Primary flow:** Credits desk → program card → log practice (single owner) → attach dated evidence → verify → receipt → reserve → next program → claim map lesson.
- **Empty state:** "No programs yet. Enrolling in one program is enough to start; the claim map will keep each action to a single claim."
- **Suggestions + glossary:** add stale-evidence and verification-window cards in `suggestions.ts`; add glossary entries for permanence, program-year and stacking.

## Data and server needs

- Add a typed `credits` (or typed `programs`) slice to `DeskViews` (`protocol.ts:2735-2839`) with three program cards, claim-map rows (practice, field, date, owning program), evidence rows with status/age, verification state and permanence ledger rows.
- Project per-program-year: credit quantity, price basis, gross, fees, net, cash and NAV delta; mark each line settled or estimate.
- Publish the reserve amount, verified-credit value at risk, reversals and clawback debits as structured rows; `programs-desk.tsx:128-132` already knows how to render a clawback as a debit once the data is typed.
- Surface the overlap warning from `program-plan.ts:168-184` as a structured refusal code with the owning program named, so the journal can explain a duplicate claim.
- Add re-enroll and reserve verbs (or confirm they exist in the catalog) with program-year pickers labelled by program and receipt date; player-facing labels through `toolLabel` (`tool-labels.ts:51-67`).
- Keep `redactSeeds` applied (`observation.ts:269-278,5474`); dates, acres, credits and cents must survive, RNG seeds must not.
- No new desk is required — the Programs desk and the shared action dialog are sufficient once the data is projected.

## Accessibility

- Keyboard path: Office → Programs → program card → evidence row → Attach → dialog → Confirm; focus trapped and restored by `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- Claim map is a real table: arrow keys move cells, a cell announces "practice, program, claimed or available"; this exceeds the current desk's record-button list (`programs-desk.tsx:604-613`).
- No colour-only status: complete, stale and missing each carry icon and word; the `dayTone`/`timelineTone` helpers (`programs-desk.tsx:95-108`) currently return tone only.
- Units everywhere: credits, acres, dates and dollars with tabular figures (`LedgerTable` already tabular at `programs-desk.tsx:152`).
- Dates written in full ("12 Mar 2026") with relative age text ("41 days old"), matching the `TimelineSection` at-text pattern (`programs-desk.tsx:165-172`).
- Reduced motion removes the ring animation; the completeness number appears final (`juice.ts:4-16`).
- 360 px: claim map stays in a scroll container with a frozen practice column; program cards stack without page overflow; targets ≥44 px.
- 8th-grade copy; glossary entries for permanence, clawback and program-year before first use.
- Names match visible content: "Verify program-year", not `verify_program_year`; raw ids in font-mono (`programs-desk.tsx:577,645`) are acceptable in the record inspector but not on program cards.

## Player mental model and learnability

- **Prerequisites:** a credit is paid for a verified practice; records have dates; the same action cannot be sold twice.
- **Likely misconception:** doing a good practice earns money automatically, and one action can fund three programs. The claim map and evidence timeline correct both: money needs a record, a verification and a single owner.
- **First success:** log one action and watch it claim exactly one program — make the claim stamp visible immediately (juice 1, `juice.ts:11-15`).
- **Teaching order:** enroll → log one practice → attach evidence → verify → read receipt → add second program and meet the claim map → permanence.
- **Safe practice:** practice mode with one program; evidence rows editable until verification; verification previewable without submitting (`action-dialog.tsx:194-198`).

## Usability risks

- **One action believed to fund three credits** - prevention: claim map assigns a single owner and the log form shows it before commit; recovery: duplicate refusal names the owning program (data already computed at `program-plan.ts:168-184`).
- **Stale record accepted as current** - prevention: age chip on every row and a stale refusal; recovery: re-log with a fresh dated record.
- **Expected payment treated as cash** - prevention: program cards say "estimated range"; only receipts say "settled" (pattern at `programs-desk.tsx:140-145`); recovery: receipt and NAV delta show the truth.
- **Trust risk — NAV includes credits that may be clawed back** - prevention: permanence ledger lists at-risk value beside NAV; recovery: reversal card shows exactly what was debited (`programs-desk.tsx:128-132`).
- **Unverified program shows a $0 payment range** - prevention: "not estimated yet" with reason; recovery: verify step shows what will be measured.
- **Reserve field accepts more than verified credit value** - prevention: bound with verified value and program minimum as helper text; recovery: inline message names the bound.
- **Disabled Verify with no visible reason** - prevention: "missing two dated records — open the evidence timeline"; recovery: the evidence row keeps the reason after the dialog closes.

## Emotional experience and pacing

- **Before:** idealism and a little suspicion of paperwork.
- **During:** meticulous attention — each row is small, each deadline is real.
- **After:** vindication when verification returns a receipt; sober resolve when a reversal lands.
- **Peak and ending:** first verified payment across all three programs (juice 3, rare and player-caused); permanence review is the ending (juice 0).
- **Feeling to remove:** busywork. Every evidence row must visibly move a completeness ring toward a payment.

## Juice and feedback moments

- **Evidence row stamps to a program** (level 1): row takes its program tag and the ring count increments; reduced motion: tag and number appear at once; sound: none.
- **Verification receipt** (level 3): three program lines settle one at a time and net counts to final; reduced motion: final receipt; sound: warm paper stamp, opt-in.
- **Clawback** (level 2): permanence ledger shows the debit in amber with reason and program-year; reduced motion: static debit; sound: one low note, opt-in.
- **Re-enrollment** (level 1): program card resets to a fresh year, old receipt archived; reduced motion: static; sound: none.
- Decision surfaces (claim log, verification Review) stay at level 1 per `juice.ts:11-15`.

## Open questions

- How much evidence burden is teachable before the credits desk becomes a filing simulator?
- Should the permanence reserve be player-chosen or an automatic percentage — does choosing teach the risk better?
- Can a clawback be insured or appealed, and would that make the lesson richer or softer?
- Does the existing "avoid stacking" warning (`program-plan.ts:182`) teach the single-owner rule well enough without a full claim map, or must the map be visual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The claim map shows a single owning program for every logged action.
- [ ] A stale or hand-built evidence record is refused with reason and next action.
- [ ] A program-year pays at most once; the receipt shows the settled number.
- [ ] A reversal posts a visible clawback against the permanence reserve.
- [ ] Re-enrollment starts a fresh year without carrying the previous payment.
- [ ] Estimates and settled credits are visually distinct everywhere.
- [ ] Any credit value the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or id on the Credits desk; pickers labelled by program, field and year (`tool-labels.ts:66-67`).
- [ ] Every number (credits, acres, reserve, price basis, payment) is bounded, unit-labelled and marked estimate/settled; missing estimate says "not estimated yet".
- [ ] Verification wizard shows the deal before submit and ends in an in-dialog receipt (`action-dialog.tsx:115,492`).
- [ ] Claim map is keyboard-navigable; axe serious/critical clean with wizard open; 360 px has no horizontal overflow.
- [ ] A test names the stacking rule: one logged action has exactly one owning program and a program-year cannot pay twice.

## Core dependencies (out of scope)

- Practice eligibility, evidence validation, per-year verification, payment and permanence clawback are engine authority; the UI displays results (`program-plan.ts:115-212`).
- Credit price and NAV booking are engine/catalog truth; the UI shows the settled receipt (`programs-desk.tsx:371-423`).
- Program definitions and practice lists come from the catalog; the UI renders them without inventing programs.
- Permanence window and reversal rules are engine rules; the UI explains them in plain language.
- The overlap warning is currently derived client-side from record fields (`program-plan.ts:168-184`); making a duplicate claim structurally impossible on the wire is an engine/data change and is not designed here.
