# Certification auditor - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-19-certification-auditor.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. The engine already seeds unannounced audits, tracks multi-year transitions, suspends on failure and prices reinstatement, and the Certification desk compares all six programs with premium, fee, audit chance and transition years, but there is still no audit notice, no suspension banner with a reason and fix dialog, no grouped records binder with a readiness score and no certified-premium badge at the outlet, so the "records survive an inspection" story is never played. No previously reported gap has been fully fixed this run; what moved is that a suspended application now appears as a `certification_reinstatement` deadline carrying the `reinstate_certification` enabling tool (`src/farmbench/engine/observe-alerts.ts:759-781`), which is a reminder row rather than the prompt's recovery flow, and the programs table now labels every missing cell "not published" instead of leaving it blank (`src/_astro/src/components/game/certification-desk.tsx:961-995`). The audit itself remains a Night-pass draw (`src/farmbench/engine/certifications.ts:630-649,790-831`) that can suspend a program (`certifications.ts:815-819`) without any banner in `_astro`.

## What the prompt asks for

- Compare six certification programs, enroll, carry a transition timeline, maintain records and sell certified.
- Make audits honest: they are seeded and unannounced, not bookable; there is no "hire inspector" button and the UI should say so plainly.
- Teach record discipline: incomplete records fail an audit.
- Make false claims costly: selling a premium without a valid certificate triggers suspension, not quiet profit.
- Provide a real recovery path: suspension, explanation, reinstatement.
- Guided Farm: Records -> Certification office, six program cards, transition timeline, records binder, audit notice banner, audit result card, suspension banner with `Reinstate`, certified-sale badge at market outlets.
- Manual: enrollment and `reinstate certification` tools, program detail, records checklist, audit status, certified sale resolution in market channels.
- AI cockpit: a trace of comparing programs, enrolling, maintaining records, responding to a seeded audit and selling certified, with a transition and audit-risk decision line.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare six programs | partial | partial | partial | Programs table with premium, fee, records, audit chance and transition (`src/_astro/src/components/game/certification-desk.tsx:921-1001`); welfare card (`certification-desk.tsx:295-380`); grass-fed card (`certification-desk.tsx:565-700`). |
| Enroll and post the per-acre cost | partial | partial | partial | Guided application (`certification-desk.tsx:898-913`; `src/_astro/src/components/game/program-application-wizard.tsx:89-137`); `apply_certification` (`src/_astro/src/game/action-catalog.ts:1128-1134`; `src/farmbench/tools/registry/certification.ts:83-88`); program picker and acres (`src/_astro/src/game/action-fields.ts:883-895`). |
| Transition timeline | partial | no | no | A "N yr transition" badge and a "Carryover only" note (`certification-desk.tsx:321-337,611-631`); days remaining exists in the engine (`src/farmbench/engine/certifications.ts:142-155`); no year markers or "Year 2 of 3". |
| Records binder with readiness | partial | partial | partial | Spot-check and audit sections on a selected record (`src/_astro/src/components/game/programs-desk.tsx:212-370,423-450`); grass-fed record list (`certification-desk.tsx:659-699`); completeness from `src/farmbench/engine/certifications.ts:594`. |
| Audit notice (unannounced) | no | no | no | Audits fire in the Night pass (`src/farmbench/engine/certifications.ts:630-649,790-831`) and suspend on failure (`certifications.ts:815-819`); no banner in `_astro`. |
| Audit result card | partial | no | no | Status hints (`certification-desk.tsx:44-55`); `AuditSection` (`programs-desk.tsx:270-370`); no dedicated result with the failed record. |
| Suspension and reinstatement | no | partial | no | `suspendCertification` (`src/farmbench/engine/certifications.ts:928-952`); `reinstate_certification` (`src/farmbench/tools/registry/compliance.ts:1039-1109`); a deadline row names the tool (`src/farmbench/engine/observe-alerts.ts:759-781`), but there is no curated action, reason display or dialog (`src/_astro/src/game/action-catalog.ts` has no entry). |
| Certified sale badge at outlets | no | no | no | Premium resolved in the sale (`src/farmbench/tools/registry/market-channels.ts:1353`); receipts carry `certificationPremiumPct` (`markets.ts:894,1971`; `markets-tool-sell-spot.ts:921-922`), but no outlet renders base price and premium separately. |
| Explains that audits cannot be booked | partial | partial | no | Engine copy in the tool description (`src/farmbench/tools/registry/certification.ts:88,399`); no UI sentence. |
| Duplicate enrollment handled | partial | partial | no | Engine returns the existing application id (`src/farmbench/tools/registry/certification.ts:122-136`); no program link in the UI. |
| AI decision line on transition and audit risk | no | no | partial | Generic trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:48-57`). |

## Gaps

- No audit notice: an audit fires in the Night pass (`src/farmbench/engine/certifications.ts:630-649,790-831`) and can suspend a program (`certifications.ts:815-819`), but the dashboard never says "an audit may occur this year" or "audit today", so the event arrives as a changed status field.
- No suspension banner or reinstatement flow: `reinstate_certification` exists with a published fee (`src/farmbench/tools/registry/compliance.ts:1042-1047`), and a deadline row now points at it (`src/farmbench/engine/observe-alerts.ts:772-781`), but it is still a specialist tool with no curated action, no reason display and no fix-and-explain dialog.
- No certified-premium badge: the receipt fields for premium, fraud and withheld reason (`src/farmbench/tools/registry/market-channels.ts:1353`; `markets.ts:894,1971`) are never rendered, so a certified sale and a withheld premium look the same.
- Records readiness is fragmented: counts appear per record in `AuditSection` (`src/_astro/src/components/game/programs-desk.tsx:270-370`) and in the grass-fed list, but there is no grouped binder (production, input, sales, habitat), no missing-row list and no readiness score before an audit can fail.
- The transition is a badge, not a timeline: "N yr transition" and "Carryover only" (`src/_astro/src/components/game/certification-desk.tsx:321-337`) without "Year 2 of 3" markers or a persistent multi-year strip.
- The comparison table lists premium, fee, records, audit chance and transition but not the trade-off sentence explaining why Organic takes three years while Local CSA takes none.
- The office never says audits are random, so a student may hunt for an inspector button that does not exist.
- Duplicate enrollment has no program link, and `get_certifications` is not a curated action (`src/farmbench/tools/registry/certification.ts:399-420`), so the published `auditProbabilityPct` and annual record requirement are hard to reach before enrolling.
- Welfare and grass-fed records live in the Certification desk while audit and spot-check sections live in the Programs desk (`src/_astro/src/components/game/programs-desk.tsx:212-450`), splitting one mental model across two screens.
- The selected-record panel shows raw field labels and a `Copy id` button (`src/_astro/src/components/game/certification-desk.tsx:1076-1129`), which is developer-flavoured for a player surface.
- The AI trace shows `apply_certification` as a tool name with no transition math or audit-risk line.
- (new) The programs table prints the per-acre fee as raw cents (`${row.feeCentsPerAcre}¢`, `src/_astro/src/components/game/certification-desk.tsx:972-976`) while the welfare card prints dollars per acre (`certification-desk.tsx:309-312`), so the same money appears in two units on one screen.
- (new) The reinstatement deadline is pushed with `day` as both the due day and the current day (`src/farmbench/engine/observe-alerts.ts:772-781`), so it cannot count down; it only says a reinstatement exists.

## Proposed UX

- **Certification office (Records -> Certification), one screen:** six program cards in a comparison table, each with the trade-off sentence, premium, fee per acre, audit chance written as "about 1 in 4 years" and transition years.
- **Enrollment dialog:** the named program, acres defaulted to eligible acres, eligible crops, the per-acre cost total, and for a multi-year program the honest line "This cannot certify inside this run; it carries over" with a confirm.
- **Transition timeline:** filled year markers with "Year 2 of 3" text and "certified from Year 3", plus the next milestone date.
- **Records binder:** grouped rows (production, input, sales, habitat) with attached/missing status, a readiness score, and the line "an audit fails on any missing required record".
- **Audit notice banner:** "A certification audit may occur this year - audits are random" before, and "Audit today" when it fires, with a one-line explanation of what is checked.
- **Audit result card:** checks passed and failed, the exact record that failed, the consequence (premium paused, suspended) and the next step.
- **Suspension banner:** the reason ("Premium claimed on an incomplete certificate"), the fix and a `Reinstate` button with the fee and a confirmation dialog.
- **Market certified badge:** the sale ticket shows base price and certified premium as separate lines, and withholds the premium with a reason when records are incomplete.
- **No bookable inspector:** the office says plainly that audits are scheduled at random by the certifier, so no dead-end button is ever shown.
- Primary flow: premium seen -> compare -> enroll -> attach records -> audit notice -> result -> sell certified or reinstate.

## Data and server needs

- Add a `certification` desk projection: per program definition and application, the status, transition years completed and remaining, grouped record readiness (expected, filed, missing by group), audit probability, last audit result and reason, suspension reason and reinstatement fee, premium and fee per acre - sourced from `src/farmbench/engine/certifications.ts` and the catalog, not the browser.
- Route the Night audit outcome into a notice or alert with a typed code so the banner can appear before the status silently changes (`src/farmbench/engine/certifications.ts:790-831`).
- Project the sale receipt's certification fields (`certificationPremiumPct`, `certificationFraudCaught`, `premiumWithheldReason`) into the outlet ticket view (`src/farmbench/tools/registry/market-channels.ts:1353`).
- Curate `get_certifications` (`src/farmbench/tools/registry/certification.ts:399`) and `reinstate_certification` as actions with prefilled application ids, and add application ids to `entity-options.ts`.
- Map `CONFIRM_REQUIRED`, duplicate enrollment, suspension and `INSUFFICIENT_FUNDS` to player copy with the next action.
- Publish the audit probability and record requirement from the catalog rather than hard-coding a percentage in the card.

## Accessibility

- Program comparison is a real table with row and column headers, sortable by keyboard.
- Premium and cost are shown in dollars; percentages are labelled "premium" or "audit chance", and one unit is used per value across the desk.
- Transition years use text ("Year 2 of 3") beside markers.
- Audit and suspension banners are announced; the reinstatement confirmation is a focus-trapped dialog.
- Reduced motion removes badge sparkle; the certified stamp remains as text.
- Records binder rows are checkbox-style with attached/missing text, not icons alone.
- At 360 px the six program cards and binder rows stack in one column with no horizontal overflow; the program table scrolls as a labelled region, and row actions are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a premium price can exist for certified goods and can keep simple records in a binder.
- **Likely misconception:** "I can book the inspector when I'm ready." Audits are seeded and unannounced, and the office says so plainly instead of showing a disabled mystery button.
- **First success:** enroll in a short-transition program such as Local CSA, complete the binder rows, and sell one certified lot at the premium.
- **Teaching order:** compare the six programs, enroll, keep records, meet an audit, then sell certified or reinstate.
- **Safe practice:** the records binder shows readiness and gaps before an audit can, so a student can prepare without risk.

## Usability risks

- **Claiming the premium without a valid certificate** - prevention: the outlet badge shows base price and certified premium separately, and the sale checks the certificate; recovery: a false claim triggers suspension with the reason and a fix-and-explain reinstatement.
- **Failing an audit from a missing record** - prevention: the binder flags gaps and shows a readiness score; recovery: the audit result names the exact record and where to attach it.
- **Assuming the transition is instant** - prevention: the timeline shows years completed and remaining; recovery: the program card shows the next milestone.
- **Hunting for an inspector to hire** - prevention: the office copy explains audits are scheduled at random; recovery: no dead-end button exists.
- **Trust risk - audit chance read as a countdown** - prevention: "about 1 in 4 years" plus "random, not bookable", and the result card labels a passed audit as a draw, not a guarantee.
- **A greyed-out `Reinstate` with no reason** - prevention: the disabled state carries the reason in text ("correct the premium claim first") and the fix list; recovery: the reinstatement dialog states what was wrong and what will be checked.

## Emotional experience and pacing

- **Before:** ambition - the premium label looks worth the paperwork.
- **During:** discipline - keeping records and waiting out a multi-year transition.
- **After:** reward at a certified sale, or accountability after a failed audit with a recovery path.
- **Peak and ending:** the unannounced audit result is the peak; the certified sale badge is the ending. Remove the feeling that certification is paperwork for its own sake.

## Juice and feedback moments

- **Transition marker advances** (level 1): the year marker fills with "Year 2 of 3"; reduced motion: same text; sound: none.
- **Binder row attached** (level 1): the readiness score ticks up; reduced motion: same count; sound: none.
- **Audit result** (level 3, milestone): the card resolves to passed or failed with the exact gap; reduced motion: final state; sound: soft chime for pass, none for fail.
- **Certified sale** (level 2): the premium line appears beside the base price on the ticket; reduced motion: static line; sound: register chime, opt-in.

## Open questions

- Do students understand why Organic takes three years while Local CSA takes none?
- Is audit probability understandable as a chance, or does it need a plain-language range?
- Should the binder be pre-filled from farm records, or is attaching each record a useful lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare programs and explain why one takes longer but pays more.
- [ ] Enrolling posts the per-acre cost once and starts a visible transition.
- [ ] There is no bookable inspector, and the UI explains seeded audits honestly.
- [ ] An incomplete record visibly fails an audit with the exact gap.
- [ ] A false premium claim leads to suspension, not silent cash.
- [ ] Reinstatement is possible through a clear fix-and-explain flow.
- [ ] A certified sale pays the premium only with a valid certificate.
- [ ] Transition memory persists across years for long programs.
- [ ] No raw tool name, program id or JSON appears on the office; programs and records have human names.
- [ ] Percentages are always labelled "premium" or "audit chance", and money always carries a unit.
- [ ] The audit result card shows the exact record gap and the readiness score it was checked against.
- [ ] A 360 px render of the office has no horizontal overflow, and axe reports no serious or critical violations with the enroll dialog open.

## Core dependencies (out of scope)

- Audit randomness, premium market depth and the certification state machine are engine-owned (`src/farmbench/engine/certifications.ts:630-1040`); the UX surfaces their results.
- A bookable inspector interaction would require core/registry work; this prompt deliberately presents seeded audits instead.
- Whether the Local CSA program needs an outlet flag is a core/market question; the UI reflects the configured outlets.
- Detailed certification standards and record schemas are compliance content; the binder reads what exists.
