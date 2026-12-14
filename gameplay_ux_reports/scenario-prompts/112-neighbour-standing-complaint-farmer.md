# Neighbour-standing complaint - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/112-neighbour-standing-complaint-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk shows standing bands, complaint counts and counterparty history, and the spray tool already enforces drift risk with `get_drift_risk` as the enabling tool, but there is no drift-risk card before a pass, no complaint or donation card, no sale-block banner, and no standing-recovery path in the UI.

## What the prompt asks for

- See risk before spraying: wind, buffer distance, neighbour sensitivity and a drift-risk band for the pass about to be booked.
- Choose well: spray now, shift the pass, change the product, or talk to the neighbour first.
- Handle complaints: each names the activity, date and buffer, and costs standing.
- Live with standing: bands gate sales, shared equipment and invitations; some outlets are blocked until a complaint is resolved.
- Donate honestly: the food-bank outlet retires a lot that cannot be sold, changes standing and mints no cash.
- Recover: mitigated drift and timely donations restore standing through a documented path that carries into next season.
- Guided surfaces: Neighbours desk, town map with buffer rings and wind arrow, complaint inbox, donation card, sale-block banner; suggestion cards; journal and inbox results.
- Manual: community and market tool groups (spray with buffer, complaint response, donation, standing) with entity pickers.
- AI cockpit: standing and complaint calls, their deltas, and rejected calls with codes.
- Warnings: wind shift, bloom and pollinators, buffer shortfall, complaint threshold, sale block, equipment access.
- Never hide who complained and why, that a donation pays no cash, or that a neighbour's private state is not yours to see.
- Progression: one neighbour and one spray pass, then the first complaint, the food bank, the co-op, and a season standing summary.
- Accessibility: equivalent list view for the map, wind arrow with text direction and speed, standing as words plus icons, metres and dates, plain text complaint threads, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing band per neighbour with history | yes | partial | partial | `neighbours-desk.tsx:26-33,79-93,356-376`; band reasoning `counterparty-plan.ts:201-213`; history `counterparty-panel.tsx:227-270` |
| Complaint count and response cue | partial | partial | partial | `neighbours-desk.tsx:82-83,128-133,238-240` counts complaints; no response verb surfaced |
| Drift-risk card before a pass | no | partial | no | `get_drift_risk` (`community.ts:1864-1940`) is an unmapped specialist row; `spray_field` enforces drift (`field-work.ts:391-412`) |
| Wind, buffer gap, downwind neighbour named | no | partial | no | `field-work.ts:374` documents `bufferM`; the risk payload has wind and neighbours but no card renders it |
| Plan a pass window / choose product | partial | partial | no | Generic spray form (`action-catalog.ts:105-114`); `field-pass-planner.tsx:201-270` covers stone survey and weed window only |
| Complaint card with apologize / repair / dispute | partial | yes | no | `respond_to_complaint` (`community.ts:1748-1860`) specialist-only; no card |
| Donation card: lot, food bank, standing effect, "pays no cash" | partial | yes | no | `donate` (`community.ts:1380-1440`) appears via the quick-action filter (`neighbours-desk.tsx:28,254-261`); no card |
| Sale-block banner naming outlet and remedy | no | no | no | `market-desk.tsx` shows standing hints only (`:42`); no block banner |
| Shared-equipment access band | partial | partial | no | Co-op records listed (`neighbours-desk.tsx:266-267`); no access band card |
| Town map with buffers and wind arrow, plus list view | no | no | no | No neighbour map; `farm-board.tsx:157-181` maps fields only |
| Standing persists across seasons, board shows band | partial | partial | partial | Standing strip `neighbours-desk.tsx:356-376`; persistence is engine state, not shown |
| Suggestion cards for wind shift / complaint | no | no | no | `suggestions.ts:97-341` has no neighbour branch |
| Journal/inbox line with cause and delta | partial | partial | partial | `appendJournal` (`language.ts:132-153`); no neighbour-specific line |
| Donation retires a lot once | no | partial | no | Engine refusal only; no retirement record in the UI |
| Empty state | partial | no | no | "No neighbour or community records match." `neighbours-desk.tsx:320-322` |
| Rejected call with code and next action | yes | yes | partial | `outcome-banner.tsx`; `language.ts:3-38` |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- No drift-risk card before a spray. `get_drift_risk` returns wind, direction, distance risk, `sprayDriftDecision`, crop neighbours, water setback and the enabling tool (`community.ts:1864-1940`), but it is an unmapped specialist row; the only place drift appears is a refusal from `spray_field` (`field-work.ts:391-412`).
- The spray form exposes `bufferM` only as an optional raw input inside "More options" (`action-dialog.tsx:189-198`); there is no buffer ring, no wind arrow and no "12 m of a 30 m label" comparison.
- No complaint card: `respond_to_complaint` (`community.ts:1748-1860`) is reachable only through the tool index, and the three options (apologize, repair, dispute) are not presented as choices.
- No donation card: `donate` can surface as a quick action (`neighbours-desk.tsx:254-261`) but the form does not say the lot is retired once or that no cash is minted; the "pays no cash" line exists only in the tool description.
- No sale-block banner. Neighbour standing does not appear beside a blocked sale in `market-desk.tsx`, and the co-op outlet is not named.
- No shared-equipment access band on the equipment or neighbours desk.
- No town map. `farm-board.tsx:157-181` has no houses, buffer rings or wind arrow, and no list equivalent.
- Standing is shown but its slope is not: `BANDS` and `outlook` (`neighbours-desk.tsx:26-33,88-93`) describe the current level, not "earned slowly, lost fast" or the next threshold.
- No season standing summary; the strip is current-state only (`neighbours-desk.tsx:356-376`).
- No suggestion card for a wind shift or an open complaint (`suggestions.ts`).

## Proposed UX

- **Neighbours desk header**: `Standing: 3 Friendly · 1 Strained` plus `Open complaints: 1` as chips; the town summary first, the record list second.
- **Drift-risk card** at the top of the spray booking: a wind arrow (SVG, with `14 mph from the SW, toward the orchard` as text), `Buffer: 12 m of a 30 m label`, a risk word `High`, and the affected neighbour names. Three verbs: `Shift the window`, `Reduce boom`, `Proceed and accept the risk`.
- **Plan-a-window panel**: the next three favourable slots from the engine, each with wind, buffer and a `Book this window` button.
- **Complaint card** in the Neighbours desk: what happened, when, distance, buffer applied, and three plain buttons `Apologize`, `Repair`, `Dispute` - the last requiring map evidence and showing what evidence exists.
- **Donation card**: lot, food bank, `Retires the lot once`, `Standing +N (bounded)` and the explicit line `Pays no cash`.
- **Sale-block banner** on the Market desk: `Blocked: co-op delivery - open complaint with the orchard. Settle it or use the food bank.` with links to both.
- **Shared-equipment card**: the co-op's access band and what would raise it.
- **Standing board**: one row per neighbour and outlet with band, a small sparkline of history, the next threshold and the trend word (`Rising`, `Falling`, `Flat`).
- Primary flow: Neighbours -> spray booking -> drift card -> shift window -> book -> clean pass -> later a complaint -> respond -> band moves -> sale reopens.

## Data and server needs

- A typed `CommunityDeskView` in `protocol.ts` (`community` is already declared at `:937-941` but only `reputation`, `regulatorStanding`, `coop`): `neighbours[] {id, name, standing, band, history[], nextThreshold}`, `drift {windMs, windDirectionDeg, bufferRequiredM, bufferUsedM, riskBand, affectedNeighbourIds[], decision}`, `complaints[] {id, neighbourId, kind, day, distanceM, bufferM, status, options[]}`, `donations[] {lotId, foodBankId, standingDelta, cashCents: 0, retired}` , `saleBlocks[] {outletId, reason, neighbourId?, complaintId?, remedyTool}`.
- Map `get_drift_risk`, `respond_to_complaint`, `donate`, `trade_with_neighbour` and `negotiate_lease` into `action-catalog.ts` with neighbour/field targets and previews.
- `PreviewResult.details` for a spray: drift band, affected neighbour, buffer gap, likely standing delta; for a donation: bounded goodwill and `cashCents: 0`.
- The complaint thread must expose only published standing bands, never a neighbour's private score or records.
- Persist standing history across seasons in the engine; the UI reads the band and trend, not the private number.

## Accessibility

- The map has a fully equivalent list view; the wind arrow carries a text direction and speed.
- Standing bands are words plus icons, never color alone (`neighbours-desk.tsx:186` already shows a word band via `RiskBadge`).
- Distances in metres, dates spelled out, money `tabular-nums`.
- Complaint threads are plain text with a clear sender.
- Reduced motion removes the map wind animation; values remain.
- 8th-grade copy; drift, buffer and standing explained on first use and added to `glossary.ts` (Setback already at `:409`).

## Player mental model and learnability

- **Prerequisites:** a farm sits inside a community, and spray moves with the wind.
- **Likely misconception:** that neighbours only matter after something goes wrong, or that donations buy permanent forgiveness. The board must show both slopes - slow gain, fast loss - with the trend word and history.
- **First success:** avoiding a complaint by shifting a pass into a better window.
- **Teaching order:** read the risk -> plan the pass -> handle the first complaint -> donate -> recover standing.
- **Safe practice:** practice mode; donations and responses are previewed and visible, and nothing is irreversible without confirmation.

## Usability risks

- **Drift is blamed on the neighbour** - prevention: the complaint names your activity, date and buffer; recovery: a map replay of the pass.
- **A donation is assumed to mint standing forever** - prevention: the card states the bounded effect; recovery: history shows diminishing returns.
- **A neighbour's private state leaks** - prevention: only published bands appear; recovery: a source label explains.
- **A sale block looks random** - prevention: the banner names the neighbour and the remedy; recovery: the complaint card links to the response.
- **Trust risk: a complaint is read as a fine already paid** - prevention: show whether standing moved, cash moved, or both; recovery: the journal line reconciles.

## Emotional experience and pacing

- **Before:** warmth toward the town and a little caution about the wind.
- **During:** care while choosing between honesty, money and goodwill.
- **After:** belonging when a relationship is repaired; regret when it is not.
- **Peak and ending:** the peak is a repaired relationship and a reopened outlet (level 3); the ending is the season standing board. Remove the feeling that the town is a faceless penalty: every complaint has a person, a place and a way back.

## Juice and feedback moments

- **Standing moves** (level 1): the neighbour row steps to its new band with a delta and a cause; reduced motion: static delta; sound: none.
- **Complaint filed** (level 2): a calm card settles on the neighbour with the response options; reduced motion: static card; sound: one low note, opt-in.
- **Relationship repaired** (level 3): the standing chip warms a band and the history line closes; reduced motion: static chip; sound: a soft warm tone, opt-in.

## Open questions

- Should neighbours be named characters with faces, or rows with standing and a line of dialogue?
- How much of the town should be simulated off-screen versus shown on the map?
- Is the food bank the right alternative outlet, or should there be a second donation path?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Drift risk names the wind, the buffer gap and the downwind neighbour before a pass is booked.
- [ ] A complaint states the activity, date, distance and buffer.
- [ ] A blocked sale names the outlet and the remedy.
- [ ] A donation retires the lot once, changes standing, and mints no cash.
- [ ] Standing persists into the next season and the board shows the band, not a private score.
- [ ] The food-bank outlet is visible as the documented alternative when every sale is blocked.

## Core dependencies (out of scope)

- Drift risk from wind, geometry and neighbour state is engine math; the UI displays its band and factors.
- Standing bands, complaint consequences, sale blocks and donation effects are engine rules.
- Shared equipment access and the food-bank outlet are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - No drift-risk card before a spray. `get_drift_risk` returns wind, direction, distance risk, `sprayDriftDecision`, crop neighbours, water setback and the enabling tool (`community.ts:1864-1940`), but it is an unmapped specialist row; the only place drift appears is a refusal from `spray_field` (`field-work.ts:391-412`).
  - The spray form exposes `bufferM` only as an optional raw input inside "More options" (`action-dialog.tsx:189-198`); there is no buffer ring, no wind arrow and no "12 m of a 30 m label" comparison.
  - No complaint card: `respond_to_complaint` (`community.ts:1748-1860`) is reachable only through the tool index, and the three options (apologize, repair, dispute) are not presented as choices.
  - No donation card: `donate` can surface as a quick action (`neighbours-desk.tsx:254-261`) but the form does not say the lot is retired once or that no cash is minted; the "pays no cash" line exists only in the tool description.
  - No sale-block banner. Neighbour standing does not appear beside a blocked sale in `market-desk.tsx`, and the co-op outlet is not named. - likely addressed - verify
  - No shared-equipment access band on the equipment or neighbours desk.
  - No town map. `farm-board.tsx:157-181` has no houses, buffer rings or wind arrow, and no list equivalent.
  - Standing is shown but its slope is not: `BANDS` and `outlook` (`neighbours-desk.tsx:26-33,88-93`) describe the current level, not "earned slowly, lost fast" or the next threshold.
  - No season standing summary; the strip is current-state only (`neighbours-desk.tsx:356-376`).
  - No suggestion card for a wind shift or an open complaint (`suggestions.ts`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
