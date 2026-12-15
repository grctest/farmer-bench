# Traceability chain audit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/26-traceability-chain-audit-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a lot's traceability flag is a real sale gate, a `record_chain_audit` action exists, and the Chain desk draws hops only from persisted carriers; but the Chain desk is a farm-wide failure-propagation map, not a field-to-buyer custody lineage, and there is no lineage drawer, audit report with fixable gaps, or residue outcome tied to a lot's chain.

## What the prompt asks for

- A visible chain from field to harvest to storage to transport to buyer, with every step carrying place, date, handler and evidence.
- Custody gaps made obvious and fixable before a sale, with a severity-ordered audit report the player can act on.
- A complete chain shown to lower rejection risk and improve realized cash, and residue testing connected to lineage.
- Guided Farm: a Traceability card, a per-lot lineage drawer, an audit report card and a buyer-confidence chip in the sale preview.
- Manual: the chain-audit form, the custody record table and the residue test panel.
- AI cockpit: the model's lineage records, audit calls, residue outcomes and the buyer accept/reject decision.
- Chain status badges (Complete, Gap, Unaudited), a gap row naming what is missing, where and when, and a repair path.
- Warnings for a custody gap, an unlineaged residue sample and a completed chain improving acceptance; a comparison after a rejection.
- An in-dialog audit/repair receipt with "Audit another lot", and the sale preview stating confidence and rejection risk before commitment.
- Accessibility: a readable timeline with dates and places, text-plus-shape status, risk in words and percent, reduced motion, keyboard navigation in the drawer, 360 px single column, 44 px fix buttons and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chain status per saleable lot (Complete / Gap / Unaudited) | partial | partial | no | `traceable` is published on the lot (`protocol.ts:1088-1089`) and becomes a warning line when false (`lot-quality.ts:188-190`); the sale gate names missing traceability records (`sale-estimate.ts:214-234`); there is no three-state badge on the lot row. |
| Per-lot lineage drawer with place, date, handler and evidence | no | partial | no | `EntityRecordView.carriers` carries persisted id fields (`protocol.ts:1039-1057`) and the Chain map draws hops from them (`chain-plan.ts:129-146`), but the map is a farm-wide failure chain, not a lot timeline (`chain-view.tsx:22-65`). |
| Record a missing custody step | partial | yes | no | `record_chain_audit` is a catalog action (`action-catalog.ts:1139-1143`) validated against the duty registry (`foundation.ts:229-233`); the audit is duty-based (`chain-audit.ts:41-92`), with no per-lot gap row or fix link. |
| Run a chain audit and read a report | partial | yes | no | `get_chain_audit` exists in the engine (`foundation.ts:197-228`) but has no catalog entry; the credentials slice shows only complete/missing/waived counts and outstanding duties (`observe-views.ts:1664-1686`) rendered as a typed readout (`market-desk.tsx:1038`). |
| Repair a gap and re-audit in the same flow | no | partial | no | The generic action dialog can submit `record_chain_audit` (`action-dialog.tsx:421-455`); no report row, no re-audit button, no before/after verdict. |
| Residue test tied to lineage | partial | yes | no | `run_residue_test` is a catalog action (`action-catalog.ts:904-908`) and `get_residue_status` exists (`quotes.ts:818`); the engine falls back to a species-wide probe for untraceable lots (`markets.ts:1033-1042`) but the UI never says which path was used. |
| Buyer-confidence chip and rejection-risk note in the sale preview | no | no | no | The guided sale shows a traceability block in the sale gate (`sale-estimate.ts:214-234`) and buyer standing badges (`grain-sale-wizard.tsx:264-281`), but no confidence or rejection-risk line. |
| Gap row naming what is missing, where and when | no | no | no | The chain inspector names a carrier and first day for failure hops (`chain-view.tsx:188-237`); no custody-gap row exists for a lot. |
| Merging split lots shown before confirm | no | no | no | No merge surface in the sale flow; lots are flat records in `market-depth.tsx:55-218`. |
| Missing custody read as "not recorded", never 0 | yes | yes | no | `NotPublished` is used throughout the inspector (`chain-view.tsx:197-237`, `game-ui.tsx:211`); the lot-level traceability flag has only true/false/absent. |
| Rejected lot keeps its report and offers the next action | partial | partial | no | The generic outcome banner keeps the dialog open (`action-dialog.tsx:512-537`); no chain-specific report or next action. |
| Empty state | yes | n/a | n/a | "No chain yet. It appears when a local failure reaches a second entity." (`chain-view.tsx:67-70`) |
| Keyboard navigation, 360 px and axe | partial | partial | no | Chain rows are buttons with `aria-pressed` (`chain-view.tsx:77-111`, `:139-170`); there is no drawer semantics, arrow-key node navigation or Escape focus return, and no 360 px or axe test in `src/_astro/tests`.

## Gaps

- The word "chain" means two different things. The engine's chain audit is a lifecycle duty registry (`chain-audit.ts:41-92`), while the Chain desk visualizes failure propagation from persisted carriers (`chain-plan.ts:1-11`); neither is the lot custody timeline the prompt describes.
- A lot's lineage is reduced to one optional boolean and a provenance lot id (`protocol.ts:1088-1089`); there is no ordered list of custody steps with place, date, handler and evidence.
- The audit report is not surfaced: the credentials slice publishes counts and outstanding duty ids (`observe-views.ts:1679-1686`), but `get_chain_audit` is not in the action catalog, so the player cannot open the rows.
- Gap repair is a blind form submit. There is no report row, no prefill from the gap, and no re-audit that shows the chain closing.
- Residue results do not say whether lineage was used or the species fallback was (`markets.ts:1033-1042`), which is exactly the trust distinction the prompt wants.
- The sale preview has no buyer-confidence chip and no rejection-risk sentence; the only chain signal is a blocked/open gate (`sale-estimate.ts:214-234`).
- No comparison after a rejection ("the same lot with a complete chain was accepted at X"), and no way to sell to a lower-requirement buyer with the risk stated.
- The Chain desk's empty copy and "Second symptom" badges (`chain-view.tsx:94-99`) read as disease outbreak language, not grain custody, so the metaphor actively misleads a player looking for their grain's history.

## Proposed UX

- **Traceability card** (Market or Settlement desk): counts of Complete, Gap and Unaudited lots, a "Run audits" button and a one-line summary ("6 lots: 4 complete, 1 gap, 1 unaudited"). Clicking a count filters the lot table.
- **Lot lineage drawer**: open from a SaleableLots row. A vertical timeline with one node per custody event - harvest, storage in, storage out, haul, buyer - each showing date, place, handler and an evidence chip. Missing nodes are hollow with "missing: storage transfer on day 143" and a Fix button.
- **Gap repair sub-dialog**: prefilled step type, place from known farm locations, a date bounded by the lot's own timeline and a handler from the crew. A "Resolve conflict" variant shows two conflicting records side by side with the engine's fields.
- **Audit report card**: dated verdict (clean / gaps by severity), each finding linking to its fix, and a confidence score with its plain-language meaning. Re-audit stays one button away.
- **Sale preview**: a buyer-confidence chip (high / medium / low) plus "This lot has a custody gap - the buyer may reject it" and the price effect when published.
- **Residue panel**: outcome, the lot lineage it used, and an "unverified - no lineage" state when the sample cannot be attached, with "Attach the sample record".
- Primary flow: notice the chain badge → open lineage → fix the gap → audit → read the report → sell with confidence.

## Data and server needs

- A per-lot lineage projection built from persisted carriers and dated records (`protocol.ts:1039-1057`), not the failure-chain view model.
- Chain audit rows per duty with status, evidence tool, day and note (`chain-audit.ts:41-92`) exposed through a typed `get_chain_audit` action.
- Gap fix inputs validated server-side against the duty registry (`record_chain_audit`, `foundation.ts:229-233`) and returned with the updated row.
- Residue outcome plus the lineage path used (lot probe versus species fallback, `markets.ts:1033-1042`).
- Buyer chain requirements and the rejection/price effect per buyer from marketing-channel data.
- A confidence value with its basis published by the engine; the UI may explain it but must not invent it.

## Accessibility

- The timeline is a readable ordered list with dates and places, not an icon strip; each node's accessible name includes its date and place.
- Status uses text plus shape (solid/hollow node), never colour alone; rejection risk is written in words and as a percentage.
- Arrow keys move between timeline nodes, Enter opens evidence, Escape closes the drawer and returns focus to the lot row.
- At 360 px the timeline is single-column with dates and places wrapping under each node; the audit report scrolls inside its own region and fix buttons stay 44 px.
- Reduced motion disables the timeline draw animation and keeps every node visible.
- Axe-clean lot drawer and audit report, verified by a component test rather than assumed.

## Player mental model and learnability

- **Prerequisites:** the player has a stored lot and can read a dated list of entries.
- **Likely misconception:** traceability is paperwork added at sale time. The chain is recorded as grain moves, and a gap on day 143 cannot be invented at the buyer's desk.
- **First success:** open a lot's lineage, record the missing storage transfer, run the audit and watch the badge turn Complete with the confidence chip rising.
- **Teaching order:** chain badge, lineage timeline, gap repair, audit report, residue tied to lineage, buyer confidence at sale.
- **Safe practice:** the first stored lot gets a guided "where did this come from?" lesson, and gap repair is reversible until the audit is rerun.

## Usability risks

- **Merging split lots incorrectly** - prevention: the merge shows both source lots and quantities before confirming; recovery: the conflicting-record comparison with a Resolve choice.
- **Ignoring a gap because the sale still goes through** - prevention: the sale preview shows rejection risk beside the confidence chip; recovery: "View gaps" then "Fix and re-audit".
- **Trusting a residue result with no lineage** - prevention: the result is labelled unverified when unattached; recovery: "Attach the sample record".
- **Reading an audit verdict as a permanent stamp** - prevention: the report is dated and the chain can change after it; recovery: re-audit is one button from the drawer.
- **A missing custody record read as no loss** - prevention: absent quantities or evidence say "not recorded", never 0 bu or a grey check; recovery: the gap row names what is missing.
- **Drawer trap with no exit** - prevention: Escape closes the drawer, focus returns to the lot row, and the Fix sub-dialog has its own close button; recovery: a discard guard only when a repair draft is unsaved.

## Emotional experience and pacing

- **Before:** mild dread of bureaucracy.
- **During:** detective-like focus while repairing gaps; satisfaction as the timeline closes.
- **After:** confidence at the sale; a fair lesson after a rejection with the report kept.
- **Peak and ending:** the audit verdict is the peak; the receipt with the confidence line is the ending. Every gap names what is missing, where and when, so the feeling is "I can fix this", not blame.

## Juice and feedback moments

- **Lineage timeline draws** (level 2): nodes connect in order as the drawer opens; reduced motion: instant list; sound: none.
- **Audit verdict** (level 3): a clean verdict stamps the badge, a gapped one lists severity rows; reduced motion: static badge and list; sound: an opt-in rubber stamp.
- **Gap repair** (level 1): the broken node closes and the badge updates; reduced motion: same; sound: none.
- **Residue outcome** (level 2): the lab result ties to its lineage node; reduced motion: static node; sound: none.

## Open questions

- Is a vertical timeline clearer than a table of custody records for students?
- Does showing rejection risk as a percentage help, or does it invite rounding to zero?
- How much of a chain is enough for the first buyer requirement - one gap to fix, or none?

## Acceptance criteria

- [ ] Every saleable lot shows a three-state chain status the player can open.
- [ ] A custody gap is listed with what is missing, where and when.
- [ ] The player can repair a gap and re-audit without leaving the flow.
- [ ] Each audit finding links to its fix.
- [ ] A complete chain visibly changes buyer confidence or price compared with an untraced lot.
- [ ] A residue outcome says whether lineage or the species fallback was used.
- [ ] A rejected lot keeps its report and offers a next valid action.
- [ ] No raw tool name, custody record id or JSON appears on the timeline; ids are confined to a disclosure.
- [ ] The custody step form defaults place and handler from the lot's last known location and assigned crew, and bounds every date by the lot's timeline.
- [ ] The sale preview states confidence and rejection risk before commitment, and the audit ends on an in-dialog receipt with a next action.
- [ ] A test names the gap behaviour: an unrecorded custody step renders as missing, never as complete.
- [ ] The lineage drawer is axe-clean, has no horizontal overflow at 360 px, and closes on Escape with focus returning to the lot row.

## Core dependencies (out of scope)

- Rejection probabilities, confidence scores and price effects of traceability are engine calibration.
- Which buyers require which chain records is catalog and marketing-channel truth.
- Residue test science and outcomes belong to the food-safety system.
