# Welfare certified - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-03-welfare-certified.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work: the welfare index and its score-driven sale multiplier already exist, but the welfare certification's own 8% premium is resolved against grain crop ids, so a livestock product sale can never pay it, and no dashboard surface presents a welfare certification card, a herd welfare panel or a processor relationship.

## What the prompt asks for

- Present welfare certification as animal-welfare status tied to processor reputation: a premium on eligible livestock outlets, herd requirements, records and audit.
- Keep the livestock context concrete - herds not fields, processors not grain buyers, welfare scores and standing not acreage.
- Show processor standing as a living meter that moves when welfare reputation is recorded, so care and market access feel linked.
- Be honest about timing: if a one-year transition means no in-year activation, say "available next season / carryover only" rather than promising a payoff.
- Keep records, audit, suspension and premium eligibility visible and recoverable.
- Guided Farm: a "Livestock welfare" card in herd view and plan queue, a processor-relationship card, a herd certification checklist.
- Manual: Records → Certifications → Welfare, herd detail → Welfare tab, More Tools certification and record tools, livestock sale with processor selection.
- AI cockpit: herd welfare checks, record calls, processor sales and standing changes over the run.
- Failure is non-destructive: not eligible, premium not active, missing record, audit suspension, ineligible processor and duplicate application each explain the next step.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd welfare status with score and band | partial | partial | no | The herd observation publishes `welfare {score, band, premiumMultiplier, eligible}` (`observe-views.ts:3625-3652`), but the herd page has no welfare section (`herd-plan.ts:18-23,128-232`) and uses welfare only as a fallback condition band (`herd-plan.ts:486-520`) |
| Read the full welfare report | no | partial | no | `get_welfare_report` exists (`animal-care.ts:858-899`) but the Animals desk excludes it because its `TOOL` regex has no welfare term (`animals-desk.tsx:48,161-170`) |
| Processor standing meter with causes | partial | partial | no | `BuyerBoard` lists counterparties with band and multiplier (`market-depth.tsx:252-282`); `lastReason`/`lastUpdateDay` exist in state (`community-state.ts:37-44`) but are never shown |
| Welfare certification card and badge | no | no | no | Applications flatten to kind `application` (`records.ts:64-76`) and are filtered out of `CertificationDesk` (`certification-desk.tsx:14-16,126-128`) |
| Apply with fee and activation sentence | partial | partial | partial | Generic `ProgramApplicationWizard` (`program-application-wizard.tsx:56-90`); `welfare_certified` is 0-transition, 8%, 1,500¢/acre, 1 record (`certifications.json:63-75`) but none of that reaches the form |
| Herd-backed records and checklist | partial | partial | no | `log_certification_record` requires a real herd procedure as evidence (`certification.ts:256-389`, `certifications.ts:473-521`); the UI shows only `recordCount`, not the records |
| Premium at a livestock sale | no | no | no | The sale applies a welfare-score multiplier (`registry-livestock-sales.ts:1085`, `livestock-welfare.ts:77-90`), while the certification premium compares `productId` against grain `crop_ids` (`certifications.ts:195-203,978-1015`) |
| Honest activation timing | no | no | no | No transition or carryover sentence anywhere; reachability is only in `get_certifications` output (`certification.ts:391-500`) |
| Audit, suspension and reinstatement | partial | partial | no | Certification expiry/reinstatement deadlines (`observe-alerts.ts:680-700`); `AuditSection` is field-driven (`programs-desk.tsx:266-380`); `reinstate_certification` has no catalog action (`compliance.ts:1036`) |
| Ineligible processor explanation | no | no | no | Sale preview lists no outlet requirement or certification reason (`grain-sale-wizard.tsx:129-147`, `sale-estimate.ts:13-52`) |
| AI evidence beside each call | no | no | partial | Timeline is filtered log text (`AIScreen.tsx:170-208`); trace shows tool names only (`decision-trace-panel.tsx:98-130`) |

## Gaps

- The welfare certification is invisible in the desk that claims to host certifications: the application record is kind `application`, not `certif` (`certification-desk.tsx:14-16` vs `records.ts:64-76`).
- The herd page cannot answer "is this animal well cared for?" - the published welfare report (score, band, premium, issues, component scores) is not rendered, and the Animals desk hides the one tool that returns it (`animals-desk.tsx:48,161-170`).
- Processor standing is a flat buyer list; the cause of a change (`lastReason`) and its date are dropped before the client, so the "living meter" has no explanation.
- The premium the prompt promises from the badge cannot occur on a livestock sale: welfare certification covers corn, oats, barley, sorghum, alfalfa and cover mix (`certifications.json:63-75`), while the livestock sale passes a product id such as milk or beef (`registry-livestock-sales.ts:925-935`).
- Two premiums are conflated: the welfare score multiplier (up to 8% from the score itself, `livestock-welfare.ts:27-90`) and the certification premium (8%, unreachable on livestock). A player cannot tell which one paid.
- No activation or carryover sentence, although the prompt explicitly asks for one.
- No processor picker that shows eligibility, no suspension banner, and no duplicate-application guard in the UI.
- No Guided Farm welfare card and no welfare hint in the action dock.

## Proposed UX

- **Herd page → Welfare tab**: a score dial with the text band, "meets minimum standard: yes/no", the sale premium multiplier as an estimate (`×1.06 at the processor`), the issues list, and component bars for space, housing, health, bedding, SCC, care, procedures and facilities from the welfare report.
- **Processor relationship card** in the herd view and Market → Buyers: processor name, standing band, score, last change "day 42: +4 after a clean welfare record", and a short "what moves it" list (delivery on time, welfare records, complaints, defaults).
- **Welfare certification card** beside it: badge, `8% premium · 1,500¢/acre · 1 record · 20% audit risk`, a status chip, and one honest activation line - "certified on application; the premium pays only where the outlet accepts it" when transition is zero, or "carryover only: transition ends after this run" when it is not reachable.
- **Application dialog**: herd picker (ear tag / pen name, species, head), fee total, record requirement, audit risk and the activation sentence before the confirm button.
- **Records drawer**: welfare records by kind and day with the linked herd procedure as evidence, plus a completeness chip; "Add record" opens a herd-plus-kind form.
- **Sale preview**: separate lines `Welfare score ×1.06` and `Welfare certification +8%` (the second only when the engine actually applies it), with a reason row when the badge line is absent: "this outlet does not accept welfare certification".
- **Guided Farm "Livestock welfare" card** in the herd view and plan queue, whose first success is logging one record and watching the standing explain itself.
- **Audit panel**: chance, yearly window, last result, suspension state, reinstatement day and recovery checklist.
- **AI cockpit**: each welfare call as `get_welfare_report(herd H-2) → score 71 (+3), band good`, each record call with its evidence, and each processor sale with the multiplier that was applied.

## Data and server needs

- `TurnContext.herds[]` already carries welfare; add `welfareIssues[]` and component scores (the report exists at `animal-care.ts:858-899`) rather than re-deriving them client-side.
- `TurnContext.processors[]`: counterparty id, name, standing score, band, price multiplier, `lastReason`, `lastUpdateDay`, and the crops or products accepted.
- `TurnContext.welfareCertification`: definition (premiumPct, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, transitionYears, reachableThisRun) plus the enrolled application and its records.
- Livestock sale preview fields: `welfareScore`, `welfareMultiplier`, `certificationPremiumPct`, `certificationApplied` and `certificationWithheldReason` - today only the first two are computed.
- A processor-eligibility list for the sale screen, read from the same certification authority as the sale path (`certifications.ts:978-1015`), never guessed in the client.

## Accessibility

- The standing meter carries its numeric score and text band; colour is a supplement, not the only encoding.
- Herd selection is a searchable picker with ear tags and pen names, not raw ids (`herdChoices` in `entity-choices.ts`).
- Welfare components are a description list with units (%) and the issues list is plain text.
- Fee and premium figures are tabular with units (`¢/acre`, `%`); the multiplier is written `×1.06`, not a bare number.
- Audit deadlines stay in the event rail and are reviewable after the fact.
- Reduced motion removes only meter transitions (`juice.ts:12-22`, `global.css:216-230`).

## Player mental model and learnability

- **Prerequisites:** the student knows herds are sold to processors and that how animals are treated affects a buyer's trust.
- **Likely misconception:** welfare certification works like organic - fields, grain buyers and acreage. The herd card must frame herds, welfare scores and processor standing instead.
- **First success:** log one welfare record backed by a real herd procedure and see the processor standing change with a dated cause.
- **Teaching order:** herd welfare score → processor standing → application and records → audit → the premium at a livestock sale.
- **Safe practice:** the welfare report is read-only, the sale preview is an estimate, and the card explains the herd-to-processor link before any application.

## Usability risks

- **Expecting the badge premium in-year** - prevention: the activation sentence appears in the application dialog; recovery: the timeline shows when it can activate.
- **Selling to an ineligible processor** - prevention: the sale preview shows the badge line only when applied; recovery: the reason row names the outlet and lists alternatives.
- **Unexplained standing change** - prevention: every change row carries its cause and date; recovery: the relationship card keeps the recent-change history.
- **Trust risk: confusing the score multiplier with the certification premium** - prevention: two separately labelled lines with their own sources; recovery: the ticket explains each multiplier.

## Emotional experience and pacing

- **Before:** pride in how the animals are kept.
- **During:** diligence - records, audits, keeping the processor relationship healthy.
- **After:** recognition when the premium applies, or clarity when it cannot yet.
- **Peak and ending:** the first premium livestock sale is the peak; the standing review is the ending. Remove defensiveness - welfare should feel earned, not arbitrary.

## Juice and feedback moments

- **Standing up** (level 2): the meter nudges up a band with a dated cause line; reduced motion: instant band; sound: none.
- **Premium sale** (level 2): the sale preview adds the welfare premium as its own line; reduced motion: final figures; sound: none.
- **Audit result** (level 1): a persistent, reviewable banner; reduced motion: same; sound: none.

## Open questions

- Does processor standing feel like a relationship or another bar?
- Is a carryover-only premium honest enough to keep students engaged?
- Which welfare record kinds are meaningful to a student without a real animal in front of them?

## Acceptance criteria

- [ ] A student understands that welfare certification is tied to herds and processors, not fields and grain buyers.
- [ ] Processor standing is visible and every change is explained.
- [ ] The premium is shown only on eligible outlets with complete records.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] Duplicate applications never charge twice.
- [ ] The full timeline is inspectable after the run.
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- Mapping welfare certification to livestock products and processor outlets is core/catalog work: `crop_ids` today are grain ids (`certifications.json:63-75`), so the badge premium never reaches a livestock sale.
- Processor welfare scoring and premium settlement are core-owned; the UI reads and explains them (`livestock-welfare.ts:77-90`, `livestock-processing.ts:1014-1138`).
- Transition-year accounting that can make a premium unreachable in a fresh run is core-owned; the UI discloses it rather than hiding it.
