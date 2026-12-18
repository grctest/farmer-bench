# Feedlot finishing farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/103-feedlot-finishing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a strong safety spine and a weak economics preview. The Animals desk publishes a species-aware Herd page whose feedlot profile gets exactly the tabs the prompt wants — home, feed, batch, grazing, health, sell, history — and pointedly no breeding tab (`src/_astro/src/game/herd-plan.ts:1091-1097,1153-1156`), with full arrow/Home/End keyboard handling on the tablist (`src/_astro/src/components/game/animals-desk.tsx:1961-1979,2005-2033`). A shared `SaleGateBanner` checks standstill, quarantine, withdrawal and movement certificate in engine order and names each block (`src/_astro/src/components/game/sale-gate-banner.tsx:48-141`, `src/_astro/src/game/herd-plan.ts:807-901`). The ration card shows completeness, missing components and the transition clock with days left (`animals-desk.tsx:567-667`). Missing: no pen-card grid with capacity bar and readiness badge, no purchase preview with opening weight, no ration cost/expected-gain preview, no liveweight/dressing/carcass split on a ticket, no pen close-out margin, and movement certificate is `not-published` in the observation (`herd-plan.ts:892-898`).

## What the prompt asks for

- Buy feeders with class, head, weight, age, health and price visible, plus the destination pen.
- House safely: capacity, bunk space, water and arrival standstill visible before the truck unloads.
- Feed for gain: build a complete ration, watch intake, heat and bunk space, and avoid a costly switch.
- Watch the pen: lame, sick, off-feed or crowded animals appear early with a reason and an action.
- Sell at weight: liveweight, grade, fees and gate (withdrawal, certificate, standstill) on one ticket.
- Close a pen and reconcile gain and margin before starting the next batch.
- A Cattle card and Feedlot screen with Pens, Feed, Health, Sell and History tabs, pen card with head/weight/days on feed/gain, suggestion cards and journal lines.
- Sale dialog shows head, liveweight, dressing percentage, grade, fees, gate and net before and after; confirm names "Sell 120 head at 612 kg live".
- Full keyboard path, no colour-only health/readiness, units (head, kg, kg/day, FCR, $/cwt), text/table alternatives, reduced motion, glossary for FCR/bunk/step-up/grid/carcass yield.
- 360 px one-column pen passport and sale dialog, 44 px targets, axe-clean.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Feedlot screen with correct tabs | yes | n/a | no | `herd-plan.ts:1091-1097` feedlot tabs; `animals-desk.tsx:2005-2033` tablist with arrow keys; mounted via `office-dialog.tsx:98-102` |
| Herd page with sale gate first | yes | partial | no | `animals-desk.tsx:1998-2002` `SaleGateBanner` above tabs; `sale-gate-banner.tsx:48-141` |
| Pen card grid with capacity, weight, readiness badge | no | partial | no | `animals-desk.tsx:2060-2067` feed tab shows `RationCard`; `BatchPanel` `:1341-1387` shows avg weight; no pen grid in `farm-board.tsx:480-585` |
| Buy feeders with age, opening weight, pen preview | no | partial | no | Shop/Animals quick actions in `animals-desk.tsx:191-192` tool filter; no purchase-specific preview or "no breeding" line beyond tab omission |
| Ration completeness, missing components, switch clock | yes | partial | no | `animals-desk.tsx:567-667`, missing list `:638-646`, switch role=status `:647-659`; `herd-plan.ts:1505-1558` |
| Ration cost and expected gain dip before confirm | no | no | no | `rationLines` (`herd-plan.ts:1560-1610`) shows components, completeness, days on ration; no cost/gain figures |
| Health flags with reason and action | partial | partial | no | `animals-desk.tsx:1831-1859` `AlertBlock`, treatment clocks `:963-977`; no lameness/off-feed pen card with action |
| Sale gate checks withdrawal, standstill, certificate | yes | yes | no | `herd-plan.ts:855-901`; certificate deliberately `not-published` `:892-898`; `sale-gate-banner.tsx:17-38` clock kinds and status words |
| Liveweight / dressing / carcass on ticket | no | partial | no | `productionRows` show `Avg weight` (`animals-desk.tsx:1935-1945,1314,1345`); `cullQuote` `:1924`; no dressing/carcass split |
| Sale confirm names deal | no | partial | n/a | Generic `action-dialog.tsx:115,492` receipt; no target-weight gauge or deal-naming confirm |
| Close-out receipt with margin per head | no | no | no | `season-recap.ts:796-911` per-enterprise money, no batch close-out; `herd-plan.ts` history tab has no margin reconciliation |
| Second batch invariants and NAV | partial | partial | no | `season-recap.ts:874` `enterpriseMoney`; NAV settled row `:210`; no per-batch invariant test surface |
| Disabled sale with visible reason | yes | partial | no | `sale-gate-banner.tsx:97-129` Badge + detail + remedy action; `STATUS_LABEL` `:23-28` |
| Suggestion cards (pen ready to sell, health) | partial | n/a | no | `suggestions.ts:151-168` "Feed a herd", `:257-271` "Check the herd"; no pen-readiness suggestion |
| Glossary for FCR, bunk, step-up, grid, carcass | no | no | no | `glossary.ts:174` withdrawal, `:285` standstill, `:224` TMR; no FCR/bunk/finishing entry |

## Gaps

- `src/_astro/src/game/herd-plan.ts:1091-1097` — the feedlot family exists as a species module with the right tabs, but there is no pen-level projection: `animals-desk.tsx:1888-2067` is a single-herd page, not a grid of pens with capacity bars and readiness badges.
- `src/_astro/src/components/game/animals-desk.tsx:567-667` — `RationCard` shows completeness and the switch penalty clock but never a ration cost or expected-gain figure; the prompt's "a ration change costs gain before it pays" is shown only as the words "production dips for N more day(s)" at `:652-657`.
- `src/_astro/src/game/herd-plan.ts:892-898` — movement certificate is explicitly `not-published`, which is honest, but means the prompt's full gate cannot be demonstrated from the current observation.
- `src/_astro/src/components/game/animals-desk.tsx:1935-1945` — the production card publishes `Avg weight` with no sample size and no estimate label, the exact trust risk the prompt names ("average weight looks precise with few animals weighed").
- `src/_astro/src/components/game/sale-gate-banner.tsx:58-65` — remedy actions are resolved by splitting the remedy string on a space and matching `toolName`, so a remedy like `manage_livestock action:standstill_status` may not resolve; the fallback text still states the next step (`:116-119`).
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — receipts are generic; no sale ticket separates liveweight, dressing percentage and carcass weight, and no close-out shows feed cost and margin per head.
- `src/_astro/src/game/glossary.ts` — no FCR, bunk, step-up, grid or carcass-yield entries, so the first-use teaching in the prompt cannot be invoked.
- `src/_astro/src/game/suggestions.ts:103-459` — no "Pen 3 ready to sell — 612 kg average" card; the generic feed/herd cards are the only nudges.
- `src/_astro/src/components/game/farm-board.tsx:480-585` — the farmstead board has fields, herds, buildings and an apiary tile, but no Cattle/feedlot card, so the prompt's "Cattle card on the map" is not present.
- `src/_elysia/app/src/protocol.ts` — no typed pen-level or finishing close-out slice; herd data arrives as snapshots and generic records.

## Proposed UX

- **Cattle card on the farmstead board:** reuse the `HerdCard` pattern (`farm-board.tsx:251`) with head count, average weight and a readiness word; focus/hover inspector already exists (`:409-472`).
- **Feedlot screen:** keep the species tabs (`animals-desk.tsx:2005-2033`) and put a pen grid at the top of Home — one card per pen with capacity bar, head, average weight, days on feed, gain and a readiness badge (icon + word, not colour). Clicking opens the existing `HerdPage`; no new desk.
- **Buy-feeder preview:** extend the Shop/Animals quick action with a Review step naming class, head, price, opening weight, purchase age and destination pen, plus bunk space and water. "Finishing enterprise — no breeding" is a line on the card, and the breeding verb is never offered (already true via `herd-plan.ts:1091-1097`).
- **Ration builder:** extend `RationCard` (`animals-desk.tsx:567-667`) with component pickers from lots on hand, kg bounded to availability, phase defaulting to the current phase, transition days defaulting to the minimum, plus a cost line and the expected-gain dip from the engine. The existing switch `role="status"` block (`:647-659`) becomes the preview of that dip.
- **Health rail:** turn `AlertBlock` (`animals-desk.tsx:1831-1859`) into a lame/sick/off-feed list with an animal picker labelled "Ear tag 4121 — lame", a treatment verb and a withdrawal clock (`TreatmentClockList` at `:963-977`).
- **Sale ticket:** on the Sell tab, show head stepper, liveweight from last weigh, dressing percentage, carcass weight, grade, fees, every gate row from `SaleGateBanner`, and net before/after, with confirm named "Sell 120 head at 612 kg live". The header must show sample size and label the average an estimate until the pen is weighed.
- **Close-out receipt:** the in-dialog receipt (`action-dialog.tsx:115,492`) should show head sold, kg, grade, gross, fees, net, feed cost and margin per head with "Start the next batch" and a pen-history link. Never fabricate a margin the engine does not publish.
- **Plan queue:** stage "receive → step-up → finish → sell" per pen in `PlanTray` (`plan-tray.tsx:15-125`), with wait reasons.
- **Empty state:** "No cattle on feed. The Shop sells feeders; a pen with a full bunk and water is ready for the first batch."
- **Glossary + suggestions:** add FCR, bunk, step-up, grid and carcass-yield entries; add a "pen ready to sell" suggestion that opens the Sell tab.

## Data and server needs

- Project a pen-level view: pen id, head, capacity, bunk score, average weight with sample size and estimate flag, days on feed, daily gain, feed conversion, health flags, withdrawal chip and target weight.
- Project a ration cost and expected-gain readout, including the transition penalty in days and the gain dip from `switchPenalty` (`herd-plan.ts:1505-1558` already reads the clock).
- Publish sale-ticket components: liveweight, dressing percentage, carcass weight, grade, fees, net and every gate check with status and remedy. Keep the honest `not-published` state for the movement certificate (`herd-plan.ts:892-898`).
- Publish a batch close-out with feed cost and margin per head, or an explicit "unavailable" reason.
- Add guided picker labels through `toolLabel` (`tool-labels.ts:51-67`); never show a raw animal id on the pen card — "Ear tag 4121 — lame" is the player-facing handle.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); head counts, kg, cents and days survive.
- No new desk is required — the Feedlot screen, shared sale gate and action dialog are sufficient once the data is projected.

## Accessibility

- Keyboard path: map → Cattle card → Feedlot → pen → dialog → Confirm; the herd tablist already implements arrow/Home/End (`animals-desk.tsx:1961-1979,2022-2024`) — keep that on the new pen grid.
- No colour-only health or readiness: every flag gets icon and word; `STATUS_LABEL` in `sale-gate-banner.tsx:23-28` is the model.
- Units everywhere: "480 head", "612 kg", "kg/day", "FCR 6.2", "$/cwt"; `Facts`/`FieldList` (`animals-desk.tsx:333-349`) use tabular figures — extend to the sale ticket.
- Weight curve and gain chart need text summaries and table toggles; today only a `productionRows` list exists (`:1935-1945`).
- Reduced motion removes scale count-up; settled weight appears at once (`juice.ts:4-16`).
- 360 px: pen passport and sale dialog collapse to one column, gate checklist scrolls in place, steppers/gate rows/confirm are ≥44 px.
- Axe-clean with the Pens grid and sale dialog open; capacity bar and weight gauge carry text values; names match visible labels ("Sell pen", not `sell_livestock`).
- Sample size is text, not colour: "Average of 4 weighed head — estimate".

## Player mental model and learnability

- **Prerequisites:** cattle gain weight from feed; a ration needs more than one ingredient; a sick or stressed animal gains less; sale weight and price decide the margin.
- **Likely misconception:** more feed always means more profit, and a feeder is a cow that can calve. The Feed tab shows the gain response flattening and the pen card states "finishing enterprise — no breeding" with no breeding verb (already true via the tab list).
- **First success:** receiving a pen, feeding a complete ration and seeing average weight climb — `RationCard` completeness and `productionRows` are the existing cues.
- **Teaching order:** buy → receive → ration → feed → weigh → health → sell → close batch.
- **Safe practice:** practice mode with a forgiving pen; sale previewable and cancellable (`action-dialog.tsx:194-198`); ration switch warned before confirm (`:647-659`).

## Usability risks

- **Ration switch without seeing cost** - prevention: switch dialog shows transition days and expected gain dip; recovery: pen history marks the switch and recovery.
- **Liveweight read as sale weight** - prevention: sell card shows liveweight, dressing percentage and carcass weight as separate lines; recovery: ticket itemises them.
- **Pen sold while an animal is under withdrawal** - prevention: gate lists every held animal and blocks the whole pen (`sale-gate-banner.tsx:70-133`); recovery: list links to treated animals and days remaining.
- **Trust risk — average weight looks precise with few weighed** - prevention: show sample size and label the average an estimate until weighed; recovery: a "Weigh pen" action.
- **Calving event in a finishing pen silently absorbed** - prevention: surface it as an anomaly card with pen, tag and engine reason; recovery: support link and batch ledger line.
- **Disabled sale with no visible reason** - prevention: "held: withdrawal 4 days" or "no movement certificate" on the button face; recovery: pen passport keeps the hold list after the dialog closes.
- **Unmeasured bunk/gain shown as zero** - prevention: "not measured — last weighed day 12"; recovery: card offers a weigh or bunk check.

## Emotional experience and pacing

- **Before:** optimism of a truck full of feeders and a full bunk.
- **During:** steady attention — heat, lameness, feed bill — with a spike when a pen hits target.
- **After:** satisfaction at a clean close-out; a knot when a pen loses money.
- **Peak and ending:** first pen sold at target (juice 3, rare and player-caused); batch close-out is the ending (juice 0, evidence surface).
- **Feeling to remove:** grinding. Each pen cycle should teach one new thing.

## Juice and feedback moments

- **Truck arrival** (level 2): pen card fills with head and average weight; reduced motion: final numbers; sound: low truck rumble, opt-in.
- **Weigh day** (level 2): scale settles on average and gain chip updates; reduced motion: final weight; sound: soft scale tick, opt-in.
- **Pen sold** (level 3): ticket and close-out recap appear together; reduced motion: static recap; sound: short auction gavel, opt-in.
- **Health flag** (level 2): calm amber card with animal, sign and action; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces (ration builder, sale Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- Sell pens or individual animals first, and which better teaches the weight-price tradeoff?
- How much grid pricing belongs in the first season? `glossary.ts` has no grid entry today.
- Is finishing interesting without breeding, or does it need a second pen type or custom-feeding contract?
- If the engine allows a breeding action on a finishing herd, should the UI block it, warn, or let it happen and teach from the consequence? Currently the tab is simply absent (`herd-plan.ts:1091-1097`).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A purchased feeder shows age, opening weight and pen before the truck arrives.
- [ ] An incomplete ration is rejected with the missing component named.
- [ ] A ration switch shows transition days and expected gain dip before confirmation.
- [ ] The sale gate checks withdrawal, certificate and standstill and names each hold.
- [ ] Liveweight, dressing percentage and carcass weight are separate on the ticket.
- [ ] A calving event in a finishing pen is surfaced as an anomaly.
- [ ] A second batch can be started and its invariants and NAV hold.
- [ ] No tool name, JSON or raw animal id on pen card, ration builder or sale dialog; "Ear tag 4121 — lame" from a picker.
- [ ] Every number bounded and unit-labelled: head within capacity, kg/head/day within ration band, kg, $/cwt, days; phase defaulted.
- [ ] Deal visible before commitment; sale ends in in-dialog receipt (`action-dialog.tsx:115,492`).
- [ ] Feedlot tabs arrow-key navigable; axe serious/critical clean; 360 px no horizontal overflow.
- [ ] A test names that an incomplete ration cannot reach Review.

## Core dependencies (out of scope)

- Feed conversion at weight, daily gain ceiling, purchase weight and ration evaluation are engine models; the UI displays outputs (`herd-plan.ts:1505-1610`).
- Feeder, fed-cattle and carcass prices and grid rules are catalog/engine truth.
- Sale gate, movement certificates and standstills are engine rules; the UI surfaces reason and next valid action, including `not-published` (`herd-plan.ts:892-898`).
- If the engine cannot produce a pen-level margin, the close-out shows an honest unavailable line rather than a UI estimate.
- The feedlot species module is engine/catalog data; the UI cannot rename a cattle herd into a pen without a projection.
