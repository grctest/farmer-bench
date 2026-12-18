# Conservation easement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-10-conservation-easement.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The server already projects conservation-restriction terms on lease/easement records - code, notice day and clawback cents (`src/_elysia/app/src/sessions/observation.ts:1919-1925`) - and the Programs desk renders clawback, payment-limit and NAV-delta rows with an explicit estimate basis (`src/_astro/src/components/game/programs-desk.tsx:113-145`, `:379-390`; `src/_astro/src/game/program-plan.ts:258-306`). A `enroll_land_enterprise` catalog action and a program application wizard provide a path to enrollment (`src/_astro/src/game/action-catalog.ts:1342-1344`; `src/_astro/src/components/game/program-application-wizard.tsx:82-137`). Missing are the player-visible contract object itself: no contract card with term, duties and a clawback meter, no "acres in easement, acres croppable" indicator on field cards or pickers, no early-exit dialog with `Cancel` as default and the exact clawback, and no completion receipt that restates the restored acres.

## What the prompt asks for

- Make enrollment a clear contract: which acres, how many, what rate, what term, what duties, what clawback.
- Show acreage leaving production everywhere - field cards, planting pickers and work orders - not just in one report.
- Pay the annual amount once, on the documented day, from acres and rate.
- Make duties a checklist the player can complete, not a surprise notice.
- Preview early exit and clawback before signing and again before exiting.
- Keep NAV honest: easement income and removed crop value both visible.
- Guided Farm: a Conservation card in Holdings, an easement tab on eligible parcels, an inbox payment card, a plan-queue duty reminder.
- Manual: More Tools > Programs (enroll, terminate, file), Records > Land enterprises, a parcel picker in the action dialog.
- AI cockpit: enroll/exit decision, annual payment and duty notices in the trace.
- Enrolled acres bounded 1..eligible and defaulted to all; parcel picked by name/acres, not id; exit reason select with clawback shown per reason.
- Enrollment, payment and exit each end in a receipt; the exit dialog defaults to `Cancel`.

## Current UX support

Legend: yes = the surface exists and shows the value end to end; partial = something exists but is generic or incomplete; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Conservation card in Holdings | partial | partial | no | Land desk lists leases/easements with tenure and rent (`land-desk.tsx:368-450`, `:454-497`); no dedicated Conservation card |
| Eligible acres and rate on a parcel tab | partial | partial | no | Soil class and tenure are raw values (`land-desk.tsx:428-435`); no easement tab or rate readout |
| Contract card: term, duties, payment day, clawback | partial | partial | no | Programs desk financials/timeline (`:113-193`) and server clawback/notice (`observation.ts:1919-1925`); not assembled into one contract card |
| Enroll action + parcel picker | partial | partial | no | `enroll_land_enterprise` catalog action (`action-catalog.ts:1342-1344`); wizard picks program by id then field by id (`program-application-wizard.tsx:140-205`) |
| Enrolled acres bounded + defaulted | no | no | no | Acres input is `min={0}` with no eligible cap and no default (`program-application-wizard.tsx:208-220`) |
| Acres-removed indicator on field card / picker | no | no | no | Field stand card shows crop, moisture, pressure but no easement acres (`field-stand-card.tsx:318-391`) |
| Annual amount labelled `est.` until settlement | partial | partial | no | Desk basis helper adds `(est.)` when a record reports an estimate (`programs-desk.tsx:37-44`) |
| Duty checklist with deadlines | partial | partial | no | Plan-queue deadlines and checklist exist (`program-plan.ts:146-166`, `:187-194`); no mow/plant duty control |
| Clawback preview before signing | partial | partial | no | Clawback is a financial row (`program-plan.ts:230`, `:277-285`), not in the application preview |
| Exit dialog with `Cancel` default + exact clawback | no | no | no | No exit/terminate flow is projected; no `Cancel`-default dialog |
| Payment in inbox and ledger | partial | partial | no | Payment rows on Programs desk (`programs-desk.tsx:113-149`); no dedicated payment card with ledger link |
| NAV bucket moved by easement | partial | partial | no | NAV delta row with estimate status (`programs-desk.tsx:379-390`, `program-plan.ts:566`) |
| Enrollment / payment / exit receipts | partial | partial | no | Generic `ToolReceipt` with settlement lines (`action-dialog.tsx:1043-1094`) |
| AI decision trace for enroll/payment/duty | no | no | partial | `enroll_land_enterprise` maps to market (`decision-trace.ts:89`); trace lists tool names/domains only |

## Gaps

- **No contract card.** The restriction terms exist in the server view (`observation.ts:1919-1925`) and the desk can render financials and deadlines (`programs-desk.tsx:424-446`), but nothing assembles acres, rate, annual amount, term, duties, payment day and clawback into one object.
- **Acres leaving production is invisible.** The field stand card has no easement indicator (`field-stand-card.tsx:318-391`); the soil/water desks show field acres but never "35 ac in easement, 205 ac croppable".
- **Acres input is unfit for a contract.** `type="number" min={0}` with no eligible cap and no default-all (`program-application-wizard.tsx:208-220`) can enroll more than the parcel allows.
- **No exit path.** There is no terminate/exit dialog, no reason select and no `Cancel` default; the contract clawback meter has no pre-exit counterpart.
- **Duties are read-only notices.** Deadlines and a generic checklist are shown (`program-plan.ts:146-166`, `:187-194`), but no mow/plant action completes a duty.
- **Clawback is not in the commit preview.** It appears only on an existing record's financials (`programs-desk.tsx:113-145`).
- **Receipt does not restate the contract.** `ReceiptStage` renders a generic receipt whose lines are filtered to settlement keys (`action-dialog.tsx:1082-1094`, `settlement-preview.ts:63-65`); restored acres and the debited share are not on it.
- **AI trace is tool-shaped.** `buildDecisionTrace` groups by tool/domain (`decision-trace.ts:175-246`), with no enroll/payment/duty event separation.

## Proposed UX

- **Conservation card** (Holdings + Land desk): `Conservation · N easements`, each with parcel name, enrolled acres, annual amount, term end and clawback meter; an easement tab on each eligible parcel opens the contract.
- **Contract card:** acres, rate, annual amount, start and end dates, a duties checklist with status chips and a clawback meter reading `$4,800 would be repaid today`. The term end date sits beside the amount so it never reads as forever.
- **Acres-removed indicator:** on the field card and in the planting picker - `35 ac in easement, 205 ac croppable` - with enrolled acres greyed on the map and a link to the contract when the picker excludes them.
- **Enrollment confirm:** annual income over the term, total value, opportunity cost of cropping those acres and year-one clawback; acres bounded 1..eligible and defaulted to all; parcel named, not id'd.
- **Payment inbox card:** amount, acres×rate breakdown and a ledger link; labelled `est.` until the Night settlement posts it.
- **Exit dialog:** reason select plus optional note, exact clawback shown per reason, restored acres and the crops that could be planted next, with `Cancel` as the default button.
- **Empty state:** `No conservation easements. Owned parcels with eligible acres are listed here.`
- Reuse the **Office desk shell**, **action dialog** (preview -> receipt), **plan queue**, **inbox**, **farm map**, **holdings**, **field stand card**, **Records**, **entity pickers** and **AI cockpit**; no new desk.

## Data and server needs

- Assemble an easement contract view from the projected restriction fields already present (`observation.ts:1919-1925`) plus rate, term and payment day; today these are scattered across record financials.
- Bound acres to eligible acres with a default of all; the current input has no upper bound (`program-application-wizard.tsx:208-220`).
- Project "acres removed from cropping" onto field observations and planting pickers so the exclusion has a visible reason.
- Publish a terminate/exit action with a per-reason clawback preview, or state that the verb is unavailable.
- Carry the annual amount's settled/estimate basis into the preview and receipt; the desk's `honest basis` helper (`programs-desk.tsx:37-44`) is the existing pattern.
- Redaction: show parcel names and dollar values, never `contractId`, program code or tool ids; the wizard currently prints `entry.id` (`program-application-wizard.tsx:159`).

## Accessibility

- Dates written out (`March 1, 2027`) and also as days remaining; money uses tabular figures with a currency unit.
- The clawback meter has a text value as its accessible name (`$4,800 would be repaid today`); the duty checklist is keyboard-operable and announced with status; colour is never the only signal.
- Keyboard path: Holdings -> Conservation card -> parcel tab -> contract card -> enroll/exit dialog -> receipt, with focus returned to the tab; the exit dialog opens on `Cancel`.
- Reduced motion (`global.css:216-233`, `:263-279`) stops any payment confetti; value changes become instant.
- At 360 px the contract card, duty checklist and payment calendar stack without horizontal overflow; enroll/exit buttons keep 44 px targets; axe is clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel has acres, that cropped acres earn money and that land can be owned.
- **Likely misconception:** an easement is free money. The contract card shows duties, the payment day and the clawback meter next to the annual amount.
- **First success:** read the rate on one parcel, enroll it, complete one duty and receive one payment in the inbox.
- **Teaching order:** eligible acres and rate -> contract terms -> enrollment -> annual duties -> payment -> early exit and clawback.
- **Safe practice:** the exit dialog opens with `Cancel` as default and a refused enrollment leaves the parcel untouched.

## Usability risks

- **Forgetting enrolled acres are owned but not croppable** - prevention: field card reads `35 ac in easement, 205 ac croppable`; recovery: the planting picker explains the exclusion and links to the contract.
- **Signing without seeing the clawback** - prevention: the preview shows year-one exit cost beside term income; recovery: the contract card keeps the clawback meter visible all year.
- **Reading the annual amount as guaranteed forever** - prevention: the term end date sits beside the amount; recovery: renew-or-release is explained at term.
- **Trust risk: annual amount read as settled before Night settlement** - prevention: label `est.` until the payment posts, then show acres×rate; recovery: the payment card and ledger line reconcile it.
- **An exit dialog that hides the clawback** - prevention: exact clawback shown with `Cancel` as default; recovery: the meter stays visible after cancel.
- **Enrolled acres silently missing from the planter** - prevention: picker explains exclusion and links to the contract; recovery: the exit path restores acres.

## Emotional experience and pacing

- **Before:** quiet interest in a payment that asks something of you.
- **During:** mild responsibility - the duty checklist and nesting window keep you honest.
- **After:** satisfaction at a posted payment and a NAV bucket that moved for the right reason.
- **Peak and ending:** the first payment is the peak; the yearly review - renew or exit - is the ending.
- **Feeling to remove:** the fear that signing is a trap.

## Juice and feedback moments

- **Enrollment confirm** (level 1): the contract card flips from available to active and the croppable-acres number drops; reduced motion: instant state change; sound: none.
- **Payment posted** (level 2): the inbox card shows the amount and the ledger line settles; reduced motion: static amount; sound: soft chime, opt-in.
- **Duty at risk** (level 1): the checklist chip turns amber with days left, never red panic; reduced motion: same; sound: none.

## Open questions

- Is one enrolled parcel enough to teach the trade-off, or does stacking with CRP need to appear in the tutorial?
- Do students understand NAV well enough for the easement bucket to mean anything, or does it need its own explainer?
- Should the payment day be fixed by the program or chosen by the player at enrollment?

## Acceptance criteria

- [ ] A student can enroll acreage and receive a payment without reading JSON or a tool name.
- [ ] Enrolled acres disappear from planting and harvest choices, with a visible reason.
- [ ] The annual payment preview and the clawback are shown before signing and before exiting.
- [ ] A duplicate enrollment is refused with a reason.
- [ ] Duties are listed with deadlines and a way to complete them.
- [ ] The payment posts once and appears in the inbox and ledger.
- [ ] Exiting early restores the acres and debits the published share once.
- [ ] No program code, contract id or tool name appears on a player surface.
- [ ] Enrolled acres are bounded and defaulted; the annual amount shows rate and term and is `est.` until posted.
- [ ] Enrollment, payment and exit each end in a receipt; the exit dialog defaults to `Cancel` with the exact clawback.
- [ ] Every number is bounded and unit-labelled; estimates are labelled and missing is not zero.
- [ ] At 360 px there is no horizontal overflow and axe is clean for serious/critical; a test names "an early exit debits exactly the published clawback share once".

## Core dependencies (out of scope)

- The exact annual rate, duty day, term, early-exit clawback share and NAV bucket are engine/catalog rules (`src/farmbench` read-only context).
- Payment posting happens in the Night settlement; the UI only displays it.
- Whether stacked conservation programs are allowed on separate acres is engine policy.
- A terminate/exit action with per-reason clawback and a planting-picker exclusion require engine/tool registration; this report does not design around their absence.
