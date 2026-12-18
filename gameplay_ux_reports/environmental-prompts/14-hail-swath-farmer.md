# Hail swath - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/14-hail-swath-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on exposure hints, not on the spatial event. The only per-field hail signal in the frontend is `hailRiskMultiplier` inside the Field environment board's microclimate line (`src/_astro/src/components/game/field-desk.tsx:1048-1054,1100,1285-1294`), and the glossary has Flood window, Ditch and Culvert but no Hail or Swath entry (`src/_astro/src/game/glossary.ts:324-335,498-511`). The Disaster desk can show an open incident with kind, severity, affected systems, deadline, crew cost, loss per day and a recovery ledger (`src/_astro/src/components/game/disaster-desk.tsx:21-156`), but its response recap is advisory — a score /100 that "never mints cash and never erases an unmitigated loss" (`:158-224`). There is no wind arrow, no swath overlay, no inside/edge/outside per-field marking, no per-field stand damage, no scout/replant/claim dialogs and no harvest attribution of hail loss. The FarmBoard is a card grid, not a spatial map (`src/_astro/src/components/game/farm-board.tsx:475-579`), so even the geometry the prompt wants cannot be drawn. The first success — two neighbouring fields with different damage — has no surface.

## What the prompt asks for

- Wind direction, field locations and hail threat on one map before the storm.
- A landed directional stripe with each field marked inside, edge or outside at its own intensity.
- Per-field stand damage from the hail factor; outside fields showing none.
- Scout, replant and claim verbs driven by each field's number.
- Harvest, revenue and claim reflecting field-specific losses, with field placement explained in the recap.
- A threat cone labelled a probability, and a claim payout labelled an estimate until settlement.
- Replant dialog preselecting the field, showing seed on hand and a bounded unit-labelled seed-rate stepper defaulted to the original rate; claim dialog listing policies by coverage and deductible, never by id.
- In-dialog receipts with `Do another field`; scout confirms with a measured figure.
- A text list equivalent for the map, icon + word intensity, 360 px collapse, 44 px verbs, axe clean.
- Honest `not measured` vs `none - outside the swath`; manual forms and AI cockpit field reads.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a generic chip/score; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wind direction / threat map | no | no | no | `FarmBoard` is a card grid (`src/_astro/src/components/game/farm-board.tsx:475-579`); weather strip has no wind or hail chip (`src/_astro/src/components/game/weather-strip.tsx:103-152`). |
| Per-field exposure factor | partial | partial | partial | `hailRiskMultiplier` printed as a raw `hail ×N` in one microclimate line (`src/_astro/src/components/game/field-desk.tsx:1288-1294`). |
| Inside / edge / outside marking | no | no | no | No swath state in any projection read by the frontend. |
| Per-field stand damage | no | no | no | `fieldStress` shows crust loss and trafficability, not hail (`src/_astro/src/game/crop-plan.ts:73-166`); stand card shows population (`src/_astro/src/components/game/field-stand-card.tsx`). |
| Scout / replant / claim verbs | partial | partial | partial | Replant opens a generic plant form without a `replant` argument (`src/_astro/src/game/action-fields.ts:315-323`); no scout or claim action in the catalog, though insurance claim wizard exists (`src/_astro/src/components/game/insurance-claim-wizard.tsx`). |
| Claim payout as estimate → receipt | no | no | no | Disaster recovery ledger posts ceilings and sources but is about aid, not per-field claims (`src/_astro/src/components/game/disaster-desk.tsx:21-65`). |
| Harvest hail attribution | no | no | no | `attributeLosses` sums loss percentages (`src/_astro/src/game/harvest-attribution.ts:239-289`); `lot-quality.ts:119-147` shows grade/dockage, no hail line. |
| Season placement lesson | no | no | no | `season-recap.ts:393-452` reports farm rain, gap, regime and dome — no hail or exposure comparison. |
| Threat cone uncertainty | partial | partial | partial | Weather strip labels its outlook "estimate · seeded" (`src/_astro/src/components/game/weather-strip.tsx:172-184`); no hail cone to label. |
| Not measured vs outside | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`); no hail state to mark. |
| Text list / named tiles / 360 px | partial | n/a | n/a | FarmBoard has a text inspector, not a data-equivalent list (`farm-board.tsx:573-578`); `FieldTile.label` falls back to id (`src/_astro/src/game/view-model.ts:212-214`). |
| Accessible intensity | no | n/a | n/a | `hail ×N` carries no word or icon (`field-desk.tsx:1292-1293`). |

## Gaps

- **No spatial swath.** `FarmBoard` renders cards in a CSS grid with no coordinates (`src/_astro/src/components/game/farm-board.tsx:529-572`), so wind direction and an inside/edge/outside stripe cannot be shown.
- **No per-field damage state.** Hail appears only as an exposure multiplier (`src/_astro/src/components/game/field-desk.tsx:1292-1293`); there is no stand-before/after, plants lost or intensity band.
- **Response is advisory and flood-shaped.** `respond-incident` and `protect-flood-assets` are the closest verbs (`src/_astro/src/game/action-catalog.ts:1549-1567`); `ResponseRecap` denies cash and loss removal (`src/_astro/src/components/game/disaster-desk.tsx:218-221`), so it cannot carry a claim estimate or a replant comparison.
- **No scout/claim verbs.** The insurance claim wizard is a generic settlement surface (`src/_astro/src/components/game/insurance-claim-wizard.tsx`), not "file a claim on this field with its loss attached".
- **Harvest story severed.** `attributeLosses` works from loss percentages on linked records (`src/_astro/src/game/harvest-attribution.ts:239-289`) but no hail factor is published to it.
- **Outside fields not explicitly zero.** Nothing says "none - outside the swath", so absence could be read as missing data.
- **Raw ids.** Field rows use monospace ids (`src/_astro/src/components/game/field-pass-planner.tsx:65`; `field-desk.tsx:1219`).

## Proposed UX

- **Hail threat panel in the Weather strip, and a swath section on the Field desk, no new desk.** Threat panel: wind arrow, a "possible path" hatch and a list of fields under it with exposure multipliers, the whole thing labelled an estimate. Until coordinates are published, the swath section uses a field list rather than drawing an approximate map.
- **Per-field damage cards.** Each struck field: `inside / edge / outside` as text + icon, stand before→after, loss in plants and percent, intensity word, and three verbs — Scout, Replant, Claim. Outside fields explicitly read `none - outside the swath`; unmeasured fields read `not measured` with the last scouted figure if any.
- **Scout confirms** with a measured figure that replaces the estimate via a small text swap (`src/_astro/src/components/game/action-dialog.tsx:1043-1102` is the receipt host).
- **Replant dialog** preselected from the damage card and shown as `Elm field · 40 ac · stand 78%`; seed picker lists on-hand stock; seed rate is a bounded unit-labelled stepper (`lb/ac`) defaulted to the field's original rate. Over-draw blocks Review with the shortfall named and a buy path in the same dialog.
- **Claim dialog** lists policies by coverage and deductible, never by id, shows the field loss attached and the payout as an estimate until settlement; the settlement receipt then carries the settled net.
- **Harvest summary** with per-field hail-attributed loss and total; recap compares field placement across seasons.
- **Empty state:** `No hail this season so far. The swath map shows where the next storm would track.`
- **Primary flow:** Weather threat → field list → damage card → scout/replant/claim → receipt → harvest summary → recap.
- **Reused building blocks and mode treatment:** the weather strip for the threat, the farm map's field list equivalent for the swath, `MetricGauge` for the damage meter with an `estimate` tag until scouting, `NotPublished` for a missing exposure multiplier, the action dialog with field/seed/policy pickers for replant and claim, the plan queue and crew panel for scouting orders, the journal/inbox for the per-field event lines, Records for past swaths, the grain sale wizard for settlement and the season recap for field placement. Guided Farm gets the map/list-and-triage flow at level 2; Manual stays brief with field-status and climate forms at level 1; the AI cockpit shows the swath read, each field's damage factor and the response calls in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag struck fields but never file a claim.

## Data and server needs

- Publish wind direction, a threat cone with an `estimate` flag, and per-field exposure multipliers into the weather/field projection (`src/_elysia/app/src/sessions/observation.ts:17-77`).
- Publish a landed swath with per-field state (`inside`/`edge`/`outside`), intensity band, stand before/after, plants and percent lost, and a `not measured` state distinct from `none`.
- Add scout, replant and claim work orders bound to the field and the loss, with an estimated payout that settles (`src/_astro/src/game/action-catalog.ts:1549-1567`).
- Publish a hail factor on harvest lots so `attributeLosses` can attribute by field (`src/_astro/src/game/harvest-attribution.ts:239-289`).
- Publish field display names and policy coverage/deductible labels; keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`).
- Do not draw a swath from `hailRiskMultiplier` alone; it is an exposure hint, not a landed event.

## Accessibility

- Keyboard path: Weather strip → hail panel → field list → damage card → response verb; focus/trap in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Text list is the accessible equivalent of the map; intensity is icon + word, never colour alone; each field's name is its visible label.
- Losses use plants, percent and units with tabular figures; threat cone described as "estimated path" in text.
- Reduced motion: swath draw appears complete and damage count snaps (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: map collapses to its field list, damage verbs keep 44 px targets — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the replant dialog open; scan the new list and disabled seed/buy controls.
- Add glossary entries for Hail swath, Intensity and Exposure multiplier.

## Player mental model and learnability

- **Prerequisites:** hail damages crops and storms move.
- **Likely misconception:** a regional storm hits every field the same. The field list and per-field cards show that location inside the stripe is what matters, and outside fields showing zero is the point.
- **First success:** seeing two neighbouring fields with different damage and understanding why.
- **Teaching order:** threat/wind → swath → per-field intensity → damage → scout → replant/claim → settlement.
- **Safe practice:** practice mode with a drawn swath over a spare field.

## Usability risks

- **A field assumed damaged because the storm was nearby** - prevention: show inside/edge/outside explicitly; recovery: scouting confirms.
- **Claim payout read as certain** - prevention: label it an estimate with deductible; recovery: settlement receipt.
- **Replant chosen on the worst-looking field, not the worst number** - prevention: sort damage cards by loss and show break-even in preview; recovery: the receipt.
- **Outside fields suspected of hidden damage** - prevention: show zero with the reason "outside the swath"; recovery: scout confirms.
- **Missing intensity read as undamaged** - prevention: `not measured` distinct from `none - outside the swath`; recovery: scout verb confirms.
- **Seed stock read as unlimited** - prevention: on-hand seed beside the picker and an over-draw blocks Review with the shortfall named; recovery: buy path in the same dialog.

## Emotional experience and pacing

- **Before:** watchful — a storm is coming and the field list tells where it might go.
- **During:** a sharp, local hit as one field turns bad and the next stays clean, then focused triage.
- **After:** control — each field got a decision and the total is explained.
- **Peak and ending:** the swath landing with the field-by-field reveal; the ending is settlement. Remove helplessness: there is always a scout, a replant comparison or a claim.

## Juice and feedback moments

- **Swath lands** (level 2): the stripe sweeps once and each field tile settles to its intensity; reduced motion: final tiles; sound: one muffled hail burst, opt-in.
- **Per-field damage posts** (level 2): loss numbers settle in loss order; reduced motion: all at once; sound: none.
- **Claim settles** (level 3, earned): payout ticket counts to net and the deductible line dims; reduced motion: final ticket; sound: quiet stamp, opt-in.
- **Scout confirms** (level 1): measured figure replaces estimate with a text swap.
- Keep the damage-reading surface at level 1 (`src/_astro/src/game/juice.ts:4-16`); no celebration on a loss.

## Open questions

- Is a stripe map legible to a student who has never read weather radar, or should the field list lead?
- Should the swath edge be a hard line or a gradient, given intensity is per-field?
- How much of the exposure multiplier should be player-visible at the start?
- Is a claim worth simulating in year one, or is it a year-two verb?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A hail day marks fields inside, edge or outside with a directional stripe.
- [ ] Each struck field shows its intensity and stand loss; outside fields show none.
- [ ] Response verbs are per field and severity drives the comparison.
- [ ] Claim payout is an estimate until the settlement receipt.
- [ ] Harvest summary attributes hail loss field by field.
- [ ] Replant/claim ends in an in-dialog receipt with `Do another field`.
- [ ] Replant preselects the field, shows seed on hand and uses a bounded unit-labelled stepper at the original rate.
- [ ] Claim lists policies by coverage and deductible, never by id.
- [ ] `not measured` is distinct from `none - outside the swath`; text list is the accessible equivalent; 360 px has no overflow and the replant dialog is axe clean.
- [ ] A test names the behaviour: a field outside the swath shows zero damage with its reason and a scout can confirm it.

## Core dependencies (out of scope)

- Swath geometry, per-field intensity and the hail damage factor are engine computation; the UI displays them and must not derive them from `hailRiskMultiplier`.
- Whether field-specific hail is applied to stands and carried to harvest is engine behavior.
- Insurance pricing and claim settlement remain engine authority.
- Field locations and exposure multipliers are engine data; the UI may ask for them but cannot invent them.
