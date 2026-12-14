# Chain reaction and cross-entity propagation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Chains desk draws hops only from persisted carriers and offers an inspector, a stops/keeps-running break card and an affected list (`chain-view.tsx:74-305`), History -> Chains does the same for the complaint notice chain (`history-desk.tsx:496-607`), and 11 tests cover the plan (`chain-plan.test.ts:42-268`), but there is no farm-board chain badge, no Spread tab, no attribution of a standing drop to the complaint that caused it on the neighbour and buyer cards, no downstream revenue card, no year-boundary hop map, no break action or once-only stamp, and complaint hops still publish no severity, quote or residual damage (`history-desk.tsx:576-578,598-600`).

## What the prompt asks for

- One origin, one map: every propagated consequence shows where it started and each entity it reached.
- Real links only: a hop exists only when a persisted carrier at the source is read by the target, never because two failures share a day.
- Every hop inspectable: carrier, reader, severity, first day and what would stop it.
- Break at a known cost: each paid break shows which hops it stops and which it does not.
- No free exit: no relabel, donation, feed diversion, alternate buyer or collateral path escapes the chain.
- All affected ids named: the alert lists every reached entity, not just the first.
- Year-boundary memory: a chain that matures next season stays on the map with its stamps.
- Screens: chain map, hop inspector, break card, affected list, standing card, downstream revenue card, carryover card, honest gap state, empty state.
- Feedback: quote and stopped/continuing hops before commitment; frozen hop, cleared downstream alerts and a journal line after it.
- Labels: coincidence shown as separate origins, duplicate attempts explained, unpublished numbers said as "not reported".
- Accessibility: chain -> node -> inspector -> break -> confirm by keyboard, arrow keys between hops, a list equivalent, icon plus text severity, reduced motion, plain names for carrier, standing and collateral.
- Teaching order: one hop -> shared capacity -> stored lot -> neighbour -> buyer standing -> year carryover, with safe practice.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic panel or only some of the values are published; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chain map from origin to reached entities | partial | partial | no | Origin list and hop rows `chain-view.tsx:74-174` in the Chains tab `office-dialog.tsx:216-221` via `ChainDesk` `office-dialog.tsx:243-250`; complaint rows `history-desk.tsx:521-550`. Not on the farm board. |
| Spread tab on an entity drawer | no | no | no | Herd tabs are home/feed/health/breeding/sell/history `herd-plan.ts:1141-1146,1150-1154`; no chain tab. |
| Hops only from a persisted carrier read by the target | yes | yes | no | `edgesOf` reads `record.carriers` `chain-plan.ts:129-146`; `carriersOf` keeps the field name `records.ts:193-214,281-289`; complaint hops are keyed by notice id `chain-plan.ts:500-524`. |
| Hop inspector: carrier, reader, severity, first day, stop | partial | partial | no | `chain-view.tsx:183-239`; reader is the target id `chain-plan.ts:221`; severity is `fields.severity` only `chain-plan.ts:101-103`; stop is `enablingTool` of either end `chain-plan.ts:356-358`; complaint severity "not reported" `history-desk.tsx:576-578`. |
| Break card: quote, stopped, continuing, residual | partial | partial | no | `chain-view.tsx:241-287`; `breakPlan` `chain-plan.ts:405-438`; quote Not published `chain-view.tsx:253-256`; complaint residual and action unpublished `history-desk.tsx:585-600`, `chain-plan.ts:543-558`. No break button. |
| No free exit at any outlet or collateral path | partial | partial | no | One sale gate `sale-gate-banner.tsx:35-99` mounted at `animals-desk.tsx:1890`, `dairy-desk.tsx:147`, `florist-bench.tsx:249`, `grain-sale-wizard.tsx:156`; engine gate `community.ts:436-461`. No chain path view. |
| All affected ids named | partial | partial | no | Affected entities grouped by kind `chain-view.tsx:291-305` from `affectedGroups` `chain-plan.ts:170-180`; alerts are still `unknown[]` `protocol.ts:3830` and print as summary rows `journal-panel.tsx:485-543`. |
| Coincidence labelled, never one arrow | yes | yes | no | Edges-only `buildChains` `chain-plan.ts:280-337`; `coincidentOrigins` `chain-plan.ts:450-465`; note `chain-view.tsx:311-323`; tests `chain-plan.test.ts:42-49,140-161`. |
| Chain badge when a second symptom appears | no | no | no | Herd tiles show only heat/bedding/withdrawal words `farm-board.tsx:105-111,251-301`; buildings show capacity/condition `farm-board.tsx:302-326`; no chain notion. |
| Standing card with the complaint or default that moved it | partial | partial | no | Counterparty "Standing causes" `counterparty-panel.tsx:217-262` from `counterpartyCauses` `counterparty-plan.ts:364-427`; Neighbours strip and buyer cards carry no cause `neighbours-desk.tsx:361-378,702-723`; buyer suspension says only list/band `buyer-card.tsx:24-35`. |
| Downstream revenue card | no | no | no | Work orders show `pausedReason` `work-orders-desk.tsx:137-139` and a paused rail `work-orders-desk.tsx:383-450`; fairness is queue wait, not lost revenue `work-orders-desk.tsx:357-380`; nothing ties a broken machine to a starved enterprise. |
| Year-boundary carryover card for live hops | partial | partial | no | Cross-year badge and note `chain-view.tsx:97-99,128-133` from `crossesYear` `chain-plan.ts:253-259`; the Year boundary panel is a flattened carryover dump `finance-desk.tsx:1332-1437`. |
| Honest gap state | yes | yes | no | `NO_TRACKED_LINK` `chain-plan.ts:25-26` shown for coincident origins `chain-view.tsx:311-323`; empty state `chain-view.tsx:67-70`, `history-desk.tsx:515-519`. |
| Duplicate-break copy and once-only stamp | no | no | no | No "already broken" string and no stamp anywhere in `chain-view.tsx` or `history-desk.tsx`. |

## Gaps

- The farm board never announces a chain: a herd tile shows heat danger, stale bedding and withdrawal hold (`farm-board.tsx:105-111`) but no carrier count or second-symptom marker, so the only way in is Office -> Chains (`office-dialog.tsx:216-221`) or History -> Chains (`history-desk.tsx:689-690`).
- The break card is read-only: it lists Stops, Keeps running and Residual (`chain-view.tsx:257-280`) but offers no button, although the office dialog already plumbs `onOpenAction` (`office-dialog.tsx:1232-1235`) and the inspector already resolves a stop action (`chain-plan.ts:356-358`).
- Terminal nodes are computed and never drawn: `terminalIds` (`chain-plan.ts:245-248`) has no renderer in `chain-view.tsx`, so the sale, refusal, liability or NAV end of a chain is invisible.
- The origin list is silently capped: `buildChains` slices to 24 (`chain-plan.ts:14,328-337`) and the header prints `chains.length` (`chain-view.tsx:58`), which is the shown count, not the total.
- "Reader" and "first day" overstate what is persisted: the reader is assumed to be the target record (`chain-plan.ts:221`) and the day is the source record's day, falling back to the target's (`chain-plan.ts:212`), not the day the carrier appeared.
- The complaint hop's standing delta is nominal, not applied: the slice value comes from `complaintStandingDelta(kind)` (`community.ts:1279,192-199`), while the engine actually clamps and records `appliedDelta` (`community.ts:653-661`); the inspector shows the nominal number as "Standing delta" (`history-desk.tsx:572-575`).
- The complaint break's "Keeps running" is inferred from sharing the same neighbour (`chain-plan.ts:552-554`), not from a persisted continuation, and no hop freezes after a break, so there is nothing to confirm.
- The linked-records panel next to the chain desk still matches id text (`office-links.ts:13-40,93-108`; `office-dialog.tsx:492-519,959-962`), which is exactly the coincidence shortcut the chain view refuses; a player can see both answers on one screen.
- Two surfaces share the name "Chain map" with different vocabularies: record carriers (`chain-view.tsx:57`) and complaint notices (`history-desk.tsx:507`), with no cross-reference between them.
- Downstream starvation is missing: the Work orders paused rail knows paused days, machine hold and auto-cancel (`work-orders-desk.tsx:383-450`) but never names the order or enterprise that is starved.
- Carryover is not a chain: `desks.carryover` is `unknown` (`protocol.ts:2243`) and is flattened into key/value rows (`carryover-plan.ts:166-190`; `finance-desk.tsx:1332-1437`), so no hop, carrier or stamp survives the boundary.

## Proposed UX

- **Entry:** a chain badge on each farm-board herd, building and field tile (`farm-board.tsx:251-326`) with the number of live carriers and a second-symptom dot; clicking opens the Chains tab with that origin preselected.
- **Chain view:** keep the current origin list and hop rows (`chain-view.tsx:74-174`) but render terminal nodes, show "showing 24 of N origins" when capped, and let a hop's record open in the Records tab.
- **Hop inspector:** keep carrier, reader, severity, first day and stop condition (`chain-view.tsx:183-239`); label the reader as "target" until a real reader field exists, and say "nominal band delta" for the complaint standing number (`history-desk.tsx:572-575`).
- **Break card:** add the enabling action button, a quote line from the catalog price at confirmation, the stopped and continuing hops, and the residual ids; after settlement, mark the hop frozen and show the receipt id instead of the pre-break plan.
- **Affected list:** group by kind as today (`chain-view.tsx:291-305`) and make each id open its record; add the alert ids from `context.alerts` (`protocol.ts:3830`) when the alert projection is typed.
- **Standing card:** on the Neighbours desk table (`neighbours-desk.tsx:403-475`) add a "last cause" column fed by the complaint chain, and on the buyer card (`buyer-card.tsx:119-165`) name the complaint or default behind a suspension, not only "list" or "band".
- **Downstream revenue card:** one card in the Work orders desk (`work-orders-desk.tsx:383-450`) listing each paused order with its blocker, its enterprise and the resume window, plus the enterprise's lost days.
- **Carryover card:** in the Year boundary panel (`finance-desk.tsx:1332-1437`), a hop list for chains whose stamps predate the current year, with origin, carrier, last day and live/frozen state.
- **Coincidence:** keep the separate-origin rule and the "no tracked link" note (`chain-view.tsx:311-323`), and add the same note to the complaint view where several notices share a neighbour.
- **Empty state:** keep "No chain yet. It appears when a local failure reaches a second entity." (`chain-view.tsx:67-70`).
- **Primary flow:** notice a badge -> open the origin -> inspect a hop -> read the break card -> confirm the action -> see the hop freeze and the downstream rows dim -> revisit at the year boundary.

## Data and server needs

- Type `desks.community.standing` (`protocol.ts:2173-2181`): it already carries `complaintChain` entries with id, code, kind, source, neighbourId, day, yearIndex and standingDelta (`community.ts:1216-1282`), and should carry the applied delta (`community.ts:653-661`) if the inspector is to show a real standing change.
- Type `TurnContext.alerts` (`protocol.ts:3830`) with the id, kind, message, severity, enablingTool and basis the Journal and Overview already read defensively (`journal-panel.tsx:507-514`; `office-dialog.tsx:886-906`).
- Extend `EntityCarrierView` (`protocol.ts:886-890`) with a reader entity and a carrier first day, or keep the current `carriers` and have the UI say "target" and "source day".
- Publish a per-carrier stop action (the tool that breaks the carrier) instead of the enabling tool of either end (`chain-plan.ts:356-358`).
- Raise or report the record projection caps: carriers stop at 12 per record (`records.ts:166,202`) and records at 800 (`records.ts:13`), and a chain beyond them vanishes without a marker.
- Publish complaint severity, break quote and residual damage, or keep them explicitly unpublished as `complaintBreakPlan` does (`chain-plan.ts:543-558`; `history-desk.tsx:576-578,598-600`).
- Expose carryover hop stamps from the carryover slice (`protocol.ts:2243`) instead of flattening it client-side (`carryover-plan.ts:166-190`).
- Expose downstream starvation from work-order blockers and settled refusals (`work-orders-desk.tsx:137-139`).
- Keep engine models engine-owned: the map displays persisted carriers and never recomputes a loss (`chain-plan.ts:3-11`).

## Accessibility

- Keyboard: hop rows and origin rows are buttons with `fb-focus` (`chain-view.tsx:85,143`), so Tab and Enter work; there is no arrow-key movement between hops in either chain surface (no `onKeyDown` in `chain-view.tsx` or `history-desk.tsx`), and complaint hop rows lack `fb-focus` (`history-desk.tsx:526-533`).
- The chain is a list of rows, not an edge-only graphic, so no meaning lives in an edge or a colour: day, carrier and severity are text (`chain-view.tsx:147-169`) and the second-symptom badge is a word (`chain-view.tsx:94-96`).
- Severity is a text badge rather than a colour (`chain-view.tsx:165-169`) and reads in grayscale.
- Numbers: day and year are labelled (`history-desk.tsx:540-542`), but the standing delta is a bare signed string with no unit (`history-desk.tsx:572-575`).
- Long ids wrap with `break-all` instead of clipping (`chain-view.tsx:90`; `history-desk.tsx:543`).
- Reduced motion: neither chain surface animates, so nothing needs reducing; the prompt's hop-light and chain-break moments do not exist yet.
- Glossary: the glossary dialog exists (`glossary-dialog.tsx:13-29`; `GameScreen.tsx:1165`) but no chain row links carrier, standing or collateral to it.

## Player mental model and learnability

- **Prerequisites:** a failure can reach something other than the thing that broke, and shared resources connect enterprises; a carrier is a stored reference, not a same-day coincidence.
- **Likely misconception:** "Two things broke, so one caused the other." The correction is visible: hops come only from `record.carriers` (`chain-plan.ts:129-146`) and coincident origins are named separately (`chain-view.tsx:311-323`).
- **First success:** today it is opening Chains and seeing an origin with two or more hops or a "Second symptom" badge (`chain-view.tsx:94-96,108-110`); the prompt's first success - break a hop and watch two alerts clear - is unreachable because the break card has no action.
- **Teaching order:** the current surfaces teach carrier -> hop -> inspector; shared capacity -> stored lot -> neighbour -> buyer -> carryover is not represented, since only the complaint chain touches neighbour standing (`chain-plan.ts:500-524`).
- **Safe practice:** practice sessions exist (`history-desk.tsx:436-437`) but the chain surface has no practice-specific affordance and no irreversible outlet to avoid.

## Usability risks

- **A break is assumed to stop everything** - prevention: the card lists Stops and Keeps running (`chain-view.tsx:257-272`); recovery: missing, because no hop freezes after a break and no quote is shown.
- **Coincident failures are read as one chain** - prevention: separate origins in the carrier view; recovery: the complaint view lists repeated notices against one neighbour with no origin grouping (`history-desk.tsx:521-550`), so a repeat looks like a chain of its own.
- **Trust risk: the shown standing delta is not the debit** - prevention: none; the nominal band value (`community.ts:1279`) can exceed the clamped applied change (`community.ts:653-661`) and the inspector labels neither.
- **Trust risk: a chain looks smaller than it is** - prevention: none; the 24-origin cap is silent (`chain-plan.ts:328-337`; `chain-view.tsx:58`).
- **The same name means two maps** - prevention: none; "Chain map" names both the carrier view (`chain-view.tsx:57`) and the complaint view (`history-desk.tsx:507`).

## Emotional experience and pacing

- **Before:** curiosity should arrive as a jolt when a second symptom appears, but nothing on the farm board announces it (`farm-board.tsx:105-111`), and the Chains tab is buried in the Office dialog (`office-dialog.tsx:216-221`).
- **During:** diagnosis works - origin list, hop rows, inspector with carrier, reader and severity - but the break card ends in "Not published" (`chain-view.tsx:253-256`), so the decision has no payoff.
- **After:** no relief and no acceptance; there is no break action, no frozen hop and no downstream clear.
- **Peak and ending:** the peak today is the second-symptom badge plus a residual alternate path (`chain-view.tsx:94-96,273-280`); the ending is the cross-year note (`chain-view.tsx:128-133`) with no boundary map. Remove the flatness by making the break actionable and the terminal node visible.

## Juice and feedback moments

- **Hop appears** (level 1): today the row simply exists with its day and carrier; reduced motion: no change, rows are static; sound: none.
- **Second symptom** (level 2): the only emphasis today, a destructive badge on the origin button (`chain-view.tsx:94-96`); reduced motion: static; sound: none.
- **Chain breaks** (level 3): not implemented - no seal, no ordered dimming, no latch, because the break card cannot act (`chain-view.tsx:241-287`).
- **Standing drops** (level 2): not implemented in the chain; the nearest moment is the destructive colour on a negative counterparty cause (`counterparty-panel.tsx:246-255`).

## Open questions

- Should the carrier chain (`chain-view.tsx:74-305`) and the complaint chain (`history-desk.tsx:496-607`) become one map with one origin vocabulary, or stay separate and be renamed apart?
- How many origins can a student scan before the 24-cap (`chain-plan.ts:14`) should become an explicit "showing 24 of N" with an entity filter?
- Is the nominal complaint standing delta acceptable as a teaching number, or must the applied clamped delta be published before the hop inspector shows any delta at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every hop names its carrier, its reader and the day it started, and the reader is a persisted field rather than the target id.
- [ ] Coincident failures are never drawn as one chain.
- [ ] A break shows exactly which hops stop and which continue, and offers the action that performs it.
- [ ] A settled break marks the hop frozen and names its receipt.
- [ ] Every affected id appears in the alert or the affected list.
- [ ] No outlet, donation, feed or collateral path escapes the same gate.
- [ ] A chain that matures after the year boundary remains visible with its stamps.
- [ ] The origin list says when it is capped.
- [ ] A standing change on the neighbour or buyer card names the complaint or default behind it.

## Core dependencies (out of scope)

- Disease, drift, water, soil, storage and machine behaviour are engine models; the map displays their persisted carriers (`chain-plan.ts:3-11`).
- Buyer standing, refusal codes and sale gates are engine and catalog truth (`community.ts:436-461`; `sale-gate-banner.tsx:35-99`).
- Shared crew, machine and truck capacity are scheduler truth; the chain would read the slots, not compute them (`work-orders-desk.tsx:357-380`).
- Settlement and NAV effects are engine postings; the chain shows them and never recomputes them.
- The applied complaint standing delta and complaint severity are engine values; the UI can only show them if they are published (`community.ts:653-661,1279`).

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The farm board never announces a chain: a herd tile shows heat danger, stale bedding and withdrawal hold (`farm-board.tsx:105-111`) but no carrier count or second-symptom marker, so the only way in is Office -> Chains (`office-dialog.tsx:216-221`) or History -> Chains (`history-desk.tsx:689-690`).
  - The break card is read-only: it lists Stops, Keeps running and Residual (`chain-view.tsx:257-280`) but offers no button, although the office dialog already plumbs `onOpenAction` (`office-dialog.tsx:1232-1235`) and the inspector already resolves a stop action (`chain-plan.ts:356-358`).
  - Terminal nodes are computed and never drawn: `terminalIds` (`chain-plan.ts:245-248`) has no renderer in `chain-view.tsx`, so the sale, refusal, liability or NAV end of a chain is invisible.
  - The origin list is silently capped: `buildChains` slices to 24 (`chain-plan.ts:14,328-337`) and the header prints `chains.length` (`chain-view.tsx:58`), which is the shown count, not the total.
  - "Reader" and "first day" overstate what is persisted: the reader is assumed to be the target record (`chain-plan.ts:221`) and the day is the source record's day, falling back to the target's (`chain-plan.ts:212`), not the day the carrier appeared.
  - The complaint hop's standing delta is nominal, not applied: the slice value comes from `complaintStandingDelta(kind)` (`community.ts:1279,192-199`), while the engine actually clamps and records `appliedDelta` (`community.ts:653-661`); the inspector shows the nominal number as "Standing delta" (`history-desk.tsx:572-575`).
  - The complaint break's "Keeps running" is inferred from sharing the same neighbour (`chain-plan.ts:552-554`), not from a persisted continuation, and no hop freezes after a break, so there is nothing to confirm.
  - The linked-records panel next to the chain desk still matches id text (`office-links.ts:13-40,93-108`; `office-dialog.tsx:492-519,959-962`), which is exactly the coincidence shortcut the chain view refuses; a player can see both answers on one screen.
  - Two surfaces share the name "Chain map" with different vocabularies: record carriers (`chain-view.tsx:57`) and complaint notices (`history-desk.tsx:507`), with no cross-reference between them.
  - Downstream starvation is missing: the Work orders paused rail knows paused days, machine hold and auto-cancel (`work-orders-desk.tsx:383-450`) but never names the order or enterprise that is starved.
  - Carryover is not a chain: `desks.carryover` is `unknown` (`protocol.ts:2243`) and is flattened into key/value rows (`carryover-plan.ts:166-190`; `finance-desk.tsx:1332-1437`), so no hop, carrier or stamp survives the boundary.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the chain map, hop inspector and break card render in the office dialog (`office-dialog.tsx:245`, `chain-view.tsx:22-305`); the break card is still read-only and terminal nodes are still unrendered.
