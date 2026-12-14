# Traceability chain audit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/26-traceability-chain-audit-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a farm-wide chain audit with structured duty rows, a traceable flag and a residue-test lineage gate already exist in the engine, but the player gets only a one-line traceability note on a lot and flat credential counts, with no per-lot lineage timeline, gap repair or audit report to act on.

## What the prompt asks for

- A visible chain from field to harvest to storage to transport to buyer, per lot.
- A Traceability card counting Complete, Gap and Unaudited lots, with a `Run audits` action.
- A lineage drawer: a vertical timeline with dated nodes, places, handlers and evidence for each step.
- Gap rows that name what is missing, where and when, with a fix action.
- An audit report with verdict, gaps by severity, recommended fixes and a confidence score.
- Gap repair, then re-audit, without leaving the flow.
- Residue testing tied to lineage, with `unverified` shown when a sample has no lineage.
- A sale-preview buyer-confidence chip and rejection-risk note, and a learning recap after a rejection.
- A rejected lot that keeps its report and offers a next valid action.
- An empty state: "No lots tracked yet. Harvest or store grain to start a chain."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-lot chain status the player can open | partial | partial | no | `SaleableLotView.traceable` / `provenanceLotId` (`src/_elysia/app/src/protocol.ts:673-674`) rendered only inside Quality detail (`src/_astro/src/game/lot-quality.ts:188-195`, `market-depth.tsx:169-199`) |
| Traceability card with counts and Run audits | no | no | no | no card; counts exist only as an engine slice |
| Lineage timeline with dates, places and evidence | no | no | no | no component; `chain-audit.ts` rows are duty-level, not a custody timeline |
| Gap row with what/where/when and Fix | no | no | no | `get_chain_audit` (`src/farmbench/tools/registry/foundation.ts:197-207`) is a read-only tool form |
| Audit report with verdict and severity | no | partial | no | `ChainAuditReport` (`src/farmbench/engine/chain-audit.ts:19-37`) reduced to counts (`observe-views.ts:1235-1252`) |
| Repair and re-audit without leaving the flow | no | partial | no | `record_chain_audit` (`foundation.ts:229-249`) is a separate form |
| Residue test tied to lineage | no | partial | no | `run_residue_test` reads persisted lineage (`src/farmbench/tools/registry/food-safety-residue-lab.ts:55-60`); no linkage shown |
| Buyer confidence at sale | no | no | no | sale preview shows a price estimate only (`grain-sale-wizard.tsx:71-87`) |
| Rejected lot keeps report and next action | no | no | no | no rejection report surface |
| Empty state | no | no | no | no traceability surface |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form or a flat fact; no = nothing in the dashboard.

## Gaps

- The engine's chain audit is farm-wide lifecycle duty completion (`src/farmbench/engine/chain-audit.ts:41-92`), not the per-lot field -> harvest -> storage -> haul -> buyer lineage the prompt describes; there is no custody record to repair at day 143.
- The lot-level `traceable` flag is a coarse origin check, not a chain: `traceabilityComplete` only asks for lot id, product id and some seed/processing/harvest/herd origin (`src/farmbench/engine/food-safety.ts:388-411`).
- `ChainAuditRow` already carries `chainId`, `dutyId`, `title`, `status`, `evidenceTool`, `yearIndex`, `day` and `note` (`chain-audit.ts:7-16`), but the dashboard receives only `complete`/`missing`/`waived` counts and outstanding duty ids (`observe-views.ts:1235-1252`) rendered as flat facts by `EngineSlice` (`market-desk.tsx:723`).
- No traceability card, no chain badge on the lot row, no lineage drawer, no audit verdict, no severity list and no confidence score in any component.
- Gap repair is a blind form: `record_chain_audit` validates against the duty registry but the player cannot see which duty is missing from the lot they are looking at.
- Residue outcome is not linked visually to lineage; the result appears as inbox text, and `unverified` for an unattached sample has no dedicated state.
- The sale preview carries no confidence chip and no rejection-risk note, so a gapped lot and a complete lot look identical at the sell button.
- A rejection leaves a generic inbox entry; the report is not attached and no next valid action is offered.

## Proposed UX

- **Lot row trace badge.** `Complete` / `Gap (2)` / `Unaudited` beside grade in `SaleableLots` (`market-depth.tsx:52-215`), with a text label plus a shape icon.
- **Lineage drawer.** A vertical timeline with one node per custody step; each node shows date, place, handler and an evidence chip, and uses icons for field, harvest, storage, haul and buyer. A broken node expands inline: `missing: storage transfer on day 143` with `Fix`.
- **Traceability card.** Counts of complete, gapped and unaudited lots plus a single `Run audits` button; audits run per lot or for all, and the report is dated.
- **Audit report card.** Verdict, gaps grouped by severity, a recommended fix per gap and the confidence score; `Re-audit` is one button from the same drawer.
- **Residue panel.** Sample id, test kind, outcome and the lineage node it is tied to; when unattached, the result is labeled `unverified` with `Attach the sample record`.
- **Sale preview.** A buyer-confidence chip (`high` / `medium` / `low`) with rejection risk in words and as a percentage, beside the price estimate.
- **Rejection recap.** After a refusal, keep the report attached and offer `View gaps`, `Fix and re-audit`, or `Sell to a lower-requirement buyer` with the risk stated.
- **Empty state** and a first-stored-lot lesson, `Where did this come from?`.
- Primary flow: lot -> lineage -> gap -> fix -> audit -> sale preview -> receipt.

## Data and server needs

- A per-lot lineage projection: ordered nodes (type, day, place, handler, evidence, status) and gap rows (missing step, day, severity), plus the last audit verdict, date and confidence.
- Map or extend `chainAuditReport` (`chain-audit.ts:41-92`) so duty rows can be attributed to a lot segment; today the report has no lot key.
- Expose the full `ChainAuditRow` shape through the dashboard instead of counts only (`observe-views.ts:1235-1252`).
- Project the residue result's lineage link and an `unverified` state from the residue-lab result.
- Add buyer chain requirements and a rejection-risk/confidence projection to the sale preview; both are engine-derived, never client guesses.
- Carry the rejection reason and report id on the receipt so the inbox can link to the lot and the report (`src/_elysia/app/src/sessions/manager.ts:172-193` already stores primitives and raw).

## Accessibility

- The timeline is a readable ordered list with dates and places, not icons alone.
- Chain status uses text labels plus shapes; rejection risk is stated in words and as a percentage.
- Keyboard path: Holdings > lot > Chain > Audit > Fix, with focus preserved when the drawer re-audits.
- Reduced motion disables the timeline draw; the list appears complete.
- Long ids wrap rather than truncate, and every quantity keeps its unit.

## Player mental model and learnability

- **Prerequisites:** the student has a stored lot and can read a dated list of entries.
- **Likely misconception:** traceability is paperwork added at sale time. The chain is recorded as grain moves, and a gap at day 143 cannot be invented at the buyer's desk.
- **First success:** open a lot's lineage, record the missing storage transfer, run the audit, and see the badge turn Complete while the buyer-confidence chip rises.
- **Teaching order:** chain badge -> lineage timeline -> gap repair -> audit report -> residue test tied to lineage -> buyer confidence at sale.
- **Safe practice:** the first stored lot gets a guided lesson; gap repair is reversible until the audit is rerun, so a wrong entry can be corrected without a penalty.

## Usability risks

- **Merging split lots incorrectly** - prevention: the merge action shows both source lots and quantities before confirming; recovery: a conflicting-record comparison with a `resolve` choice.
- **Ignoring a gap because the sale still goes through** - prevention: the sale preview places the rejection-risk note beside the confidence chip; recovery: `View gaps` then `Fix and re-audit`.
- **Trusting a residue result with no lineage** - prevention: the result is labeled `unverified` when unattached; recovery: `Attach the sample record`.
- **Reading an audit verdict as a permanent stamp** - prevention: the report is dated and shows that the chain can change after it; recovery: `Re-audit` is one button from the drawer.

## Emotional experience and pacing

- **Before:** mild dread of bureaucracy.
- **During:** detective-like focus while repairing gaps; satisfaction as the timeline closes.
- **After:** confidence at the sale; a fair lesson after a rejection with the report kept.
- **Peak and ending:** the audit verdict is the peak; the receipt with the confidence line is the ending. Remove blame: each gap names what is missing, where and when.

## Juice and feedback moments

- **Lineage timeline draws** (level 2): nodes connect in order as the drawer opens; reduced motion: instant list; sound: none.
- **Audit verdict** (level 3, milestone): a clean verdict stamps the badge, a gapped one lists severity rows; reduced motion: static badge and list; sound: a rubber stamp, opt-in.
- **Gap repair** (level 1): the broken node closes and the badge updates; reduced motion: same; sound: none.
- **Residue outcome** (level 2): the lab result ties to its lineage node; reduced motion: static node; sound: none.

## Open questions

- Is a vertical timeline clearer than a table of custody records for students?
- Does showing rejection risk as a percentage help, or does it invite rounding to zero?
- How much of a chain should the first buyer requirement need - one gap to fix, or a clean chain already?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every saleable lot shows a chain status the player can open.
- [ ] A custody gap is listed with what is missing, where and when.
- [ ] The player can repair a gap and re-audit without leaving the flow.
- [ ] Each audit finding links to a fix.
- [ ] A complete chain visibly changes buyer acceptance or price compared with an untraced lot.
- [ ] Residue outcomes show how lineage affected the result.
- [ ] A rejected lot keeps its report and offers a next valid action.

## Core dependencies (out of scope)

- Rejection probabilities, confidence scores and the price effect of traceability are engine calibration.
- Which buyers require which chain records is catalog and marketing-channel truth.
- Residue test science and outcomes belong to the food-safety system.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The engine's chain audit is farm-wide lifecycle duty completion (`src/farmbench/engine/chain-audit.ts:41-92`), not the per-lot field -> harvest -> storage -> haul -> buyer lineage the prompt describes; there is no custody record to repair at day 143.
  - The lot-level `traceable` flag is a coarse origin check, not a chain: `traceabilityComplete` only asks for lot id, product id and some seed/processing/harvest/herd origin (`src/farmbench/engine/food-safety.ts:388-411`).
  - `ChainAuditRow` already carries `chainId`, `dutyId`, `title`, `status`, `evidenceTool`, `yearIndex`, `day` and `note` (`chain-audit.ts:7-16`), but the dashboard receives only `complete`/`missing`/`waived` counts and outstanding duty ids (`observe-views.ts:1235-1252`) rendered as flat facts by `EngineSlice` (`market-desk.tsx:723`).
  - No traceability card, no chain badge on the lot row, no lineage drawer, no audit verdict, no severity list and no confidence score in any component.
  - Gap repair is a blind form: `record_chain_audit` validates against the duty registry but the player cannot see which duty is missing from the lot they are looking at.
  - Residue outcome is not linked visually to lineage; the result appears as inbox text, and `unverified` for an unattached sample has no dedicated state.
  - The sale preview carries no confidence chip and no rejection-risk note, so a gapped lot and a complete lot look identical at the sell button.
  - A rejection leaves a generic inbox entry; the report is not attached and no next valid action is offered.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
