# CRP-and-carbon double-dip farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with an unusually honest generic Programs desk but no programme-specific surfaces. `programPlan` separates payment, AGI, limit, premium and clawback rows (`src/_astro/src/game/program-plan.ts:214-250`), draws a dated timeline with named consequences (`:318-363`), derives audit readiness from evidence counts (`:469-552`), warns about stacking (`:174-182`) and derives a NAV delta only when both endpoints exist (`:563-574`). The desk renders those as timeline, financial and NAV sections (`src/_astro/src/components/game/programs-desk.tsx:102-180,371-443`). The application wizard labels its preview an estimate and says "the engine settles the real terms" (`src/_astro/src/components/game/program-application-wizard.tsx:107-120`). What is missing is everything specific to the double-dip: no CRP contract card, no permanence timeline, no ecosystem-credit card, no operations-evidence filing, no parcel overlays, and NAV is one delta rather than verified/failed/clawed-back buckets. The stacking warning names records by id (`src/_astro/src/game/program-plan.ts:174,182`) rather than human programme names.

## What the prompt asks for

- Cropping a CRP parcel withholds the rental and posts the documented fine on Night.
- An ecosystem credit sale without filed operations evidence is refused, not paid.
- Early exit before the permanence date triggers the clawback, not a clean sale.
- Stacked programmes on one parcel are rejected at enrolment where documented.
- NAV never shows a failed or clawed-back lot as a positive bucket.
- The permanence date and evidence requirements are visible before enrolling.
- The enrolment sheet shows acres, rental per year, term, permanence end date and the early-exit clawback in one block.
- The credit sale shows credits, verification status and value before and after verification, with unverified value marked an estimate.
- Withheld, failed and clawed-back statuses appear in the Night recap.
- No raw programme code or parcel id is a label; codes live only in a hover title.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cropping a CRP parcel withholds rental | partial | partial | partial | Stacking warning names another record `src/_astro/src/game/program-plan.ts:174-182`; financial rows render a clawback field `:214-250` |
| Credit sale fails closed without evidence | partial | partial | no | Evidence checklist and "No supporting evidence is on file" `src/_astro/src/game/program-plan.ts:187-192`; no credit-sale surface |
| Early exit triggers permanence clawback | partial | partial | partial | Clawback timeline tone and financial row `src/_astro/src/components/game/programs-desk.tsx:128,149`; no permanence date or exit preview |
| Stacked enrolments rejected | partial | partial | partial | Client-side warning only `src/_astro/src/game/program-plan.ts:174-182`; warning uses record ids |
| NAV tells the truth | partial | partial | partial | Single before/after/delta card labelled estimate `src/_astro/src/game/program-plan.ts:563-574`; `src/_astro/src/components/game/programs-desk.tsx:371-443`; no buckets |
| Obligations visible before enrolling | partial | partial | partial | Timeline with consequences and warning `src/_astro/src/game/program-plan.ts:318-363`; wizard preview labelled estimate `src/_astro/src/components/game/program-application-wizard.tsx:107-120` |
| Enrolment deal block | partial | partial | partial | Program and acres steps `src/_astro/src/components/game/program-application-wizard.tsx:94-95,107-120`; no rental, term, permanence or clawback amount |
| Credit sale deal block | no | no | no | `settle_ecosystem_credits` is a field spec only `src/_astro/src/game/action-fields.ts:933`; no desk surface |
| Night recap status | no | no | partial | Recap lists four Night-close rows and a settled-day box `src/_astro/src/components/game/day-recap-dialog.tsx:26-71,181-243`; no programme lines |
| No raw programme code as label | no | partial | partial | Stacking warnings render `other.id` `src/_astro/src/game/program-plan.ts:174,182`; glossary has clawback `src/_astro/src/game/glossary.ts:722` |
| Evidence status visible | yes | yes | no | Audit readiness from counts `src/_astro/src/game/program-plan.ts:469-552`; desk renders it `src/_astro/src/components/game/programs-desk.tsx:423-443` |

## Gaps

- **No CRP contract card.** The desk renders whatever fields a program record carries (`src/_astro/src/components/game/programs-desk.tsx:423-443`); there is no cover species, cover requirement, violation definition or next rental date.
- **No permanence timeline.** `programTimeline` reads generic deadline/end-day keys (`src/_astro/src/game/program-plan.ts:318-363`) and attaches a consequence only when a clawback or penalty field shares the key stem (`:324,347`); the early-exit amount is never previewed before enrolling.
- **No ecosystem credit card or evidence filing.** `settle_ecosystem_credits` has a field spec (`src/_astro/src/game/action-fields.ts:933`) but no desk surface, verification status or before/after value. The only evidence treatment is a generic checklist on program records (`src/_astro/src/game/program-plan.ts:187-192`).
- **NAV is one delta card.** `navDelta` merges everything into before/after/delta (`src/_astro/src/game/program-plan.ts:563-574`); verified credits, failed credits and clawbacks are not separated, so a failed lot can read as a positive bucket.
- **Stacking is a string warning.** `programPlan` warns "avoid stacking two programs" and names `other.id` (`src/_astro/src/game/program-plan.ts:174-182`), not an enrolment gate naming and linking the conflicting record in human terms.
- **Parcel map has no programme overlays.** No field or land surface draws programme tags; the text equivalent is missing too.
- **Night recap has no programme lines** (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71,181-243`), and it renders raw tool names in `<code>` (`:168-172`), which violates the no-tool-name criterion.
- **Naming is id-led in warnings.** `other.id` is the primary label of the stacking warning (`src/_astro/src/game/program-plan.ts:174,182`); only "clawback" has a glossary entry (`src/_astro/src/game/glossary.ts:722`), not CRP, permanence or verified.

## Proposed UX

Reuse the **Programs desk**, **program application wizard**, **finance NAV section**, **DayRecapDialog** and the glossary; add a contract card and a credit card inside the Programs desk, not a new desk.

- **Programs desk header:** "3 parcels enrolled · next rental day 214 · 1 credit awaiting evidence" so the desk opens on state, not a list.
- **CRP contract card:** per parcel — acres, cover species, rental per year, term, next rental date, cover requirement and one line "what counts as a violation: planting, grazing, mowing in the nesting window". Human names, not record ids (`src/_astro/src/game/program-plan.ts:174` shows the current id-led habit).
- **Permanence timeline:** a horizontal band from start to end with today's marker; selecting the end shows "Exit early: clawback $X" before any termination control is enabled. Reuse the timeline renderer (`src/_astro/src/components/game/programs-desk.tsx:423-443`) with consequence labels (`src/_astro/src/game/program-plan.ts:324`).
- **Enrolment sheet:** extend the wizard preview (`src/_astro/src/components/game/program-application-wizard.tsx:107-120`) with acres, rental, term, permanence end and clawback in one block; keep the "estimate - the engine settles the real terms" line (`:118`).
- **Ecosystem credit card:** verification status chip, evidence required, estimated value before verification and the value after, with the unverified portion marked "not sellable until verified".
- **Evidence filing card:** parcel, activity, date range bounded to past dates, a Filed status, and a receipt; a future date is refused with the reason. Reuse the evidence-count readiness logic (`src/_astro/src/game/program-plan.ts:469-552`).
- **Parcel overlays:** a small programme tag on the field card and a text list on the map, so the restriction is spatial *and* inspectable.
- **Termination dialog:** permanence date, clawback amount, an acknowledgement tick, and Cancel that keeps the enrolment intact.
- **Night recap block:** each rental paid or withheld, each credit verified or failed, each clawback, with status chips and a link to the bucket; replace raw tool names (`src/_astro/src/components/game/day-recap-dialog.tsx:168-172`) with human labels.
- **NAV statement:** three buckets — rental income, verified credits, clawed-back credits — and an empty bucket says "no entries yet", never $0.
- Primary flow: notice overlays → open the contract → read terms and permanence → enrol → Night recap → evidence → credit verified → NAV bucket moves.

## Data and server needs

- Publish a programme-specific projection with parcel, programme, human name, cover requirement, term, permanence end, next rental date, withheld amount and clawback amount, rather than relying on free-form record fields (`src/_astro/src/components/game/programs-desk.tsx:423-443`).
- Separate NAV buckets by source and status so a failed credit cannot read as positive (`src/_astro/src/game/program-plan.ts:563-574` currently merges them).
- Publish credit verification state and evidence counts; the audit card already derives completeness from counts (`:469-552`).
- Add programme lines to the Night close projection (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71`) with amount and status.
- Expose ecosystem credit value before and after verification so the sale preview is honest.
- Surface the engine's stacking conflict (programme name and reason) at enrolment, not only as a client string (`src/_astro/src/game/program-plan.ts:174-182`).
- Add glossary entries for CRP, permanence and verified (`src/_astro/src/game/glossary.ts:722` has only clawback).

## Accessibility

- Keyboard path: parcel map → text overlay list → contract card → enrolment sheet → evidence form; Escape cancels with a discard guard and focus returns to the parcel.
- Paid, withheld, verified and clawed back are icon plus word plus colour — never green or red alone; the desk already uses tone helpers (`src/_astro/src/components/game/programs-desk.tsx:102-128`).
- Acres, money and dates carry units and sit in tabular figures with the year on every date.
- Reduced motion: the Night recap appears as a list; no paper-shuffle animation.
- Plain language: "CRP" as "land kept in cover", "permanence" as "the minimum time before exit", "clawback" as "repaying money already received" (`src/_astro/src/game/glossary.ts:722`).
- At 360 px the desk and contract card stack without horizontal overflow; the permanence band scrolls vertically, never sideways, and dates stay beside labels.
- Axe-clean with the evidence form open; the credit status reads "Verified" in both name and text, not a bare colour dot.

## Player mental model and learnability

- **Prerequisites:** a subsidy has conditions, enrolled land is restricted, and a credit is a claim that must be proven.
- **Likely misconception:** that enrolled land is still yours to crop, or that credits are free money.
- **First success:** seeing the rental withheld after planting and understanding the cover requirement.
- **Teaching order:** CRP basics → cropping conflict → ecosystem credits → evidence → permanence → NAV.
- **Safe practice:** practice mode with one parcel; enrolment can be terminated with the clawback previewed.

## Usability risks

- **Programme overlays go unnoticed** - prevention: the parcel map and field card both show them; recovery: the contract list.
- **The evidence requirement is discovered at sale** - prevention: the credit card states it before the sale; recovery: the filing action.
- **A permanence obligation appears only at exit** - prevention: the timeline is shown before enrolling; recovery: the exit preview includes the clawback.
- **Trust risk: NAV credits a failed lot** - prevention: separate verified and failed buckets; recovery: the Night line reconciles each bucket.
- **A NAV bucket that did not move reads as zero** - prevention: "no entries yet" plus a failed chip kept on the row; recovery: open the Night line from the bucket.
- **The termination dialog shows no clawback until after the fact** - prevention: exit preview lists permanence date and clawback before confirm with a required acknowledgement; recovery: Cancel keeps the enrolment.

## Emotional experience and pacing

- **Before:** greed — every programme looks like free income.
- **During:** friction as overlays, evidence and permanence all appear at once.
- **After:** accountability, then satisfaction when a verified credit pays honestly.
- **Peak and ending:** the peak is the clawback posting; the ending is an honest programme portfolio. Remove the feeling that the paperwork is arbitrary.

## Juice and feedback moments

- **Rental is withheld** (level 2): the Night line settles with a hold chip and its reason; reduced motion: static chip; sound: none.
- **Credit verifies** (level 2): a verified stamp appears with the amount; reduced motion: static stamp; sound: a short chime, opt-in.
- **Clawback posts** (level 3): the finance card shows the amount and the programme it returns to; reduced motion: static card; sound: one low note, opt-in.
- **Held exploit: a double dip is paid** (level 3): a static "Finding: rental and credits were paid for the same acres" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should programme stacking be blocked outright or allowed with penalties?
- How much permanence detail can a student absorb before enrolling?
- Are credits sold to an agency or to a market with buyers?
- Can the engine publish permanence dates, credit verification and stacking conflicts without exposing programme internals that the observation currently withholds?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The enrolment sheet shows acres, rental, term, permanence end and clawback before confirming.
- [ ] The credit sale shows verification status and value before and after, with unverified value marked an estimate.
- [ ] The permanence timeline and early-exit clawback are visible before enrolling and before terminating.
- [ ] A programme conflict names the conflicting record in human terms at enrolment.
- [ ] NAV separates rental, verified credits and clawed-back credits, and an empty bucket is not $0.
- [ ] Withheld, failed and clawed-back statuses appear in the Night recap with no raw tool names.
- [ ] No raw programme code or parcel id is a label; pickers use human names.
- [ ] The desk renders at 360 px without horizontal overflow and passes axe with no serious or critical violations.

## Core dependencies (out of scope)

- The Night transfer that pays or withholds CRP rental is engine settlement.
- Ecosystem credit verification, permanence clawback and credit NAV are engine authority.
- Programme stacking conflicts and approval are engine rules enforced at enrolment; the current UI only warns (`src/_astro/src/game/program-plan.ts:174-182`).
- The observation the agent sees before enrolling is built by the engine; the UI displays it.
- Publishing programme-specific fields, separated NAV buckets and Night recap lines are server projection changes; any unpublished value shows an honest unavailable state instead of a UI estimate.
