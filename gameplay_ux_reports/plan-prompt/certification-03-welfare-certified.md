# Welfare certified - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-03-welfare-certified.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the welfare card now publishes program terms, covered livestock products, processor outlets, per-herd welfare scores and an honest activation line, and the 8% premium settles on processor product sales and on processor deliveries, but the herd-view and plan-queue card, the audit/suspension/reinstatement panel, welfare-guided record and application forms, processor standing history, the sale-preview reason row, AI cockpit annotations and the live-head auction premium are still absent.

## What the prompt asks for

- Welfare as animal-welfare status tied to processor reputation: a premium on eligible livestock outlets, herd requirements, records and audit.
- Concrete livestock context - herds not fields, processors not grain buyers, welfare scores and standing not acreage.
- Processor standing as a living meter that moves when welfare reputation is recorded, so care and market access feel linked.
- Honest timing: "available next season / carryover only" when a one-year transition cannot pay in a fresh run.
- Records, audit, suspension and premium eligibility kept visible and recoverable.
- Guided Farm: a "Livestock welfare" card in herd view and plan queue, a processor-relationship card, a herd certification checklist.
- Manual: Records → Certifications → Welfare, herd detail → Welfare tab, certification and record tools, livestock sale with processor selection.
- AI cockpit: herd welfare checks, record calls, processor sales and standing changes over the run.
- Non-destructive failure: not eligible, premium not active, missing record, audit suspension, ineligible processor and duplicate application each explain the next step.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd welfare status with score, band and standard | partial | partial | partial | Herd-board badge plus parts/issues in the Animals desk (`animals-desk.tsx:2197-2217`, `2238-2260`); no welfare herd tab (`herd-plan.ts:916-930`, `1133-1137`); Manual can call `get_welfare_report` (`action-catalog.ts:929-934`); the AI trace names the tool only (`decision-trace-panel.tsx:273-292`) |
| Read the full welfare report | partial | partial | partial | Components and issues are inline (`animals-desk.tsx:2238-2260`), but the Animals tool filter still excludes `get_welfare_report` (`animals-desk.tsx:65-66`, `179-181`) and no report panel exists; Manual can call it as a raw tool (`action-catalog.ts:929-934`); the AI trace names it only (`decision-trace-panel.tsx:273-292`) |
| Welfare certification card and badge | yes | partial | no | `WelfareCard` (`certification-desk.tsx:293-405`) rendered at `:578` from the `welfareCertification` observation (`observe-views.ts:893-948`); Manual's equivalent is the `get_certifications` text output (`certification.ts:391-500`) |
| Apply with fee, record need, audit chance and activation sentence | partial | partial | no | Card shows terms and activation (`certification-desk.tsx:304-335`) but its "Guided application" is not welfare-aware (`:483-488`; `program-application-wizard.tsx:52`, `174-218`); raw `apply_certification` form (`certification.ts:87-99`) |
| Herd-backed records and checklist | partial | partial | no | Count/completeness and herd panel only (`certification-desk.tsx:356-401`); no records list or add-record form; `log_certification_record` has a generic herd select (`entity-options.ts:47-48`) |
| Processor standing meter with causes | partial | partial | no | `BuyerBoard` shows score, band and multiplier (`market-depth.tsx:252-299`); cause and date are persisted (`community-state.ts:36-44`) and returned by `get_reputation` (`community.ts:417-480`), yet omitted from `buyerStanding` (`observe-views.ts:1449-1466`) |
| Premium at a livestock sale from a processor outlet | no | partial | no | Settlement pays it (`registry-livestock-sales.ts:931-944`, `1241-1245`; `markets.ts:1828-1842`), but the sale wizard estimates only the lot quote (`sale-estimate.ts:34-141`; `grain-sale-wizard.tsx:111-149`) and no frontend reads `certificationPremiumPct` (`registry-livestock-sales.ts:1626-1639`) |
| Premium on live-head auction/cull sale | no | no | no | Auction applies only the welfare-score multiplier (`registry-livestock-depth.ts:410-413`); the Culls readout quotes a base curve without welfare or badge (`observe-views.ts:1272-1287`) |
| Honest activation timing | yes | partial | no | `activationNote` and carryover warning (`certification-desk.tsx:328-335`; `certifications.ts:201-215`); `get_certifications` publishes `premiumCarryoverOnly` (`certification.ts:413-416`); no AI surface |
| Audit, suspension and reinstatement | partial | partial | no | Status badge only (`certification-desk.tsx:299-303`) plus a deadline list (`:699-743`); reinstatement deadline and tool chip (`observe-alerts.ts:739-748`; `evidence-lists.tsx:337-340`); `reinstate_certification` exists (`compliance.ts:1036`) as a specialist action (`action-catalog.ts:1585-1601`), with no panel, cause or recovery checklist |
| Ineligible processor or withheld premium explained | no | partial | no | `premiumWithheldReason` appears only after settlement (`certifications.ts:1163-1170`; `registry-livestock-sales.ts:1630-1639`); a non-processor outlet is silent because the reason stays null (`certifications.ts:1055-1057`) |
| Duplicate application guard | partial | partial | no | The engine returns `ALREADY_ENROLLED` with the existing id (`certification.ts:120-134`); the apply control is neither disabled nor linked (`certification-desk.tsx:483-488`) |
| AI evidence beside each call | no | no | no | Trace renders tool label, name and rejected code only (`decision-trace-panel.tsx:273-292`): no arguments, results or standing deltas |

## Gaps

- Placement: the only welfare card lives in the Certification desk inside the Office dialog (`certification-desk.tsx:578`; `office-dialog.tsx:242`); the herd page has no welfare tab (`herd-plan.ts:916-930`), and no Guided Farm plan-queue or suggestion card mentions welfare (`suggestions.ts`, `plan-tray.tsx` have no welfare match).
- Published data is dropped in the client: the herd row carries `premiumMultiplier` (`observe-views.ts:912`) but `WelfareHerdRow` and its parser omit it (`certification-desk.tsx:186-193`, `229-249`); `welfareReadout` parses `eligible` (`herd-plan.ts:1575`, `1592`) and nothing renders it.
- The fee is shown as a rate only (`certification-desk.tsx:307-311`), while the charge is `fee_cents_per_acre × acres` (`certifications.ts:843-849`); the application still demands acres/field (`program-application-wizard.tsx:174-218`) and rejects a zero-acre farm before the herd check (`certification.ts:135-156` vs `certifications.ts:449-460`).
- Processor outlets are a static name list with no standing, product acceptance or history (`observe-views.ts:934-937`), and `send_to_processing` always uses `processors[0]` (`markets.ts:1399`) even though the card names both.
- Standing causes are invisible on the dashboard: only the latest cause is stored (`reputation.ts:322-352`) and the projection drops it (`observe-views.ts:1449-1466`); no bounded change history exists, so "recent changes with dates" needs new state.
- Logging a welfare record does not move processor standing: `recordWelfareReputation` runs only on processor delivery (`markets.ts:1920-1924`; `reputation.ts:438-456`), so the prompt's record → standing loop is not implemented.
- Sale preview has no welfare line or reason row; alternate milk outlets are a raw `outlet` argument (`registry-livestock-sales.ts:925-940`) with no picker, and the UI never names the lost premium.
- Audit surface is thin: the seeded schedule exists only in `get_certifications` (`certification.ts:476-481`), reinstatement days only in the reinstate tool (`compliance.ts:1079`, `1173`), and the card shows a status string and a 20% badge.
- Auction and cull paths diverge: live-head auction pays the score multiplier but not the badge (`registry-livestock-depth.ts:410-413`), while processor delivery pays both (`markets.ts:1804-1842`).
- The Market credentials readout still prints welfare's grain `crop_ids` (`observe-views.ts:1348`; `market-desk.tsx:939`), reinforcing the organic-style misconception the prompt wants removed.

## Proposed UX

- **Herd page → Welfare tab:** score dial with text band, "meets welfare standard: yes/no", the sale multiplier (`×1.06 at the processor`), component rows (space, housing, health, bedding, SCC, care, procedures, facilities), issues, and a certification chip (status, records n/m, audit chance) linking to the desk.
- **Guided Farm "Livestock welfare" card** in the herd view and plan queue: one next action (apply, log record, sell), one sentence "herds → processor → premium", and the standing meter with its last dated cause.
- **Welfare certification card upgrade:** status, total fee (acres × rate), 8% premium, 20% audit, activation sentence, covered products with human labels, processors with standing and accepted products, records list, herd panel with each herd's multiplier, and an Apply button disabled when enrolled with a link to the existing application.
- **Application flow:** herd-first rather than field/acres-first, previewing fee, record requirement, audit chance, activation sentence and duplicate check before commit.
- **Records drawer:** welfare records grouped by day and kind with the linked herd procedure as evidence, a completeness chip, and "Add record" prefilled with herd and kind.
- **Processor relationship panel:** processor name, band, score, last change with cause and date, a "what moves it" list and a bounded recent-change history.
- **Sale preview:** separate `Welfare score ×1.06` and `Welfare certification +8%` lines, a processor standing note, a reason row when the badge line is absent, an eligible-processor list, and a milk-outlet select that states whether the premium pays.
- **Audit and reinstatement panel:** audit chance and window, last result, suspension reason, days to reinstatement, recovery checklist and a Reinstate button.
- **AI cockpit annotations:** each welfare call as a chip with herd, score delta, standing delta and premium applied/withheld, linked to the transcript entry.

## Data and server needs

- Extend `WelfareCertificationObservation` (`observe.ts:2371-2399`) with applicationId, acres, totalFeeCents, suspension/reinstatement day and days remaining, audit schedule and last result, records[], per-herd multiplier and herd display name, processor standing and accepted product ids, and product labels.
- Project `lastReason`, `lastUpdateYearIndex` and `lastUpdateDay` (`community-state.ts:36-44`) in `buyerStanding` (`observe-views.ts:1449-1466`), or add a bounded standing-change log if the history panel is required.
- Publish the sale-preview fields the engine already computes - `certificationPremiumPct`, `premiumWithheldReason`, outlet eligibility, score multiplier - in the preview result, not only after settlement (`registry-livestock-sales.ts:1626-1640`).
- Add the milk outlet enum to the `sell_product` form options and a processor argument to `send_to_processing` (`markets.ts:1399`).
- Stop publishing welfare `crop_ids` in the credentials slice; publish `productIds`, `eligibleProducts` and `activationNote` instead (`observe-views.ts:1348`; `certification.ts:420-423`).
- Give `reinstate_certification` a first-class action definition with an application target and a fee/effect preview (`compliance.ts:1036`; `action-catalog.ts:1585-1601`).
- Feed welfare duties into Guided Farm suggestions (`suggestions.ts`) so the plan queue can carry a record or audit reminder.

## Accessibility

- The herd score meter already has an `aria-label` with herd and score (`certification-desk.tsx:386-391`); keep the band text adjacent so colour is never the only channel.
- Product ids are raw tokens such as `graded-carcass` (`certification-desk.tsx:342-346`); render human labels and keep the id in a title or definition list.
- Herd selection is a plain select labelled by id (`entity-options.ts:16-27`, `47-48`), not a searchable picker with species and head; the application wizard should not be the only herd entry.
- Fee and premium use tabular figures with units (`money(...)/acre`, `%`), but the total fee must also be shown as money, not just a rate.
- Reduced motion is global (`global.css:216-235`) and the meter transition is a CSS transition (`progress.tsx:47`), so the score text remains the non-motion channel.
- When audit and suspension are added, make the banner an `aria-live` region and restore focus to the triggering record after the drawer closes.

## Player mental model and learnability

- **Prerequisites:** the student knows herds are sold to processors and that how animals are treated changes a buyer's trust and the price.
- **Likely misconception:** welfare is an organic-style field and grain certification. The catalog row still carries grain `crop_ids` (`certifications.json:71`) and the Market credentials readout prints them (`observe-views.ts:1348`; `market-desk.tsx:939`), so the card must lead with herds and processors.
- **First success:** open a herd, read its welfare band and `×` multiplier, file one herd-backed record, then see the badge line at a processor sale. Today standing does not move on a record, so the first success must be the sale line.
- **Teaching order:** herd welfare score → certification status and records → processor standing → the premium at a processor sale → the audit.
- **Safe practice:** the welfare report and card are read-only; the sale preview should be the rehearsal before any application or delivery.

## Usability risks

- **Expecting 8% in-year or on every outlet** - prevention: activation sentence plus outlet eligibility in the preview; recovery: a reason row naming the outlet and listing eligible processors.
- **Confusing the two premiums** - prevention: separately labelled `Welfare score ×1.06` and `Welfare certification +8%` lines; recovery: each ticket line names its source.
- **Selling milk to an alternate outlet and silently losing the premium** - prevention: the outlet select states "no welfare premium"; recovery: the result names the outlet and the forgone premium.
- **Unexplained standing change** - prevention: every change row carries cause and date; recovery: the relationship panel keeps the recent history.
- **Duplicate application** - prevention: Apply is disabled once a status exists; recovery: a link to the existing application, never a second charge.

## Emotional experience and pacing

- **Before:** pride in how the animals are kept.
- **During:** diligence - records, audits, keeping the processor relationship healthy.
- **After:** recognition when the premium applies, or clarity when it cannot yet.
- **Peak and ending:** the first premium livestock sale is the peak; the standing review is the ending. Remove defensiveness - welfare should feel earned, not arbitrary.

## Juice and feedback moments

- **Standing up** (level 2): the meter nudges up a band with a dated cause line; reduced motion: instant band; sound: none.
- **Premium sale** (level 2): the sale preview adds the welfare premium as its own line; reduced motion: final figures; sound: none.
- **Audit result** (level 1): a persistent, reviewable banner in the certification desk and event rail; reduced motion: same; sound: none.

## Open questions

- Does processor standing feel like a relationship or another bar, given there are only two processors and the delivery path uses one?
- Is the carryover-only premium honest enough to keep students engaged when a run cannot realise it?
- Which welfare record kinds are meaningful to a student without a real animal in front of them?

## Acceptance criteria

- [ ] A student understands that welfare certification is tied to herds and processors, not fields and grain buyers.
- [ ] Processor standing is visible and every change is explained with a cause and date.
- [ ] The premium is shown only on eligible outlets with complete records, and an absent premium has a reason.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable, with a reinstatement path.
- [ ] Duplicate applications never charge twice and link to the existing status.
- [ ] The full timeline is inspectable after the run.
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- A standing-change history (only the latest cause is stored) and any rule that welfare records move standing are state/core decisions; the UI can show only the last change until then.
- Auction premium parity and processor selection for deliveries are core sale-path work (`registry-livestock-depth.ts:410-413`; `markets.ts:1399`).
- Transition-year accounting that can make the premium unreachable in a fresh run is core-owned; the UI must disclose it, not hide it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - Placement: the only welfare card lives in the Certification desk inside the Office dialog (`certification-desk.tsx:578`; `office-dialog.tsx:242`); the herd page has no welfare tab (`herd-plan.ts:916-930`), and no Guided Farm plan-queue or suggestion card mentions welfare (`suggestions.ts`, `plan-tray.tsx` have no welfare match). - _likely addressed - verify_ (wave: "certification/program matching")
  - Published data is dropped in the client: the herd row carries `premiumMultiplier` (`observe-views.ts:912`) but `WelfareHerdRow` and its parser omit it (`certification-desk.tsx:186-193`, `229-249`); `welfareReadout` parses `eligible` (`herd-plan.ts:1575`, `1592`) and nothing renders it. - _likely addressed - verify_ (wave: "certification/program matching")
  - The fee is shown as a rate only (`certification-desk.tsx:307-311`), while the charge is `fee_cents_per_acre × acres` (`certifications.ts:843-849`); the application still demands acres/field (`program-application-wizard.tsx:174-218`) and rejects a zero-acre farm before the herd check (`certification.ts:135-156` vs `certifications.ts:449-460`). - _likely addressed - verify_ (wave: "certification/program matching")
  - Processor outlets are a static name list with no standing, product acceptance or history (`observe-views.ts:934-937`), and `send_to_processing` always uses `processors[0]` (`markets.ts:1399`) even though the card names both. - still open
  - Standing causes are invisible on the dashboard: only the latest cause is stored (`reputation.ts:322-352`) and the projection drops it (`observe-views.ts:1449-1466`); no bounded change history exists, so "recent changes with dates" needs new state. - still open
  - Logging a welfare record does not move processor standing: `recordWelfareReputation` runs only on processor delivery (`markets.ts:1920-1924`; `reputation.ts:438-456`), so the prompt's record → standing loop is not implemented. - still open
  - Sale preview has no welfare line or reason row; alternate milk outlets are a raw `outlet` argument (`registry-livestock-sales.ts:925-940`) with no picker, and the UI never names the lost premium. - still open
  - Audit surface is thin: the seeded schedule exists only in `get_certifications` (`certification.ts:476-481`), reinstatement days only in the reinstate tool (`compliance.ts:1079`, `1173`), and the card shows a status string and a 20% badge. - _likely addressed - verify_ (wave: "certification/program matching")
  - Auction and cull paths diverge: live-head auction pays the score multiplier but not the badge (`registry-livestock-depth.ts:410-413`), while processor delivery pays both (`markets.ts:1804-1842`). - still open
  - The Market credentials readout still prints welfare's grain `crop_ids` (`observe-views.ts:1348`; `market-desk.tsx:939`), reinforcing the organic-style misconception the prompt wants removed. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
