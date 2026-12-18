# Local CSA certification - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/certification-05-local-csa.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - Local CSA exists as a catalog program with its 12% premium, 800¢/acre fee, one-record requirement and 10% audit chance (certifications.json:100-122), and the engine correctly gates the premium on the buyer's `requires_certification` declaration and reports the withheld reason in the sale result (certifications.ts:583,1039-1222; market-channels.ts:1353-1364). But the client never shows which buyer requires the certification: the buyer board renders standing only (market-depth.tsx:471-521,523-591), no `_astro` file reads `requires_certification` or the `gateSatisfied` flag that `get_market_channels` already publishes (quotes.ts:331-354), and there is no CSA card, records drawer or audit panel. The premium is therefore learned only after a sale, which is exactly the "I have the badge" mistake the prompt wants to prevent. This run adds a sharp naming trap: the channel called "Direct / CSA share" pays a 22% premium and does *not* require the CSA certificate, while the "Regional food hub" pays 8% and does require it (markets.json:76-99,150-177) - and no surface explains that. The credentials slice is also dumped as a dotted-path readout on the Market desk (market-desk.tsx:1328; market-depth.tsx:1416-1471).

## What the prompt asks for

- Local CSA framed as a 12% premium that applies only at outlets that require certification, with that restriction as the central lesson rather than a footnote.
- The buyer directory as the heart of the feature: each outlet shows whether it requires certification, which one, and what premium it pays.
- Enrol, keep records, pass audit and see the premium on eligible sales only.
- Prevent the classic misunderstanding: "I have the badge, so every buyer pays more."
- Keep status, records, audit, suspension and eligibility visible and recoverable.
- Guided Farm: a "Sell local" card when the market first opens, a buyer-match step that explains requiring outlets, and a records reminder.
- Manual: Records -> Certifications -> Local CSA row; Market -> Buyers with requirement badges; More Tools entries; the sale screen.
- AI cockpit: buyer choices, premium claims and records in the run timeline.
- The buyer directory as the picker: every row a real option with channel, crops accepted and requirement badge; a labelled "Pays local CSA premium" filter with a result count; whole, bounded, prefilled acres; no typed buyer id or certification code.
- In-dialog receipts: Apply ends with fee once, dated status, records remaining and how many buyers currently require the certificate; the sale receipt keeps the premium line separate from the base price and repeats the buyer's requirement.
- The sale preview shows `base + 12% local CSA = final` for a requiring buyer, or the explicit no-premium line for one that does not, before commitment.
- An unknown outlet requirement is treated as not eligible with a neutral explanation, never an optimistic premium.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| CSA terms visible (12%, 800¢/ac, 1 record, 10% audit) | partial | partial | partial | catalog `certifications.json:100-122`; credentials table `certification-desk.tsx:921-1001`; slice `observe-views.ts:1622-1659` |
| Buyer directory with requirement badges | no | no | no | `requires_certification` is read by the engine `quotes.ts:331-354` but no client component renders it; buyer board `market-depth.tsx:471-521,523-591` shows standing only |
| "Pays local CSA premium" filter with count | no | no | no | no channel filter in `_astro`; `get_market_channels` is a raw tool `quotes.ts:280-359` |
| Outlet-restricted premium explained at apply | no | no | no | wizard/plan never mention outlet restriction `program-application-wizard.tsx:89-236`; `program-plan.ts:115-201` |
| Apply with fee and dated status | partial | partial | partial | curated action `action-catalog.ts:1128-1134`; fields `action-fields.ts:883-895`; engine `certification.ts:80-254` |
| Records with evidence | no | partial | partial | `log_certification_record` `certification.ts:264-388`; not curated; count only `certification-desk.tsx:977-981` |
| Audit window, result, suspension | partial | partial | no | audit cell `certification-desk.tsx:982-986`; seeded schedule `certification.ts:443-496`; reinstatement `observe-alerts.ts:772-781` |
| Premium only on requiring outlet | partial | partial | partial | gate `certifications.ts:307-315`, `:1114-1131`; food hub declares it `markets.json:171`; result only `market-channels.ts:1353-1364`, `markets-tool-sell-spot.ts:921-936` |
| Explicit no-premium line with reason | no | no | no | no preview surface; the withheld reason exists only in the result `certifications.ts:1182-1188` |
| Unknown outlet requirement treated as not eligible | partial | partial | no | engine treats an unresolved outlet as no match `certifications.ts:583`; no UI copy |
| Guided "Sell local" card / buyer-match step | no | no | no | `suggestions.ts` has no CSA entry; no buyer-match step |
| AI timeline of buyer choice and premium claim | no | no | partial | decision trace groups tool calls `decision-trace-panel.tsx:120-230`; no premium claim view |
| Apply receipt with buyer count | no | no | no | receipt stage exists `action-dialog.tsx:1043-1085`; no CSA-specific content |
| Duplicate application refused | partial | partial | partial | `ALREADY_ENROLLED` `certification.ts:130-136`; copy points to Programs `language.ts:102-105` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- (remains) The central lesson is invisible in the client. The catalog declares `requires_certification: "local_csa"` on the Regional food hub (`markets.json:171`), the engine gates the premium on it (`certifications.ts:307-315`), and `get_market_channels` publishes it with a live `certified` flag (`quotes.ts:331-354`), but no `_astro` component reads `requires_certification` or `gateSatisfied` - the buyer board (`market-depth.tsx:523-591`) shows standing, not requirements.
- (remains) No CSA card: the credentials table row is the only CSA surface (`certification-desk.tsx:961-995`), with no premium explanation, records, audit, buyer count or next action.
- (remains) No records drawer or audit panel; the one required record has no form and the audit exists only as a percentage cell.
- (remains) No pre-sale premium preview: the premium is applied inside the sale (`market-channels.ts:1243,1353-1364`) and the withheld reason is returned in the result (`certifications.ts:1182-1188`), so the player learns the restriction after committing - exactly the "I have the badge" mistake the prompt wants to prevent.
- (remains) Unknown requirement has no UI treatment; the engine's neutral no-match (`certifications.ts:583`) is never explained to the player.
- (remains) The duplicate message still points to the Programs desk (`language.ts:102-105`) although the CSA application lives in the Certification desk (`office-dialog.tsx:217-218,283`).
- (remains) No Guided "Sell local" card or buyer-match step; the "local and sustainable identity" path is not surfaced anywhere.
- (new) The buyer whose name says CSA does not require the CSA certificate: "Direct / CSA share" pays a 22% channel premium with no `requires_certification` (`markets.json:76-99`), while "Regional food hub" pays 8% and requires `local_csa` (`markets.json:150-177`). Nothing in the UI explains that the certificate's 12% stacks on the food hub, not on the CSA-named buyer, so the most natural assumption is the exact wrong one.
- (new) The terms only exist after enrolment: the credentials table is fed from applications (`observe-views.ts:1622-1659`), so before applying the desk says "No certification programs published for this session" (`certification-desk.tsx:924-928`) even though `get_certifications.availablePrograms` has every term (`certification.ts:409-422`).
- (new) The records cell reads `0/0` before certification because expected records are only computed once certified (`certifications.ts:337-352`; `certification-desk.tsx:977-981`).
- (new) The credentials slice is also rendered as a dotted-path readout on the Market desk (`market-desk.tsx:1328`; `market-depth.tsx:1416-1471,1478-1506`), so the same program data appears twice, once as a table and once as key paths.

## Proposed UX

- **Buyer directory** (Market desk): outlet rows with buyer name, channel type, crops accepted, a `Requires Local CSA` badge (or `No certification required`) and the premium it pays; a labelled toggle `Pays local CSA premium` with a live result count, and a `why` popover that explains a requirement in one sentence.
- **Local CSA card** in the Certification desk: badge, `12% premium · outlet-restricted`, `800¢/acre`, records `n of 1`, audit chance, status and one next action; a one-line sentence "Only buyers that require Local CSA pay the 12%; the badge alone does not raise every price" beside the premium.
- **Application dialog**: acres (whole, bounded, prefilled), `800¢/acre x N = total¢`, records required, audit chance, and the outlet-restriction sentence before the button.
- **Sale preview**: `Base price · Local CSA premium 12% · Final price` for a requiring buyer, or `This buyer does not require certification, so the local CSA premium does not apply` for one that does not; an unresolved requirement prints `Not eligible - requirement unknown` in neutral words with no premium line and a link to the buyer's rules.
- **Records drawer** with the kind, day, evidence and a completeness chip; `Add record` opens the curated record form.
- **Audit panel**: window, chance, last result, suspension and recovery.
- **Receipts**: Apply ends with fee once, dated status, records remaining and `N buyers currently require the certificate`; a sale receipt keeps the premium line separate from base price and repeats the buyer's requirement.
- **Primary flow:** open the market -> read the buyer badges and filter -> open the CSA card -> apply with the restriction stated -> file the record -> check the audit -> preview a requiring and a non-requiring buyer -> sell and read the receipt.

## Data and server needs

- Project the channel requirement into the client buyer directory: the `get_market_channels` rows already carry `requires_certification`, `gateSatisfied` and `effectivePremiumPct` (`quotes.ts:331-354`); the Market desk needs that slice typed rather than reading buyer standing alone (`market-depth.tsx:523-591`).
- Type the `credentials` slice (`protocol.ts:1519`) and add `startedAt`, `certifiedAt`, `daysRemaining`, records expected and suspension fields (`compliance-state.ts:19-36`).
- Expose pre-sale outlet eligibility and the withheld reason for each buyer from `resolveCertificationSale` (`certifications.ts:1039-1222`).
- Curate `log_certification_record` with field picker and evidence (`certification.ts:264-388`).
- Surface the seeded audit schedule and next audit day (`certification.ts:42-73,480-485`).
- Fix `ALREADY_ENROLLED` copy to point to the Certification desk (`language.ts:102-105`).
- Count requiring buyers for the Apply receipt from the same channel authority the sale uses, so the receipt cannot disagree with settlement (`quotes.ts:331-354`).
- Name which certification each channel requires, not just a boolean, so the "Direct / CSA share" channel can be shown as certificate-free (`markets.json:76-99,150-177`).

## Accessibility

- Buyer eligibility is text plus badge, never colour alone; the directory is a keyboard-navigable table with a sortable header reachable by Tab and a filter that announces its result count.
- Premiums are separate lines with `%` units and tabular figures.
- Filter controls have labels and result counts; empty filters explain zero results.
- Audit deadlines appear in the event rail and can be revisited.
- At 360 px buyer rows stack (name, badge, premium) with no horizontal overflow; Apply and the filter stay 44 px targets; reduced motion removes card transitions.
- The premium badge's accessible name includes the buyer and "12% local CSA premium", and "Requires certification" is spelled out rather than left as an icon.
- Escape closes the application dialog and returns focus to the CSA card.

## Player mental model and learnability

- **Prerequisites:** the student knows different buyers can offer different prices and that some buyers have requirements.
- **Likely misconception:** having the badge raises every price - or the reverse, that the buyer named CSA pays the CSA premium. The 12% premium applies only at outlets that require certification, so the buyer directory and the sale preview must make that restriction the central lesson - not the fee, not the audit.
- **First success:** apply, filter buyers by "requires certification", and see the 12% line on an eligible sale preview.
- **Teaching order:** the buyer directory and its badges, the CSA card, application and records, the audit, then reading the premium per buyer at sale.
- **Safe practice:** the directory and the sale preview are readable before applying; a student can compare a requiring and a non-requiring buyer without spending the fee.

## Usability risks

- **Assuming every buyer pays the premium** - prevention: each buyer row shows its requirement badge and the sale preview explains when the premium is absent; recovery: the filter lists eligible buyers and the receipt shows the missed premium.
- **Selling to a non-requiring buyer by mistake** - prevention: the preview shows the missed premium explicitly before commitment; recovery: the buyer list is re-sorted by eligibility.
- **Unknown outlet requirement shown as an optimistic premium** - prevention: an unresolved requirement renders as "Not eligible - requirement unknown" with no premium line; recovery: the row links to the buyer's rules and the eligible list.
- **Missing records** - prevention: the records drawer shows completeness; recovery: the blocked premium names the exact record needed.
- **Duplicate application** - prevention: Apply is disabled once status exists; recovery: the refusal links to the existing status with no second charge.
- **The 12% badge read as global** - prevention: the premium appears only inside a requiring buyer's row and the card repeats the condition; recovery: after a non-requiring sale the receipt shows the missed premium as a lesson, not a silent discount.
- **The CSA-named buyer read as the CSA-paying buyer** - prevention: every buyer row names its channel and whether *that* channel requires the certificate, with the "Direct / CSA share" row explicitly marked `No certificate required`; recovery: the filter lists the buyers that do pay it.

## Emotional experience and pacing

- **Before:** community identity - I sell close to home.
- **During:** learning the buyer landscape like a local farmer, badge by badge.
- **After:** a fair premium when the outlet requires it, and a lesson - not a cheat - when it does not.
- **Peak and ending:** the first eligible premium sale is the peak; the buyer directory review is the ending. Remove the feeling of being cheated: a missing premium must always be explained.

## Juice and feedback moments

- **Buyer directory reveal** (level 1): requirement badges populate the rows and the filter count settles; reduced motion: the same table appears; sound: none.
- **Premium sale** (level 2): the Local CSA line appears under the base price only for a requiring buyer, and the two lines settle separately; reduced motion: final figures; sound: none.
- **Application confirmed** (level 1): dated status appears with the buyer list sorted by eligibility; reduced motion: instant list; sound: none.

## Open questions

- Do students read buyer badges before or only after a missed premium?
- Is the 12% premium enough to justify the records and audit burden?
- Should the directory highlight buyers the player has never used, or would that add noise to a table that already carries requirements?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can identify which buyers require certification and pay the local CSA premium - and that the CSA-named buyer may not.
- [ ] The 12% premium appears only on eligible sales, with an explicit reason when it does not.
- [ ] The fee and obligations - including the outlet restriction - are shown before applying.
- [ ] Records with evidence gate the premium and explain what is missing.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] An unknown outlet requirement is treated as not eligible, never optimistically.
- [ ] Duplicate applications never charge twice.
- [ ] Buyer selection is a picker with requirement badges, a labelled filter and a result count; acres are bounded, whole and defaulted.
- [ ] Apply and every sale end in an in-dialog receipt, and the sale receipt keeps base price and the 12% line separate.
- [ ] At 360 px the buyer directory does not overflow horizontally, and axe is clean with the application dialog open.
- [ ] A test names the rule that a buyer's requirement, not the badge alone, decides the premium.

## Core dependencies (out of scope)

- Outlet requirement resolution and premium settlement are core/catalog-owned (`certifications.ts:1039-1222`); the UI must display the actual outcome, including when an outlet's requirement cannot be resolved.
- Audit draws and transition accounting are engine-owned (`certifications.ts:186-192`).
