# Conservation-lease - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/78-conservation-lease-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, mostly as a records view. The Land desk reads parcels, leases and easements from entity records and shows obligations, acres, tenure, rent, owner and expiry (`src/_astro/src/components/game/land-desk.tsx:144-182`, `:244-249`, `:503-562`; `src/_astro/src/game/land-plan.ts:143-234`), and two enrollment verbs exist: "Enroll a parcel in CRP" (`enroll_crp`, `action-catalog.ts:1254-1261`) and "Enroll an easement" (`enroll_land_enterprise`, `:1340-1345`). `leasePlan` produces status/acres/rent/term-end/deadline warnings (`src/_astro/src/game/lease-plan.ts:219-287`). Missing: no duty calendar with acknowledgement state and consequence, no clawback preview on termination, no payment history stating "counted once", no opportunity-cost comparison, no restriction summary distinguishing easement from hunting lease, and no bounded acres slider. The obligations shown are raw `key: value` strings (`land-plan.ts:128-141`), not plain-language duties.

## What the prompt asks for

- **Read the offer:** enterprise kinds, payment bands, restrictions, duty dates and clawback terms before enrolling.
- **Enroll deliberately:** pick field and acres, see exactly which acres leave production.
- **Honour terms:** acknowledge every duty on time and understand the cost of a miss.
- **Exit cleanly:** terminate or expire with a clawback preview.
- **Weigh opportunity cost:** annual payment vs crop contribution on the same acres.
- **Count once:** payment appears in cash and NAV exactly once, with a season recap.
- **Deal on one screen:** payment, restricted acres, duties, clawback and foregone crop; Back keeps field and acres.
- **Receipt:** seal, field, acres, annual payment, restriction and duty dates.
- **No invented money:** missing payment band reads "band not published", never $0; NAV attribution unknown stays unavailable.
- **Bounded acres:** whole-acre slider 1 to eligible acres, default all, payment updating live.
- **Accessibility:** keyboard, no colour-only status, acres/$/acre/$/days in tabular figures, 360 px dialogs, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enrollment verbs (CRP, easement) | yes | yes | partial | `action-catalog.ts:1254-1261`, `:1340-1345` |
| Parcel/easement records with acres, rent, expiry, obligations | yes | partial | partial | `land-desk.tsx:144-182`, `:503-562`; `land-plan.ts:143-234` |
| Lease status, rent, term-end and deadline warnings | yes | partial | no | `leasePlan` (`lease-plan.ts:219-287`) |
| Payment band and annual payment preview | no | partial | no | No band field in `land-plan.ts:30-38`; no preview detail |
| Restriction summary per kind (easement vs hunting lease) | no | partial | no | `land-plan.ts:100` groups both under "Easement"; no restriction text |
| Duty calendar with acknowledgement + consequence | no | partial | no | Obligations are raw strings (`land-plan.ts:128-141`); `leasePlan` warns on deadlines (`:259-285`) |
| Clawback preview on termination | no | partial | no | `OBLIGATION_KEY` matches clawback (`land-plan.ts:72-73`) but no termination flow |
| Payment history counted once / NAV basis | no | no | no | `season-recap.ts:210-213` has NAV/herd value only |
| Opportunity-cost comparison | no | no | no | No crop-contribution view on the same acres |
| Bounded acres slider with live payment | no | partial | no | No acres field hint in `action-fields.ts`; `parcelId` alias exists (`action-catalog.ts:1252`) |
| "Band not published" for missing payment | partial | partial | no | Pattern in `dairy-plan.ts:434-441`, not applied to land |
| In-dialog enrollment receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316` |

## Gaps

- **Obligations are raw strings.** `obligationsOf` (`land-plan.ts:128-141`) emits `key: value` lines; there is no plain-language duty, due date, acknowledgement state or consequence.
- **No restriction summary.** `EASEMENT_KIND` groups "conserv|enterprise|hunting" together (`land-plan.ts:100`); the parity the prompt wants (easement stops cropping, hunting lease does not) is not represented.
- **No payment band or annual payment.** `EasementRow` (`land-plan.ts:30-38`) has acres, width, expiry and obligations but no payment field; a missing band cannot be shown as "not published".
- **No duty calendar or clawback preview.** `leasePlan` only warns when a deadline is near (`lease-plan.ts:263-274`); termination has no flow, and clawback matches only as a raw obligation key.
- **No payment history or NAV attribution.** `season-recap.ts:210-213` has NAV and herd value, not land income counted once.
- **No opportunity-cost comparison.** The desk does not compare a payment to crop contribution on the same acres.
- **No bounded acres slider.** `enroll_crp` has `parcelId`/`leaseId` extra inputs (`action-catalog.ts:1260`) but no acres field hint or live payment.
- **Trust risk: future payment or NAV bucket unknown.** The prompt notes a future band/NAV attribution may not be published; the UI has no honest unavailable state for it.

## Proposed UX

Reuse the Land desk (`office-dialog.tsx:268`), the `land-plan.ts`/`lease-plan.ts` parsers, the action dialog/receipt (`action-dialog.tsx:1043-1112`) and the field-hint layer (`action-fields.ts`); add no new desk.

- **Parcel card** (evolve the existing list): field, acres, use (crop / easement / hunting lease), annual payment, duties due and one enabling verb; sort by due date.
- **Enrollment dialog:** kind picker showing each kind's payment band and a plain restriction summary ("no cropping on enrolled acres" for an easement, "cropping continues" for a hunting lease); ineligible kinds disabled with the reason. Bounded whole-acre slider (1 to eligible acres, default all) with the annual payment updating live and exactly which acres leave production named.
- **Duty calendar:** one row per duty with due date, acknowledgement state and consequence of a miss; an inbox reminder and countdown precede it.
- **Clawback preview:** amount, reason and cash available shown before termination or a missed duty; termination dialog names the blocking duty.
- **Payment history:** each annual payment with date and a note that it is counted once in cash and NAV; if the engine does not publish a NAV bucket, show "attribution not published" rather than guessing.
- **Opportunity-cost compare:** payment column vs a crop-contribution estimate for the same acres, the estimate labelled as such.
- **Review stage:** payment, restricted acres, duties, clawback and foregone crop on one screen; Back keeps field and acres.
- **Receipt:** seal, field, acres, annual payment, restriction and duty dates; dismissed by the player.
- **Season summary:** land income and acres that stayed wild; extend `season-recap.ts:210-213`.
- **Empty state:** "No land enterprises yet. The Land desk shows which fields are eligible and what each kind pays."

## Data and server needs

- Publish enterprise kinds with payment band, restriction flag and duty template on each parcel/easement record; a missing band stays absent so the dialog can say "band not published" (pattern in `dairy-plan.ts:434-441`).
- Publish duty rows with due day, acknowledgement state and miss consequence; distinguish easement (cropping stopped) from hunting lease (cropping continues).
- Publish annual payment with date, cash line and NAV treatment; if no NAV bucket is published, expose an honest unavailable state (prompt's engine note).
- Publish a clawback preview with amount, reason and cash available before termination.
- Publish a crop-contribution estimate for the opportunity-cost column, labelled as an estimate and not mixed with settled cash.
- Add an acres field hint with min 1/max eligible/default all in `action-fields.ts`, and extend `PreviewResult.details` with payment, acres, duties, clawback and foregone crop; `preview-details.ts:4-8` caps keys/depth and strips `seed`.
- Keep enterprise kinds, payment bands, restriction flags, duty breach detection, clawback, payment schedule, expiry sweep, field-use gating and NAV treatment engine-owned (`src/farmbench/engine/land-enterprises.ts`, `src/farmbench/engine/lease-engine.ts`).
- Redaction: no seed/model/operator token in previews (`preview-details.ts:8`, `:30`); owner/lessor names are farm data and name-first.

## Accessibility

- Keyboard: map -> Office dialog -> Land desk -> parcel card -> enrollment dialog -> confirm; focus trapped (`action-dialog.tsx:166`) and restored, dirty Escape (`:262-271`).
- Enrollment, duty and clawback states carry an icon and a word, never colour alone.
- Units always: acres, $/acre, $ and days in tabular figures.
- Duty calendar has a text list view; comparison has a table toggle.
- Reduced motion removes payment count-up; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; easement, clawback and hunting lease explained on first use.
- At 360 px both dialogs fit one column with 44 px acres slider/kind rows/duty buttons, no horizontal overflow.
- Axe serious/critical clean; the acre slider's accessible name includes its value and unit.

## Player mental model and learnability

- **Prerequisites:** land can be owned or rented; a contract has terms.
- **Likely misconception:** an enrollment is free money and enrolled acres can still be cropped. The dialog states the restriction before confirm and the duty calendar shows obligations.
- **First success:** the first annual payment posted with a clean duty record.
- **Teaching order:** read offer -> enroll -> honour a duty -> see payment -> compare with cropping -> terminate/expire.
- **Safe practice:** practice mode with one field; enrollment is previewed; termination shows clawback before confirm.

## Usability risks

- **Partial-acre restriction surprises** - prevention: dialog names exactly which acres leave production and parcel card marks them; recovery: compare view shows the alternative.
- **Duty missed silently** - prevention: calendar, inbox reminder and countdown; recovery: clawback preview and next valid action.
- **Payment double-counted in NAV** - prevention: history says "counted once" and NAV line shows its basis; recovery: honest unavailable state if the engine cannot attribute it.
- **Hunting lease assumed to stop cropping** - prevention: each kind carries its own restriction summary; recovery: parcel card shows actual use.
- **Missing band reads as $0** - prevention: "band not published", never $0; recovery: history lists posted amounts with dates.
- **Terminate disabled with no reason** - prevention: names the blocking duty or clawback on its face; recovery: duty calendar row one click away.

## Emotional experience and pacing

- **Before:** possibility - the land can earn without a plough.
- **During:** careful reading of terms, dates and acres; decision surface at level 1 (`juice.ts:11-15`).
- **After:** relief when payment posts; unease when a duty or clawback appears.
- **Peak and ending:** the peak is a clean annual payment; the ending is the season recap with land income and wild acres. Remove fine-print feel: terms readable on one screen.

## Juice and feedback moments

- **Enrollment posts** (level 2): parcel card marks use and payment line settles; reduced motion: static card; sound: warm paper stamp, opt-in.
- **Duty acknowledged** (level 1): calendar row ticks with date; reduced motion: static tick; sound: none.
- **Clawback posts** (level 2): ledger line lands with reason; reduced motion: static line; sound: one low note, opt-in.
- **Clean term expiry** (level 3, earned): enrollment closes and field returns to the crop pool; reduced motion: final state; sound: quiet satisfied chord, opt-in.

## Open questions

- Should the payment band be fixed or negotiated?
- How much contract text teaches the restriction without a wall of legal prose?
- Is a hunting lease a distinct fantasy or a variant of the same desk?

## Acceptance criteria

- [ ] A student can enroll and honour a duty without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] The dialog states payment, restricted acres, duties and clawback before confirm.
- [ ] An easement stops cropping and a hunting lease does not.
- [ ] Every duty has a due date, acknowledgement state and consequence.
- [ ] Termination previews clawback and cash available.
- [ ] Payment appears once in cash and NAV, and history says so.
- [ ] The opportunity-cost comparison labels its crop estimate.
- [ ] Unpublished future payment/NAV attribution shows an honest unavailable state.
- [ ] No raw tool name, JSON or enterprise id appears on the dialog; kinds/fields are labelled choices.
- [ ] Acres is bounded, unit-labelled and defaulted; payment updates from it.
- [ ] An ineligible kind is disabled with its reason; a missing band reads "not published", never $0.
- [ ] The review shows payment, acres, duties, clawback and foregone crop, ending in an in-dialog receipt.
- [ ] At 360 px both dialogs have no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Land enterprise kinds, payment bands, restriction flags, duty breach detection and clawback are engine rules (`src/farmbench/engine/land-enterprises.ts`); the UI displays their results.
- Annual payment schedule, expiry sweep and cash posting are engine authority; field use, agronomy gating and NAV treatment are engine rules (`src/farmbench/engine/lease-engine.ts`).
- If the engine does not publish a NAV bucket for the payment or a future band, the UI shows an honest unavailable state rather than a UI estimate. No engine, scoring or catalog change is proposed.
