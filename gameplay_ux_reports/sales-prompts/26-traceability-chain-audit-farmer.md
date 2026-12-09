# Traceability chain audit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/26-traceability-chain-audit-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Chain audit tools exist in Manual and the observation already carries lineage plus a chain completeness summary, but no lot shows a chain badge, lineage timeline or audit report.

## What the prompt asks for

- A traceability card with counts of complete, gapped and unaudited lots and a `Run audits` button.
- A per-lot lineage drawer: a vertical timeline from field to harvest, storage, haul and buyer with date, place, handler and evidence.
- Gap rows that say exactly what is missing, where and when, with a fix button.
- An audit report with an overall verdict, gaps by severity, recommended fixes and a confidence score.
- A sale preview buyer-confidence chip (high/medium/low) and a rejection-risk note.
- Warnings for a custody gap, a residue sample with no lineage and the acceptance benefit of a complete chain.
- A learning recap after a rejection comparing an accepted complete-chain lot.
- Actions to record a custody step, run an audit, repair a gap, submit a residue test and sell with chain.
- Journal/inbox results linked to the lot and report.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Traceability card with counts and Run audits | no | no | no | No card; `get_chain_audit`/`record_chain_audit` are specialist tools in `tool-index-dialog.tsx` |
| Lineage timeline per lot | no | no | no | `observe.ts` builds `lineage` (`observationLineage`, `src/farmbench/engine/observe.ts:2623`) and `TurnContext.observation` carries it raw, but nothing renders it |
| Gap row with missing step and fix | no | partial | no | `sales.credentials.chain` has `outstanding` and `enablingTool` (`observe.ts:1755`); the enabling tool opens as a generic form |
| Audit report with severity and confidence | no | partial | no | Inbox text blob only; `details` are primitives (`protocol.ts:637`) |
| Sale preview confidence chip and rejection risk | no | no | no | `PreviewResults` shows code and changed sections only |
| Warnings and post-rejection comparison | partial | partial | no | Alerts list can show market notices (`evidence-lists.tsx`), but there is no chain-specific warning or recap |
| Journal/inbox link to lot and report | no | no | no | `JournalPanel` entries have no entity links |

## Gaps

- `TurnContext` projects `inventory` aggregated by product and never a lot-level lineage slice; `records.ts` skips `evidence`, and `market`/`reputation` keys.
- No traceability card, lot drawer or chain badge component exists in `src/_astro/src`.
- `action-catalog.ts` has no chain verbs; the audit flow is buried in `More tools`.
- The audit report is prose in the inbox; there is no structured finding list, severity ranking or confidence score in `InboxEntryView`.
- Buyer confidence and rejection risk are not part of the sale preview payload.

## Proposed UX

- **Traceability card** (Guided Farm, Market group): `12 complete · 3 gapped · 5 unaudited` with a `Run audits` button and a filter by lot.
- **Lot chain badge** (Holdings inventory row): `Complete`, `Gap` or `Unaudited` with icon and word; clicking opens the lineage drawer.
- **Lineage drawer**: a vertical timeline with nodes for Field, Harvest, Storage, Haul and Buyer; each node shows date, place, handler and evidence chips. A gapped node is expanded inline: `Missing: storage transfer on day 143` + `Fix`.
- **Audit report card**: verdict banner, gap list sorted by severity, each with `Fix`, plus `Confidence 82%` and a text summary.
- **Sale preview**: `Chain: complete - buyer confidence high`, or `Chain gap - buyer may reject`, with the risk stated in words and a percentage.
- **Empty state**: `No lots tracked yet. Harvest or store grain to start a chain.`
- **Primary flow**: Holdings lot -> chain badge -> lineage -> fix gap -> audit -> report -> sell -> receipt with confidence line.

## Data and server needs

- Add a `traceability` projection to `TurnContext`: per-lot chain status, nodes (step, place, day, handler, evidence), gaps (missing step, day, severity), audit verdict, confidence score and `enablingTool`.
- Reuse the existing `lineage` observation and `sales.credentials.chain` (`complete`, `missing`, `waived`, `outstanding`, `enablingTool`) from `src/farmbench/engine/observe.ts`.
- Return structured audit findings from `get_chain_audit`/`record_chain_audit` into the inbox `details` and a receipt view.
- Add buyer chain requirements and confidence/rejection-risk fields to the sale quote payload.
- Stop skipping `evidence` in `records.ts` or surface evidence ids through the traceability projection.

## Accessibility

- Chain status uses text labels plus shapes; the timeline is a readable list with dates and places, not icons only.
- Rejection risk is stated in words and as a percentage.
- Keyboard path: Holdings -> lot -> Chain -> Audit -> Fix.
- Tables provide a summary sentence above the detail.
- Reduced motion disables timeline draw animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every saleable lot shows a chain status the player can open.
- [ ] A custody gap is listed with what is missing, where and when.
- [ ] The player can repair a gap and re-audit without leaving the flow.
- [ ] The audit report is actionable and each finding links to a fix.
- [ ] A complete chain visibly changes buyer acceptance or price compared with an untraced lot.

## Core dependencies (out of scope)

- Rejection probabilities, confidence scores and price effects of traceability are engine calibration.
- Which buyers require which chain records is catalog and marketing-channel truth.
- Residue test science and outcomes belong to the food-safety system.
