# Transitional organic certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-02-organic-transitional.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine already runs the whole one-season loop - enrolment, dated evidence, seeded audit and a withheld premium - but no screen ever names "Transitional organic" or shows its 9% premium, 1,500¢/acre fee, two-record checklist and 35% audit risk together, and the Guided application wizard cannot start a first application at all.

## What the prompt asks for

- Make transitional organic the clearly labelled entry rung: zero transition years, 9% premium, 1,500¢/acre, two records, 35% audit chance.
- Give it its own badge and identity, never "almost organic" marketing, and show the journey Transitional now → organic after the multi-year transition.
- Let the player apply, keep two evidence-backed records, survive a likelier audit, and claim the 9% premium only at eligible outlets.
- Teach that a higher audit chance means records must be kept carefully, and make the audit process legible.
- Guided Farm: a "Start your organic journey this season" card on the Records hub, a two-record checklist, and an audit-preparation card as the window approaches.
- Manual: Records → Certifications → Transitional organic, More Tools entries for status, application and record logging, and a certification column on the sale screen.
- AI cockpit: the model's application, the two record calls with evidence, audit events and sale eligibility in the timeline.
- Failure stays non-destructive: missing record, ineligible outlet, suspension and duplicate charge each name the next action.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Named Transitional organic card and badge | no | no | no | The catalog name never reaches the client; `CertificationDesk` filters `record.kind` with `CERT_KIND` (`certification-desk.tsx:14-16,126-128`) while applications flatten to kind `application` (`records.ts:64-76`) |
| Premium, fee and audit chance together | no | no | no | `credentials` carries `premiumPct` and `feeCentsPerAcre` (`observe-views.ts:1187-1216`) but `EngineSlice` renders an array as "certifications 1 row" (`market-depth.tsx:600-616`); audit chance exists only in `get_certifications` output |
| Distinguish from full organic | no | partial | no | Detail shows a raw `certificationId`; transition years and `unreachableThisRun` live only in tool data (`certification.ts:391-500`); no certification catalog in `TurnContext` (`protocol.ts:1191-1219`) |
| Journey map Transitional → organic | no | no | no | No certification timeline component exists; `certificationDaysRemaining` (`certifications.ts:144-156`) is never projected to the client |
| Apply with fee preview and duplicate guard | partial | partial | partial | `ProgramApplicationWizard` lists only existing records (`program-application-wizard.tsx:56-60`) and prefills the application id (`:86-90`); `apply_certification` declares no required fields, so its chore-dock form is empty (`action-catalog.ts:1157-1186`) |
| Two-record checklist with evidence | partial | partial | no | Only `recordCount` is on the application; filed evidence flattens into unrelated `record` rows with no application link (`records.ts:149-170,181-232`) |
| Audit chance, window, result, suspension | partial | partial | no | Expiry and reinstatement deadlines exist (`observe-alerts.ts:680-700`); `AuditSection` reads record fields heuristically (`programs-desk.tsx:266-380`) |
| Premium at sale with a reason when absent | partial | partial | no | Guided estimate ignores channel and certification (`sale-estimate.ts:13-52`); the engine returns `certificationPremiumPct` and `premiumWithheldReason` (`market-channels.ts:1350-1365`) with no ticket row |
| Buyer/outlet eligibility | no | no | no | No `requires_certification` badge in `market-desk.tsx` or `grain-sale-wizard.tsx`; only `food_hub` declares one (`markets.json:151-178`) |
| Persistent suspension banner | no | no | no | No suspension UI; `reinstate_certification` exists as a tool (`compliance.ts:1036`) but has no catalog action |
| AI evidence beside each call | no | no | partial | The AI timeline is filtered log text (`AIScreen.tsx:170-208`); trace groups show tool names only (`decision-trace-panel.tsx:98-130`) |

## Gaps

- The Certification desk never lists a certification application: application records are kind `application`, and the desk filters kinds matching `certif|audit|organic|...` (`certification-desk.tsx:14-16,126-128`).
- No screen shows the program's premium, fee per acre or audit chance; the only engineering readout collapses the `credentials` array to a row count (`market-depth.tsx:600-616`).
- The Guided wizard cannot create a first application - it offers only programs that already have a record - and when it does prefill, it passes the application id where the engine expects `organic_transitional` (`program-application-wizard.tsx:56-60,86-90`).
- The chore "Apply for certification" opens a form with zero inputs because the tool schema has no `required` list (`action-catalog.ts:1157-1186`), so it dispatches with no certification id.
- Two-record progress is a bare `recordCount`; the two evidence records are not grouped under the application or shown with field/day.
- The 35% figure is not legible: `seededAuditSchedule` enumerates every day whose draw falls under 35% - roughly a third of the year - while the night audit actually draws once per crop year and only for incomplete records (`certification.ts:41-72`, `certifications.ts:672-780`).
- No sale preview line, no outlet requirement badge and no withheld-premium reason; the proration rule `premium_pct × min(1, enrolled acres / sale units)` (`certifications.ts:234-278`) is invisible.
- No journey map or organic comparison, and the 3-year organic path needs an explicit `confirm:true` that the Guided wizard never sends (`certifications.ts:187-193`, `certification.ts:155-175`).

## Proposed UX

- **Organic journey card** at the top of Office → Certification: a two-step path "Transitional organic - reachable this season" → "USDA Organic - 3-year transition". Each step carries a state chip, premium, fee/acre, records and audit risk; the organic step states plainly "carryover only in this run".
- **Transitional detail panel**: badge plus a "Reachable this season" chip, a fact strip `9% premium · 1,500¢/acre · 2 records · 35% audit risk (about one in three)`, and one sentence explaining each figure.
- **Records checklist**: two rows with kind, field or herd, day, evidence source and a complete/missing chip; each missing row has "Add record" opening `log_certification_record` with the application id and a field/herd picker prefilled.
- **Audit panel**: "Once per year at night · 35% chance when records are incomplete · about one in three", the last result, suspension state, reinstatement day and a recovery checklist. Never print the raw per-day schedule as an audit calendar.
- **Sale preview**: base price → channel premium → certification line `+9% transitional organic (capped at X enrolled acres / Y sale units = Z%)` → net; a muted reason row when withheld ("records incomplete: 1 of 2", "outlet does not require certification", "suspended until day 123").
- **Buyer directory row**: channel name, accepted crops, a `Requires: Local CSA` badge where declared, the certification premium it can pay, and remaining daily capacity.
- **Apply dialog**: a program picker from the catalog rather than from existing records; acres default to enrolled crop acres with the fee total updating live; the summary repeats fee, records, audit risk and premium before confirmation.
- **Suspension banner**: persistent on the certification tab and the sale screen with reason, what remains valid, reinstatement day and "File missing record" / "Reinstate" buttons.
- **Teaching empty state**: before any application, list each program as a row with its premium and a "Start with transitional" hint instead of "No certification records match."
- **AI cockpit**: one line per certification call with tool, application id, record evidence (field/herd + day), audit outcome, and premium paid or withheld - observability, no celebration.

## Data and server needs

- `TurnContext.certificationPrograms[]`: id, name, category, transitionYears, premiumPct, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, cropIds, reachableThisRun.
- `TurnContext.certificationApplications[]`: applicationId, certificationId, status, startedAt/certifiedAt/expiresAt, acres, feeCents, recordCount, expectedRecords, recordsComplete, lastAudit{yearIndex, passed}, suspendedUntil, premiumPct, premiumWithheldReason.
- `TurnContext.certificationRecords[]`: applicationId, fieldId/herdId, kind, day, yearIndex, corroborated - the parent link is lost in today's flat records.
- Per-channel `requiresCertification`, `gateSatisfied`, `effectivePremiumPct` and `remainingCapacity`, already computed server-side in `quotes.ts:280-360`.
- Sale-preview fields for `certificationPremiumPct`, proration basis, withheld reason and application ids, already returned by the sale tool (`market-channels.ts:1350-1365`).
- Counterparty standing rows that keep `lastReason` and `lastUpdateDay` from `CounterpartyReputationState` (`community-state.ts:37-44`), currently dropped before the client.
- Publish only the chance, the yearly window and past results; never the seed or audit RNG state.

## Accessibility

- Journey steps and status chips are text plus icon, never colour alone; each accessible name includes the program name and state.
- The checklist is a real table with column headers, labelled inputs and error text tied to its row.
- Percentages read as `35%` plus "about one in three"; money reads as `1,500¢/acre` with tabular figures.
- The audit schedule is a sentence, not a colour-coded calendar; reduced motion removes only the journey connector animation (`juice.ts:12-22`).
- Sale premium lines carry signed labels ("+9% certification") and the net stays the last row.
- The suspension banner is `role="alert"` and stays in the DOM until resolved; it is not a toast.

## Player mental model and learnability

- **Prerequisites:** the student has sold a harvest, knows a premium is a better price at some buyers, and that a fee is paid up front.
- **Likely misconception:** "transitional is a marketing word for organic" - the journey map must show two badges, two premiums and the 3-year wall between them.
- **First success:** apply to transitional, file both records with real field evidence, and watch the checklist read 2 of 2.
- **Teaching order:** badge and premium → fee per acre → the two records → the 35% audit risk → outlet eligibility at sale.
- **Safe practice:** the hub is readable before applying, the fee preview is a dry run, and the sale premium preview updates without committing.

## Usability risks

- **Applying to the wrong program** - prevention: the catalog picker names each row with its category and premium; recovery: the confirm screen repeats the program and the fee.
- **Missing one record** - prevention: a 1 of 2 chip and a per-row Add record; recovery: a blocked sale pre-fills the missing record and names the field and day.
- **Reading 35% as a per-day audit** - prevention: the panel says "once per year, 35% chance when records are incomplete"; recovery: past results and the suspension reason are listed.
- **Trust risk: reading 9% as 9% of the whole sale** - prevention: the preview shows the prorated rate and the acreage cap; recovery: the ticket lists the applied percentage beside the base.

## Emotional experience and pacing

- **Before:** momentum - "I can farm organic this season."
- **During:** a short, concrete paperwork sprint with a visible two-step checklist.
- **After:** a real but modest premium, tempered by the honest view that full organic is years away.
- **Peak and ending:** the second record completing is the peak; the first premium ticket is the ending. Remove any consolation-prize tone - the badge is legitimate.

## Juice and feedback moments

- **Second record complete** (level 2): the checklist row settles to complete and the premium chip gains a "ready" state; reduced motion: instant state; sound: none.
- **Premium sale** (level 2): the certification line enters the ticket before the net; reduced motion: final rows only; sound: none.
- **Audit result** (level 1): a persistent, neutral banner; reduced motion: same; sound: none.

## Open questions

- Do students treat transitional as a step or stop there once the 9% pays?
- Is the 35% chance legible as a yearly draw without exposing RNG?
- Should organic's 18% sit beside transitional's 9% on the same card, or does that make the first rung feel small?

## Acceptance criteria

- [ ] A student can tell transitional organic apart from full organic and knows why it is reachable now.
- [ ] The 1,500¢/acre fee and 9% premium are shown before and after applying.
- [ ] Two evidence-backed records are required, and missing ones block the premium with a next action.
- [ ] The 35% audit chance, audit events and suspension are explained and recoverable.
- [ ] The premium appears only where it can pay, with a reason when absent.
- [ ] No duplicate charge is possible from the UI.
- [ ] The journey toward full organic is visible with the year gap.
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- Per-year record accounting, seeded audit draws, suspension and premium settlement are engine-owned (`certifications.ts:539-590,672-1142`); the UI reads and explains them.
- Outlet requirement resolution is catalog/markets-owned; only `food_hub` declares `requires_certification` today (`markets.json:151-178`).
- Whether certification premiums stack or prorate is a scoring rule; the UI must display the engine's decision, not recompute it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - The Certification desk never lists a certification application: application records are kind `application`, and the desk filters kinds matching `certif|audit|organic|...` (`certification-desk.tsx:14-16,126-128`). - _likely addressed - verify_ (wave: "certification/program matching")
  - No screen shows the program's premium, fee per acre or audit chance; the only engineering readout collapses the `credentials` array to a row count (`market-depth.tsx:600-616`). - still open
  - The Guided wizard cannot create a first application - it offers only programs that already have a record - and when it does prefill, it passes the application id where the engine expects `organic_transitional` (`program-application-wizard.tsx:56-60,86-90`). - still open
  - The chore "Apply for certification" opens a form with zero inputs because the tool schema has no `required` list (`action-catalog.ts:1157-1186`), so it dispatches with no certification id. - _likely addressed - verify_ (wave: "certification/program matching")
  - Two-record progress is a bare `recordCount`; the two evidence records are not grouped under the application or shown with field/day. - still open
  - The 35% figure is not legible: `seededAuditSchedule` enumerates every day whose draw falls under 35% - roughly a third of the year - while the night audit actually draws once per crop year and only for incomplete records (`certification.ts:41-72`, `certifications.ts:672-780`). - _likely addressed - verify_ (wave: "certification/program matching")
  - No sale preview line, no outlet requirement badge and no withheld-premium reason; the proration rule `premium_pct × min(1, enrolled acres / sale units)` (`certifications.ts:234-278`) is invisible. - _likely addressed - verify_ (wave: "certification/program matching")
  - No journey map or organic comparison, and the 3-year organic path needs an explicit `confirm:true` that the Guided wizard never sends (`certifications.ts:187-193`, `certification.ts:155-175`). - _likely addressed - verify_ (wave: "certification/program matching")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
