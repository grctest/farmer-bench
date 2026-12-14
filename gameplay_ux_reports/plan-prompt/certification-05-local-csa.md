# Local CSA certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-05-local-csa.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine already restricts the local CSA premium to outlets that require it - `food_hub` is the only one - but no screen shows a buyer directory with requirement badges, a local CSA card or the premium/withheld reason at sale, and the channel is chosen by typing an id into a text field.

## What the prompt asks for

- Present local CSA as a 12% premium that applies only at outlets requiring certification, and make that restriction the central lesson rather than a footnote.
- Make the buyer directory the heart of the feature: each outlet shows whether it requires certification, which one, and what premium it pays.
- Let the player enrol, keep records, pass audit, and see the premium on eligible sales only.
- Prevent the classic misunderstanding: "I have the badge, so every buyer pays more."
- Keep status, records, audit, suspension and eligibility visible and recoverable.
- Guided Farm: a "Sell local" card when the market first opens, a buyer-match step explaining requiring outlets, and a records reminder.
- Manual: Records → Certifications → Local CSA, Market → Buyers directory with requirement badges, More Tools entries, and the sale screen.
- AI cockpit: the model's buyer choices, premium claims and records in the run timeline.
- A missing premium is always explained - a sale to a non-requiring buyer teaches rather than feels like a cheat.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer directory with requirement badges | no | no | no | `BuyerBoard` lists counterparty standing, not channels (`market-depth.tsx:252-321`); `get_market_channels` publishes `requires_certification`, `gateSatisfied` and capacity (`quotes.ts:280-360`) but is not in the action catalog |
| Local CSA card with premium, fee, records | no | no | no | Applications flatten to kind `application` (`records.ts:64-76`) and are filtered out of the Certification desk (`certification-desk.tsx:14-16,126-128`); `local_csa` is 0-transition, 12%, 800¢/acre, 1 record (`certifications.json:89-111`) |
| Choose an outlet by name, not id | no | no | no | `channel_id` is a free-text input: `sell-direct` declares it as an extra (`action-catalog.ts:568-571`) and `entity-options.ts` has no channel entity (`entity-options.ts:36-46,60-103`) |
| Sale preview shows premium only when required | partial | partial | no | The channel step lists three tool-level actions, not outlets (`grain-sale-wizard.tsx:11,35-38`), and the estimate ignores channel and certification (`sale-estimate.ts:15-52`) |
| Explain a missed premium on a non-requiring buyer | no | no | no | No reason row exists; the engine's `premiumWithheldReason` is returned in sale data (`market-channels.ts:1350-1365`) but never rendered |
| Unknown outlet requirement is neutral, never optimistic | partial | partial | no | The engine treats an unknown outlet as not matching (`certifications.ts:523-531,1004-1016`); the UI gives no explanation |
| Apply with the outlet-restriction sentence | partial | partial | partial | Generic `ProgramApplicationWizard` (`program-application-wizard.tsx:56-90`); no premium or requirement text |
| Record logging and completeness | partial | partial | no | `log_certification_record` exists (`certification.ts:256-389`); the UI shows only `recordCount`, not the filed records |
| Audit, suspension and reinstatement | partial | partial | no | Expiry/reinstatement deadlines (`observe-alerts.ts:680-700`); `AuditSection` is field-driven (`programs-desk.tsx:266-380`) |
| Duplicate application guard | no | partial | no | Engine returns `ALREADY_ENROLLED` with an application id (`certification.ts:123-135`); the UI does not disable Apply or link to it |
| Guided "Sell local" card and buyer-match step | no | - | - | No certification suggestion exists in `suggestions.ts:100-111` and no certification action hint in `hints.ts:3-33` |
| AI premium claim beside the buyer requirement | no | no | partial | Timeline is filtered log text (`AIScreen.tsx:170-208`); trace shows tool names only (`decision-trace-panel.tsx:98-130`) |

## Gaps

- There is no buyer directory. The one place where `requires_certification`, `gateSatisfied` and remaining capacity are computed (`quotes.ts:280-360`) is not reachable from any catalog action.
- The sale wizard's "Channel" step lists `sell_spot` / `sell_direct` / `sell_product`, not outlets, and the estimate is identical for every choice because it is computed from the lot alone (`grain-sale-wizard.tsx:34-46`, `sale-estimate.ts:15-52`).
- The player must type `channel_id` from memory; no picker, no autocomplete, no requirement badge (`action-catalog.ts:568-571`).
- The premium is invisible before and after the sale: no line, no withheld reason, no missed-premium lesson, even though the engine returns `certificationPremiumPct` and `premiumWithheldReason` (`market-channels.ts:1350-1365`).
- No local CSA card, no application entry from the catalog, no records drawer.
- Two premium rules that change the money are unstated: only the highest certification applies (max, not sum) and the rate is prorated by enrolled acres ÷ sale units (`certifications.ts:234-278`).
- No suspension banner; `reinstate_certification` has no catalog action (`compliance.ts:1036`).
- The "unknown outlet requirement = not eligible" behaviour is correct but silent.

## Proposed UX

- **Buyer directory** table in Market: Outlet, type, crops accepted, `Requires: Local CSA` badge (or "No certification required"), channel premium, certification premium it can pay, capacity left today, and a status chip "You qualify" / "Needs Local CSA" / "Not eligible". A filter "Pays local CSA premium" with a result count.
- **Local CSA card** in Office → Certification: badge, `12% premium · 800¢/acre · 1 record · 10% audit risk`, a status chip, and the sentence "This premium pays only at buyers that require certification."
- **Application dialog**: acres, fee total, record obligation, audit risk and the outlet-restriction sentence before confirmation; no second charge if an application exists.
- **Sale flow**: choose the outlet from the directory instead of typing an id; the preview shows `base → channel premium → local CSA +12% (only at requiring buyers) → net` and always names the outlet.
- **Missed-premium note**: when the player picks a non-requiring buyer while holding local CSA, show "You hold Local CSA; this buyer does not require certification, so its 12% does not apply" with a "Show eligible buyers" link.
- **Unknown requirement**: "This buyer's certification requirement could not be resolved, so no premium is assumed" - neutral, never optimistic.
- **Records drawer**: kind, day, field, evidence and complete/missing chip, with a prefilled add-record form.
- **Audit panel and suspension banner**: chance, yearly window, last result, reinstatement day, recovery checklist.
- **Guided "Sell local" card** when the market first opens, plus a buyer-match step that explains requiring outlets before any application.
- **AI cockpit**: each premium claim shown beside the buyer's declared requirement, as `sell_direct(food_hub) → requires local_csa: yes → premium 12%`, so a viewer can judge whether the model did the work.

## Data and server needs

- `TurnContext.marketChannels[]`: id, name, channelType, cropIds, pricePremiumPct, requiresCertification, gateSatisfied, certificationPremiumPct, dailyCapacity, remainingCapacity, saleUnit, labourMinutesPerUnit.
- `TurnContext.certificationPrograms[]` and `certificationApplications[]` with status, premiumPct, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, recordsComplete and suspendedUntil.
- `TurnContext.certificationRecords[]` linked to their application.
- Sale preview fields for the certificate premium, proration basis and withheld reason; the sale tool already returns them (`market-channels.ts:1350-1365`).
- Buyer-standing rows keep their `lastReason` and `lastUpdateDay` (`community-state.ts:37-44`) so a relationship change can be explained.
- Publish only requirement, capacity and past results; never the audit seed or RNG state.

## Accessibility

- Buyer eligibility is text plus badge, never colour alone; the directory is a keyboard-navigable table with sortable headers.
- Premiums are separate lines with units and tabular figures (`+12%`, `¢/bu`), and the net stays last.
- Filters have visible labels and result counts.
- Audit deadlines appear in the event rail and can be revisited.
- Reduced motion removes card transitions only (`juice.ts:12-22`, `global.css:216-230`).

## Player mental model and learnability

- **Prerequisites:** the student knows different buyers can offer different prices and that some buyers have requirements.
- **Likely misconception:** having the badge raises every price. The 12% applies only at outlets that require certification, so the directory and the sale preview must make the restriction the central lesson.
- **First success:** apply, browse buyers filtered by "requires certification", and see the 12% line on an eligible sale preview.
- **Teaching order:** the buyer directory and its badges → the local CSA card → application and records → the audit → reading the premium per buyer at sale.
- **Safe practice:** it appears when the player first sells to a local buyer, the buyer-match step explains requiring outlets before applying, and the preview updates without committing.

## Usability risks

- **Assuming every buyer pays the premium** - prevention: each buyer row shows its requirement badge and the preview explains when the premium is absent; recovery: the filter lists eligible buyers.
- **Selling to a non-requiring buyer by mistake** - prevention: the preview shows the missed premium explicitly; recovery: the buyer list re-sorts by eligibility.
- **Unknown outlet requirement** - prevention: shown as "not eligible" with a neutral explanation, never an optimistic premium; recovery: the reason is one click away.
- **Trust risk: expecting 12% on the whole sale** - prevention: the preview shows the prorated rate and the acreage cap, and that only the best certification applies; recovery: the ticket itemizes the applied percentage.

## Emotional experience and pacing

- **Before:** community identity - "I sell close to home."
- **During:** learning the buyer landscape like a local farmer.
- **After:** a fair premium when the outlet requires it, and a lesson when it does not.
- **Peak and ending:** the first eligible premium sale is the peak; the buyer directory review is the ending. Remove the feeling of being cheated - a missing premium is always explained.

## Juice and feedback moments

- **Buyer directory reveal** (level 1): requirement badges populate the rows with a filter count; reduced motion: same table; sound: none.
- **Premium sale** (level 2): the local CSA line appears under the base price only for a requiring buyer; reduced motion: final figures; sound: none.
- **Application confirmed** (level 1): dated status appears with a buyer list sorted by eligibility; reduced motion: instant list; sound: none.

## Open questions

- Do students read buyer badges before or only after a missed premium?
- Is the 12% premium enough to justify the records and audit burden?
- Should the directory highlight buyers the player has never used?

## Acceptance criteria

- [ ] A student can identify which buyers require certification and pay the local CSA premium.
- [ ] The 12% premium appears only on eligible sales, with a reason when it does not.
- [ ] The fee and obligations are shown before applying.
- [ ] Records with evidence gate the premium and explain what is missing.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] An unknown outlet requirement is treated as not eligible, never optimistically.
- [ ] Duplicate applications never charge twice.
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- Outlet requirement resolution and premium settlement are core/catalog-owned; the UI must display the actual outcome, including an unresolvable outlet requirement (`certifications.ts:978-1142`, `markets.json:151-178`).
- Audit draws and transition accounting are engine-owned; the UI reads chance, window and past results.
- Whether multiple certification premiums stack is a scoring rule; the UI must show the engine's chosen rate rather than adding them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - There is no buyer directory. The one place where `requires_certification`, `gateSatisfied` and remaining capacity are computed (`quotes.ts:280-360`) is not reachable from any catalog action. - _likely addressed - verify_ (wave: "certification/program matching")
  - The sale wizard's "Channel" step lists `sell_spot` / `sell_direct` / `sell_product`, not outlets, and the estimate is identical for every choice because it is computed from the lot alone (`grain-sale-wizard.tsx:34-46`, `sale-estimate.ts:15-52`). - still open
  - The player must type `channel_id` from memory; no picker, no autocomplete, no requirement badge (`action-catalog.ts:568-571`). - still open
  - The premium is invisible before and after the sale: no line, no withheld reason, no missed-premium lesson, even though the engine returns `certificationPremiumPct` and `premiumWithheldReason` (`market-channels.ts:1350-1365`). - _likely addressed - verify_ (wave: "certification/program matching")
  - No local CSA card, no application entry from the catalog, no records drawer. - still open
  - Two premium rules that change the money are unstated: only the highest certification applies (max, not sum) and the rate is prorated by enrolled acres ÷ sale units (`certifications.ts:234-278`). - _likely addressed - verify_ (wave: "certification/program matching")
  - No suspension banner; `reinstate_certification` has no catalog action (`compliance.ts:1036`). - _likely addressed - verify_ (wave: "certification/program matching")
  - The "unknown outlet requirement = not eligible" behaviour is correct but silent. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
