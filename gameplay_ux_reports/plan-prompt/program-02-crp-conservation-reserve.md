# CRP conservation reserve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-02-crp-conservation-reserve.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a real CRP contract (`enroll_crp` with parcel eligibility, a planting prohibition and a once-only payment), the Programs desk lists CRP applications with an action button and the deadline rail pins the rental payment once enrolled (`leases.ts:2127-2260`, `programs.ts:717-753`, `observe-alerts.ts:1000-1002`), but the dashboard never renders the eligible parcels, contract terms or payment rate, the enrolment form asks for a typed parcel id with no picker, and the planting prohibition reaches the player only as a generic alert after a $250 fine.

## What the prompt asks for

- Make CRP a clear conservation choice: annual payment, multi-year land commitment, its own rules.
- Show eligible parcels and why, and conflicts with other uses.
- Make the deadline sequence visible: enrol by day 30, report acreage by day 137, payment day 215.
- Make it obvious CRP does not use the ARC/PLC AGI ceiling or payment limit.
- Explain the planting prohibition and the 5% acreage spot check with consequences.
- Payment appears exactly once and is traceable in the ledger.
- Violations or missed deadlines are recoverable with clear next steps.
- Enrol form: parcel picker grouped Eligible/Ineligible with reasons, bounded whole-acre field with unit chip defaulted to eligible acres, contract term read-only.
- Parcel map with eligible parcels highlighted and a conservation glyph; a commitment card with a locked indicator.
- Compliance checklist: no planting, cover maintained, documents; each pass / at risk / violation.
- Rules comparison note; payment statement with amount, posting day, ledger link, "paid once this year".
- Deal before trigger: parcel, acres, annual payment, contract years, planting prohibition before a deliberate second confirmation, payment labelled "annual estimate".
- In-dialog receipt as a dated contract entry with years remaining, obligations, "View contract" and "Done".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| CRP card: enrolled acres, payment, years left, next deadline, compliance | partial | partial | no | applications list `programs-desk.tsx:561-602`; generic fields `648-662`; `get_programs` CRP payload not rendered `observe.ts:1380-1410` |
| Eligible parcels highlighted on the map, conservation glyph | no | no | no | no CRP match in `land-desk.tsx` |
| Parcel picker grouped Eligible/Ineligible with reasons | no | no | no | `enroll_crp` form has no field metadata; action `action-catalog.ts:1251-1256` |
| Bounded whole-acre field, unit chip, defaulted | no | no | no | `enroll_crp` takes only parcel/lease ids; engine uses the held parcel's acres `leases.ts:2249-2254` |
| Contract term read-only | no | no | no | min/max years exist in `get_programs` `observe.ts:1390-1402`; never shown |
| Commitment card with lock | no | no | no | absent; `unenroll_crp` exists `leases.ts:2269` |
| Deadline timeline day 30/137/215 | partial | partial | no | `crp:rental` pin only after enrolment `observe-alerts.ts:1000-1002` |
| Compliance checklist | partial | partial | no | engine violation `compliance.ts:798`, fine `826`; no checklist UI |
| Planting prohibition explained and enforced | partial | partial | no | `crpEnrollmentEffects` `programs.ts:727-753`; no planting UI block; alert maps `CRP_BREACH` to `enroll_crp` `observe-alerts.ts:4490` |
| Spot-check card with 5% tolerance | partial | partial | no | generic `programs-desk.tsx:217-273` |
| Payment statement: amount, posting day, ledger link, paid once | partial | partial | no | financial rows `programs-desk.tsx:115-161`; once guard `programs.ts:190`, `247-258` |
| Rules comparison (no AGI or limit for CRP) | no | no | no | absent; the desk also never explains the silence |
| Duplicate enrolment explained | partial | partial | no | `ALREADY_ENROLLED` `language.ts:97-100` |
| Guided hooks: Inbox letters, chores, map highlight | no | n/a | n/a | no program branch in `suggestions.ts:100-461` or `tutorial.ts:120-173` |
| AI cockpit: eligibility trace, contract timeline, payment record, violations | no | no | no | `decision-trace.ts` groups calls by domain only |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- Enrolment begins with an id: `enroll_crp` has no field metadata and no parcel options, so the player must type a parcel id (`action-catalog.ts:1251-1256`; no entry in `action-fields.ts`), and the prompt's grouped picker with per-row reasons does not exist.
- The richest CRP data is already computed and thrown away: `get_programs` returns eligible parcels, contract min/max years, payment month and day, annual cap and deadlines (`observe.ts:1380-1410`), and the Programs desk renders none of it.
- No parcel map highlight or conservation glyph; the Land desk has no CRP awareness at all (`land-desk.tsx` has no CRP match).
- No commitment card and no lock explanation before enrolment; the multi-year contract is invisible until an `unenroll_crp` row exists.
- The day-30 deadline is not pinned before enrolment; only the rental payment pin appears after (`observe-alerts.ts:1000-1002`).
- The planting prohibition is a fine, not a guard: `crp_planting` is priced at $250 (`compliance.ts:826`), the planting picker does not exclude CRP parcels, and the player learns about it from a generic alert rather than a named violation card.
- No compliance checklist or document list is rendered, though document closure is engine-checked.
- No payment statement with posting day and ledger link; the once-only guard is invisible, so "paid once" can only be trusted.
- No rules comparison note. The desk correctly shows no AGI or payment-limit meters for CRP, but silence is ambiguous - the player cannot tell whether the limit is zero, missing, or not applicable.
- The spot-check card is generic: no tolerance, variance or consequence sentence.
- Guided Farm never mentions CRP: no suggestion, Inbox letter vocabulary, plan-queue chore or tutorial beat.
- The AI cockpit cannot trace parcel eligibility, the contract, or the payment posting.

## Proposed UX

- **CRP card in Programs**: `CRP · 148 acres enrolled · $3,200/yr (annual estimate) · 7 of 10 years left · Next: report acreage day 137 · Compliant`, with a status word from a fixed vocabulary and a primary verb row **Open file**, **Report acreage**, **View contract**.
- **Parcel map with a list alternative**: eligible parcels outlined with a conservation glyph in the Land map, each parcel row `Parcel P-12 · 148 ac · eligible · no conflict · $21.62/ac`; ineligible rows keep their place with the reason (`not program-eligible`, `committed to a crop lease`).
- **Enrol form**: step 1 parcel picker grouped Eligible/Ineligible; step 2 `Acres [148] of 148 eligible` as a bounded whole-acre field with the `acres` chip, defaulted; step 3 the deal - `Parcel P-12 · 148 ac · annual estimate $3,200 · 10-year commitment · no crops on CRP land` - then a deliberate second confirmation with the contract length restated and a **not undoable** line.
- **Commitment card**: a lock icon plus `Your land is in conservation for 10 years. You can plant nothing here until it ends; exiting early can claw back payments.` with years remaining and the obligations list.
- **Compliance checklist**: `No crop planting - pass`, `Cover maintained - pass`, `Documents on file - 2 of 3`, each row linking to the blocking step and the deadline it serves.
- **Rules comparison note** beside the header: `CRP has its own rules - the ARC/PLC income ceiling and payment limit do not apply here.` The panel never shows those meters.
- **Deadline timeline**: day 30 enrol, day 137 report, day 215 payment, each with icon + text + colour and its consequence.
- **Payment statement**: `CRP payment $3,200 · posted day 215 · paid once this year · View ledger`, with a history list of prior years and compliance events.
- **Violation card**: `You planted on CRP land. This is a program violation: the payment may be withheld and the contract reviewed.` with **Stop use**, **Contact the office** and a link to the contract file - amber, not alarm red, and never a silent fine.
- **In-dialog receipt**: `Enrolled 148 acres, day 12 · 10 years · obligations listed` with **View contract** and **Done**.
- **Guided hooks**: Inbox `CRP enrolment open`, `Acreage report due`, `CRP payment posted`; a plan-queue chore to prepare documents; a tutorial beat identify parcel -> enrol -> report -> read payment.
- **AI cockpit** gets a CRP trace: parcel eligibility inputs, contract timeline, payment posting and violation events.

## Data and server needs

- Project the `get_programs` CRP payload into `TurnContext` (eligible parcels, conflicts, contract years, payment month/day, annual cap, deadlines) so the desk can render it (`observe.ts:1380-1410`).
- Add parcel options with eligibility reasons to the `enroll_crp` action metadata, and an `acres` field if partial-parcel enrolment is meant to be a choice.
- Project the contract record (start year, years remaining, obligations, clawback) and the CRP payment ledger entry with its once-only key (`programs.ts:247-258`).
- Project a named violation card for `crp_planting` with the rule, the payment at risk and the next step, instead of a generic alert.
- Exclude CRP parcels from the planting picker or mark them locked in `crop-desk.tsx` / field forms (`crpEnrollmentEffects` already computes plantable acres `programs.ts:727-753`).
- Add `rate not published` semantics for an unset annual rate instead of showing nothing.
- Add CRP letter vocabulary and a program suggestion source.

## Accessibility

- The parcel map is decorative; the list is the accessible equivalent: Tab walks parcel rows (acres, eligibility, conflict), Enter opens the parcel card, Escape closes it and returns focus to its row.
- Deadlines use icon + text + colour with a table view listing them all; commitments and violations are plain sentences, not jargon.
- Units are always written: $, acres, years, days, percentages; the payment is a labelled estimate until the statement posts.
- At 360 px parcel cards stack in one column with no horizontal overflow; parcel rows and timeline milestones are 44 px; axe is clean on the CRP file and the enrolment form; accessible names match visible parcel labels and status words.
- Reduced motion: the conservation glyph and contract stamp appear without transition; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel can be set aside from crops and that a contract can run for several years.
- **Likely misconception:** CRP is ARC/PLC with the same income limits. The rules comparison says CRP has its own rules, and no AGI or payment-limit meters appear.
- **First success:** enrol one eligible parcel and see the annual payment and contract years remaining on the CRP card.
- **Teaching order:** eligible parcel, payment rate, multi-year commitment, planting prohibition, deadlines, then the payment.
- **Safe practice:** the commitment confirmation is a deliberate second step, and the parcel map shows the land before it locks.

## Usability risks

- **Planting on CRP land** - prevention: the parcel is marked locked and excluded from the planting picker; recovery: the violation card says stop use, contact the office and expect the payment to be withheld - never a silent fine.
- **Not realising the commitment length** - prevention: the commitment card appears before enrolment; recovery: the contract file shows years remaining and obligations; there is no auto-exit.
- **Missing the day-137 acreage report** - prevention: timeline countdown plus an Inbox letter; recovery: file late if allowed, with the penalty risk stated.
- **Looking for an AGI meter that does not exist** - prevention: the rules note sits beside the header; recovery: the panel never shows ARC/PLC limits.
- **A planted CRP parcel silently accepted or silently refused** - prevention: the planting picker omits CRP parcels and a planted CRP parcel shows a named violation card with the rule, payment at risk and next step; recovery: stop use, contact the office, and the contract file keeps the event.
- **A parcel with no payment rate read as $0 annual payment** - prevention: an unset rate shows `rate not published` on the parcel and commitment cards, never $0; recovery: the file explains when the rate gets set.

## Emotional experience and pacing

- **Before:** stewardship pride with a mild worry about the lock.
- **During:** deliberate, contract-like, a little solemn.
- **After:** satisfaction from conservation income; honesty when a violation is flagged.
- **Peak and ending:** the annual payment posting is the peak; the yearly compliance review is the ending. Remove the fear of an invisible violation.

## Juice and feedback moments

- **Parcel enrolled** (level 2): the parcel outline fills with the conservation glyph and the contract card stamps; reduced motion: static glyph; sound: soft pencil scratch, opt-in.
- **Payment posted** (level 2): the statement line appears with the amount and posting day; reduced motion: final values; sound: mail chime, opt-in.
- **Violation flagged** (level 1): an amber banner names the rule and the next step, never alarm red; reduced motion: same text and icon; sound: none.

## Open questions

- How legible is a multi-year commitment in a game that runs season by season - should the timeline show seasons instead of years?
- Does the planting prohibition need an in-world fence visual, or is a locked parcel enough?
- What makes a student choose CRP over cropping marginal ground?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find an eligible parcel, enrol, report and receive a payment without JSON.
- [ ] The long commitment and its lock are clear before enrolling.
- [ ] The planting prohibition is explained and enforced with a recoverable message.
- [ ] CRP does not show ARC/PLC AGI or payment-limit rules, and says why.
- [ ] The three deadlines are visible with consequences.
- [ ] The spot-check tolerance and failure path are understandable.
- [ ] The payment posts exactly once and is traceable.
- [ ] The AI cockpit explains eligibility and payment posting.
- [ ] The parcel map has a text-equivalent list and every parcel is reachable by keyboard.
- [ ] The enrolment form previews acres, annual payment, contract years and the planting prohibition before the second confirmation.
- [ ] The enrol result is an in-dialog receipt with a dated contract entry and next step, in one shell with the file and statement.
- [ ] An ineligible or conflicting parcel states its reason in the picker; an unset rate reads `rate not published`, never $0.
- [ ] At 360 px the CRP file has no horizontal overflow, targets are 44 px, axe is clean, and a test names the planting-on-CRP violation path.

## Core dependencies (out of scope)

- Eligible-parcel flags, conflict rules, payment-rate calibration and the annual payment band.
- Spot-check mechanics, Night posting and once-only guards.
- Contract persistence over the multi-year commitment and NAV/scoring treatment.
