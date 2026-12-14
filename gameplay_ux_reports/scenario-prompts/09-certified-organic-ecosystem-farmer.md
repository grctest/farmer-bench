# Certified-organic + ecosystem-services farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Certification and Programs desks already turn certification records into financials, a timeline, a spot-check card, an audit-readiness card and a NAV delta, but the premium-at-sale line, the unified deadline wall, ecosystem clawback confirmation and the "unreachable this run" warning have no dedicated surface.

## What the prompt asks for

- One place to see transition days, reachability, record gaps, credit status, program conflicts and every deadline.
- Apply for a certification, understand transitional versus multi-year organic, pass the audit, and earn the premium it promises.
- Keep records: file practices, let completed work orders log themselves, and know which evidence an inspector accepts.
- Sell certified: the premium only for eligible crops with complete records, at every outlet.
- Earn ecosystem credits: enroll, verify, settle, and carry measurement uncertainty, permanence clawbacks and expiry.
- Use programs: grants, acreage reports, required documents, and no stacking of the same practice in two programs.
- Close the loop: reconcile fees, record labour, registry fees, premiums, credits, payments and clawbacks to cash and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Unified status wall (transition, gaps, conflicts, deadlines) | partial | partial | no | `certification-desk.tsx:14-40` hint groups; `programs-desk.tsx` record sections; no wall that joins them |
| Apply with fee and transition preview | partial | partial | partial | `ProgramApplicationWizard` (`program-application-wizard.tsx:61-68`) prefills a matching action; `apply_certification` is a registry tool (`action-catalog.ts:727-732`) |
| Unreachable-this-season warning before the fee | no | no | no | `certificationUnreachableThisRun` and `certificationDaysRemaining` exist (`certifications.ts:187,144`) but the credentials slice (`observe-views.ts:1283-1296`) carries no days remaining or reachability |
| Record ledger with source chips | partial | partial | partial | Records are generic `EntityRecordView` rows rendered by `record-page.tsx`; nothing distinguishes a human-filed entry from a machine-logged work order |
| Audit readiness and findings | partial | partial | no | `programs-desk.tsx:266-365` `AuditSection` from `certificationAudit` (`program-plan.ts:475`): status, records complete, expected/missing, premium %, fee/acre, audit due day |
| Sell certified with a premium line | no | partial | no | `grain-sale-wizard.tsx:76-82` renders `SettlementTicket` from `estimateSale` (`sale-estimate.ts:13`), which has base price and net quote only |
| Ecosystem enroll, verify, settle | partial | partial | no | `settle_ecosystem_credits` action (`action-catalog.ts:866-870`); `market-desk.tsx:731` renders the ecosystem slice as a raw `EngineSlice` |
| Clawback stated before cancelling | no | partial | no | `ecosystemPermanenceClawback` (`ecosystem-markets.ts:785`) and `ecosystemPendingClawbackCents` (`:844`) are engine truth; the cancel action is a plain dialog with no clawback summary |
| Stacking-conflict badge before the second application | no | partial | no | `ecosystemStackingConflict` (`ecosystem-markets.ts:288`) has no UI consumer |
| Program documents and filing | partial | partial | partial | `programs-desk.tsx` record sections plus registry tools for documents and reports |
| Season reconciliation to NAV | partial | partial | no | `programs-desk.tsx:367-400` `NavDeltaSection` from `navDelta` (`program-plan.ts:563`); `finance-desk.tsx` NAV is farm-wide, not per program |
| Premium or credit results in journal/inbox | partial | partial | partial | `journal-panel.tsx` Alerts/Deadlines tabs and the local journal; no premium or credit settlement entry linked to the program |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `src/_astro/src/components/game/grain-sale-wizard.tsx` has no certified-premium row: the ticket is `estimateSale(lot)` only, so the organic premium is never visible before selling.
- `src/_astro/src/components/game/certification-desk.tsx` never renders reachability or days remaining; the "Transition" hint group only reads whatever scalar fields happen to be on the record.
- There is no Deadline wall. `journal-panel.tsx:364` has a Deadlines tab (a flat list) and `programs-desk.tsx` counts them, but no unified row with due date, countdown, owner and enabling action.
- There is no ecosystem card or clawback dialog. `market-desk.tsx:731` shows ecosystem as an untyped `EngineSlice`, and the cancel action opens the generic form with no permanence-clawback statement.
- No stacking-conflict badge exists before the second program application, although `ecosystemStackingConflict` is implemented (`ecosystem-markets.ts:288`).
- Records carry no provenance chip: `record-page.tsx` prints scalar fields, and nothing separates a human-filed record from an auto-logged work order.
- `src/_astro/src/components/game/program-application-wizard.tsx:61-68` picks the first available action matching `/program|certif|applic|enroll|verify|audit/i`, which can be a grant or lease action rather than the certification action; its preview cannot name which fee will be charged, the expected premium or the audit date.
- `src/_astro/src/game/suggestions.ts:297-312` has only the generic "Review a deadline" card, and `buildObjectives` (`tutorial.ts:70-105`) has no compliance objective.
- `certificationOutletMatches` (`certifications.ts:523`) is not shown at any outlet, so a student cannot tell which sale channel a certification covers.
- `SalesDeskView.credentials` is typed `unknown` (`protocol.ts:807`) even though the engine publishes a rich slice (`observe.ts:2019-2040`).

## Proposed UX

- **Certification desk, restructured:** a top row of certification cards (status, transition countdown, "unreachable this run" flag with days remaining, audit date, premium %) followed by a records ledger and an audit card. Detail stays one layer down.
- **Unreachable banner:** when the remaining transition exceeds the run, the Apply button becomes "Plan for next season" with the reason and a next-season plan card; no fee is charged, and the card never pretends otherwise.
- **Records ledger:** entries by day with a source chip (You / Machine / Work order), category coverage bars, and the gap between completed work and filed evidence. A "File a record" composer picks actor, action, target and note.
- **Premium preview at sale:** the sale wizard's ticket gains a "Certified premium (organic, 9%)" line when the lot matches a certification outlet, and a reason when it does not ("records incomplete for this crop").
- **Ecosystem market cards:** annual versus seasonal, enrolled fields, verification state, estimate versus settled credit, clawback exposure and expiry. Cancel opens a dialog that states the clawback amount and offers Stay or Settle first.
- **Stacking badge:** the program card shows "Already enrolled in CRP on 40 acres" before the second application can be submitted.
- **Deadline wall:** one row per obligation with due date, countdown, owner and an enabling action that opens the right desk with the record preselected.
- **Reconciliation card:** fees, premiums, credits, payments and clawbacks by line, ending on NAV with an explicit "engine value" versus "derived" label per row.
- **Primary flow:** deadline wall -> missing record -> file it -> coverage rises -> apply (fee and transition previewed) -> audit window -> audit result -> sell a certified lot with the premium line -> enrol a credit -> verify -> settle -> reconciliation.

## Data and server needs

- Extend the `credentials` slice (`observe-views.ts:1283-1296`, typed at `observe.ts:2019-2040`) with `daysRemaining`, `unreachableThisRun` and `auditDueDay` per certification, and type it in `protocol.ts:807` instead of `unknown`.
- Add typed `CertificationDeskView` and `EcosystemDeskView` to `DeskViews` (`protocol.ts:931-965`) with transition, record counts, premium eligibility, estimated versus settled credit, clawback and expiry.
- Expose the stacking-conflict result from `ecosystemStackingConflict` on the program record or desk projection.
- Extend `PreviewResult.details` for certification applications and ecosystem enroll/cancel with fee, transition, expected premium, registry fee and clawback.
- Add provenance to record entries: a `source` field on `EntityRecordView` or a dedicated records-ledger projection.
- Carry the premium breakdown on the sale preview so the wizard never recomputes it from base price.
- Keep `redactSeeds`; certification ids, days and premium percentages are not seeds and must survive.

## Accessibility

- Deadline rows use text and dates ("Due in 3 days - audit window"), never colour alone; the countdown is part of the row's accessible name.
- Money and percentages carry units and tabular figures; estimates are visually distinct from settled values with a text label, not just a tone.
- Long regulation text collapses behind a plain-language summary with an expandable source.
- Tables are keyboard-sortable and the whole flow works without a pointer; `useFocusTrap` already covers the office and action dialogs.
- Reduced motion removes coverage count-ups; the final coverage and payment values are always shown (`juice.ts:8-14`).
- 8th-grade copy; "transition", "premium", "permanence" and "clawback" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows rules exist, records matter, and a certificate is not the same as a cheque.
- **Likely misconception:** certification is a one-time badge and credits are free money. The desk must show the transition clock, audit, verification and clawback as one continuous chain.
- **First success:** filing the first complete record set and watching coverage rise.
- **Teaching order:** read the deadline wall -> file records -> apply for certification -> sell a certified lot -> enrol a credit -> close a program document.
- **Safe practice:** practice mode; applications are previewed and can be withdrawn before submission; no clawback is charged without a confirmation that states it.

## Usability risks

- **The premium is expected this year but the transition needs years** - prevention: "unreachable this run" with days remaining before the fee; recovery: a next-season plan card.
- **A machine-filed record is trusted as inspector evidence** - prevention: every entry carries a source chip; recovery: file the human entry the inspector wants.
- **A clawback is discovered after leaving a market** - prevention: the cancel dialog states the amount; recovery: stay or settle first.
- **A stacking conflict is found only at payment** - prevention: the program card shows the conflict before applying; recovery: close or switch the conflicting program.
- **Trust risk: an estimate is read as a settled credit** - prevention: estimates are labelled and visually distinct; recovery: the settlement line shows the final number.

## Emotional experience and pacing

- **Before:** dutiful attention - the season opens with requirements, not rewards.
- **During:** the careful satisfaction of assembling evidence and watching a checklist close.
- **After:** relief at a clean audit; resolve at a finding.
- **Peak and ending:** the peak is the premium or credit posting after an audit; the ending is the clean audit summary. Remove bureaucratic fog: every requirement must resolve to one plain next action.

## Juice and feedback moments

- **Coverage meter fills** (level 2): the meter steps to the new value and the gap row closes; reduced motion: final value; sound: none.
- **Audit passes** (level 3): the audit card settles on "Passed" and the premium badge appears on the certification card; reduced motion: static result; sound: one warm tone, opt-in.
- **Premium posts** (level 2): the sale ticket shows the certified premium as its own line and the net settles; reduced motion: final ticket; sound: a soft chime, opt-in.
- **Credit settles** (level 2): the estimated credit becomes settled and NAV moves once; reduced motion: final numbers; sound: one neutral tick, opt-in.

## Open questions

- How much regulation text should a student ever see, and when should it be summarised versus quoted?
- Should the audit feel like a test or like a checkup with a helpful inspector?
- How do we teach a multi-year transition in a single-season game without making certification feel pointless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A certification that cannot finish this season is shown as unreachable with days remaining, before any fee is paid.
- [ ] Every record entry shows whether it was filed by the player or automatically.
- [ ] The certified premium appears only on eligible lots with complete records, at every outlet.
- [ ] Cancelling an ecosystem enrollment states the clawback before confirmation.
- [ ] A stacking conflict is visible before applying to the second program.
- [ ] The season reconciliation ties fees, premiums, credits, payments and clawbacks to cash and NAV.

## Core dependencies (out of scope)

- Certification transition lengths, audit timing, premium eligibility and suspension are engine and catalog truth (`certifications.ts`); the UI displays them.
- Ecosystem verification, measurement uncertainty, permanence clawback and expiry are engine rules (`ecosystem-markets.ts`).
- Program eligibility, stacking conflicts, payment days and rental terms are engine/Night settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/grain-sale-wizard.tsx` has no certified-premium row: the ticket is `estimateSale(lot)` only, so the organic premium is never visible before selling.
  - `src/_astro/src/components/game/certification-desk.tsx` never renders reachability or days remaining; the "Transition" hint group only reads whatever scalar fields happen to be on the record.
  - There is no Deadline wall. `journal-panel.tsx:364` has a Deadlines tab (a flat list) and `programs-desk.tsx` counts them, but no unified row with due date, countdown, owner and enabling action.
  - There is no ecosystem card or clawback dialog. `market-desk.tsx:731` shows ecosystem as an untyped `EngineSlice`, and the cancel action opens the generic form with no permanence-clawback statement.
  - No stacking-conflict badge exists before the second program application, although `ecosystemStackingConflict` is implemented (`ecosystem-markets.ts:288`).
  - Records carry no provenance chip: `record-page.tsx` prints scalar fields, and nothing separates a human-filed record from an auto-logged work order.
  - `src/_astro/src/components/game/program-application-wizard.tsx:61-68` picks the first available action matching `/program|certif|applic|enroll|verify|audit/i`, which can be a grant or lease action rather than the certification action; its preview cannot name which fee will be charged, the expected premium or the audit date.
  - `src/_astro/src/game/suggestions.ts:297-312` has only the generic "Review a deadline" card, and `buildObjectives` (`tutorial.ts:70-105`) has no compliance objective.
  - `certificationOutletMatches` (`certifications.ts:523`) is not shown at any outlet, so a student cannot tell which sale channel a certification covers.
  - `SalesDeskView.credentials` is typed `unknown` (`protocol.ts:807`) even though the engine publishes a rich slice (`observe.ts:2019-2040`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
