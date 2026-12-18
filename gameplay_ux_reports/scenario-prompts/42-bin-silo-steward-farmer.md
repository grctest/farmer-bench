# Bin-and-silo steward farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/42-bin-silo-steward-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — a capable storage read-out, an incomplete stewardship loop.** The Storage desk publishes structures with capacity/used and status (`src/_astro/src/components/game/storage-desk.tsx:643-705`), a risky-lot table with moisture, days held with limit, wet hours, heating and sample-grade words (`src/_astro/src/components/game/storage-desk.tsx:811-881`), and a lot passport with quantity, grade, holding temperature/RH, ventilation, mycotoxin index and silo-heating flag (`src/_astro/src/game/lot-quality.ts:378-443`); the sale estimate itemises moisture, dockage, bin mixing and an engine-quote haircut (`src/_astro/src/game/sale-estimate.ts:36-144`). Missing are the bin-as-living-thing mechanics: no aeration action or fan-hours/cost estimate, no prep drawer showing its multiplier and cost before posting, no per-bin repair quote with a spoilage consequence, no wet-holding clock on the bin tile, and no estimate-vs-settled aeration result. The player knows a lot is risky; they cannot yet air, prep or repair it through a purpose-built surface.

## What the prompt asks for

- A Storage desk with bin strip, lot passport per bin, Aerate panel, Prep drawer, Safety card (heating/mycotoxin/failed asset) and Delivery wizard.
- Know every lot: moisture, temperature risk, days held, grade and value in one place.
- Prep before fill: clean and bait a bin, with prep multiplier and cost shown before posting; requires empty bin.
- Move grain safely: store/transfer, refusing wet/dry mixing warnings; aerate to equilibrium with honest value change.
- Watch wet-holding clocks; fix failed bins with one repair quote; sell with grade/dockage read on the ticket and outlets compared.
- Pickers with context (bin fill/moisture, lot quantity, outlet moisture limit); bounded fan hours, sale quantity and bait with cost stated.
- In-dialog receipt for aeration/prep/repair/sale with settled moisture and value plus "Do another bin".
- Estimate vs settled: fan hours and target estimates before the night, settled shrink/grade after; reason for grade loss or sale refusal never hidden.
- Keyboard bin strip → passport → action → dialog, non-colour badges, tabular units, table view, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form or a flat fact; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage desk / structure status | yes | yes | no | `storage-desk.tsx:643-705`; `STORAGE_KIND` filter `21`, `563-565`. |
| Bin strip tiles (fill, moisture, days held, risk) | partial | partial | no | Structure list with used/capacity `src/_astro/src/components/game/storage-desk.tsx:655-705`; risky-lot table `811-881`; no combined tile strip. |
| Lot passport (qty, moisture, grade, days, risk sentence) | yes | yes | no | `storageLotPassport` `src/_astro/src/game/lot-quality.ts:378-443`; hints `src/_astro/src/components/game/storage-desk.tsx:956-958`. |
| Wet-holding clock with band / gradient | partial | partial | no | Wet hours printed without limit `src/_astro/src/components/game/storage-desk.tsx:873-875`; limit only on selection `287-303`. |
| Mycotoxin / heating / failed flags | partial | partial | no | Risk words and flags `src/_astro/src/components/game/storage-desk.tsx:811-881`, `300-313`; `lot-quality.ts:395-397`. |
| Aerate panel with fan hours / cost / estimate | no | no | no | No `aerate` action in `src/_astro/src/game/action-catalog.ts`; no panel. |
| Prep drawer with multiplier and cost | partial | partial | no | `prepAction`/`protectAction`/`repairAction` `src/_astro/src/components/game/storage-desk.tsx:623-625`; no multiplier preview. |
| Store / move with moisture-spread warning | partial | partial | no | `store_grain` `src/_astro/src/game/action-catalog.ts:752`; `mixingWarning` `src/_astro/src/game/lot-quality.ts:264`. |
| Failed bin repair quote + spoilage consequence | partial | partial | no | `repairQuote` `src/_astro/src/game/machine-dossier.ts:279`; equipment-desk quote `src/_astro/src/components/game/equipment-desk.tsx:761-783`; no bin-specific tile. |
| Delivery wizard with outlet comparison | partial | partial | no | `haul-settle-wizard.tsx:34-40`; `destinationBoard` `src/_astro/src/game/haul-plan.ts:154`; ranked net marked "not published" `destination-board.tsx:177-184`. |
| Sale ticket: grade, moisture, dockage, fees, net | yes | yes | no | `estimateSale` `src/_astro/src/game/sale-estimate.ts:36-144`; typed price ignored `src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`. |
| Estimate vs settled result after night | partial | partial | no | Projected moisture on sale `sale-estimate.ts:66-78`; no separate settled aeration posting. |
| In-dialog receipt with "Do another bin" | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no aeration/prep-specific lines. |
| AI storage view with deltas and codes | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / table view / 360 px | partial | partial | n/a | Native buttons, worded risk, `tabular-nums`; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No aeration surface.** There is no `aerate` action in the client catalog and no fan-hours/cost/equilibrium panel, so the core "air the bin and watch value change" loop is absent.
- **No bin strip as described.** Structures and lots are in separate lists (`storage-desk.tsx:643-705`, `886-963`); there is no tile combining fill bar, moisture, days held, risk badge and grade tag with a click-through passport.
- **Prep has no multiplier preview.** `prepAction` is a quick action (`storage-desk.tsx:623-625`) with no empty-bin check, bait cost or prep-quality explanation before posting.
- **Failed-bin consequence is elsewhere.** Repair quotes and downtime live on the equipment desk (`equipment-desk.tsx:761-783`), not on a bin tile with a spoilage multiplier and one quote.
- **Wet clock lacks urgency on the tile.** Hours are printed without the limit (`storage-desk.tsx:873-875`); the limit appears only after a record is selected.
- **Estimate and settled are not paired.** Projected moisture appears on the sale estimate (`sale-estimate.ts:66-78`) but there is no aeration estimate followed by a separate settled moisture/value line.
- **IDs on the surface.** Structure and record ids render in `font-mono` (`storage-desk.tsx:848`, `916`, `937`).

## Proposed UX

Reuse the Storage desk, lot passport, grain sale wizard, destination board and shared receipt; reshape the desk into a **bin strip + passport** flow rather than adding a new desk.

- **Bin strip:** one tile per bin with name (not id), fill bar, lot moisture, days held with limit, a named risk badge (ok/watch/heating/failed) and a mini grade tag; selecting opens the passport. A table toggle carries the same fields for screen readers.
- **Lot passport:** keep `storageLotPassport` (`lot-quality.ts:378-443`) with an added one-sentence risk explanation, holding value labelled "holding value" (distinct from the settled ticket), and a handling history that pairs each estimate with its Night result.
- **Prep drawer:** empty-bin check first ("This bin is not empty — move the lot first"), bait toggle with its cost stated before flipping, owner hours, and the prep quality/multiplier that will apply; receipt keeps the single posting.
- **Aerate panel:** lot, current and target moisture, fan hours bounded and defaulted from the moisture gap, estimated energy cost and expected value change, with a fixed "estimate until the night settles" note; the receipt shows settled moisture and value separately. If the engine publishes no fan-hours estimate, show "unavailable" rather than inventing one.
- **Safety card:** heating, mycotoxin suspicion and failed asset, each with cause and one action; a failed bin shows the spoilage consequence in words and a single repair quote that states why it cannot run if blocked.
- **Delivery wizard:** keep outlet comparison (`destination-board.tsx:177-184`) with each line marked estimate or settled; a lot above an outlet limit is grouped under "Not accepted" with the limit written out.
- **Receipt:** reuse the shared receipt (`action-dialog.tsx:492-506`, `1129`) with settled moisture, value line, energy/repair cost and "Do another bin".
- **Mode fit:** Guided Farm at juice 2 (delivery ticket settles at 3); Manual at level 1; AI cockpit at 0–1 with call, moisture/wet-holding delta and rejection code.

## Data and server needs

- Publish an aeration action with fan-hours bounds/default, energy cost and expected moisture/value change; publish the settled Night result as a separate dated line.
- Publish prep multiplier, bait cost and empty-bin requirement; publish a per-bin repair quote and spoilage factor.
- Publish wet-holding limit on every tile row, plus an explicit "not published" state that keeps the badge at watch, never ok.
- Publish outlet moisture limits and grade/dockage on the delivery ticket; keep ranked-net honesty where the engine does not publish it (`destination-board.tsx:177-184`).
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; moisture, grade and value survive redaction.

## Accessibility

Full keyboard path: map → Storage desk → bin tile → passport → action → dialog → confirm, focus trapped and restored (`action-dialog.tsx:166`); bin strip navigable by arrows. No colour-only risk: each badge has a word and an icon (thermometer, drop, wrench). Units %, bu, $/bu, days, kWh with tabular figures. The bin strip switches to a table with the same fields. Reduced motion stops the fill-bar animation; settled numbers appear at once (`global.css:216`). At 360 px the strip goes one tile per row, passport and aerate panel stack, no overflow, tiles and dialog buttons are 44 px targets, axe-clean on the passport and aerate dialog, and the moisture dial carries a text value.

## Player mental model and learnability

- **Prerequisites:** grain can spoil; moisture and heat drive spoilage; air movement dries and cools; selling depends on quality.
- **Likely misconception:** grain in a bin is finished. The passport must show moisture changes, advancing clocks and falling grade.
- **First success:** aerating one lot and seeing moisture and value settle in the right direction.
- **Teaching order:** read passport → aerate → prep → move → watch a clock → repair → sell.
- **Safe practice:** practice mode with one safe bin; aeration reversible; delivery previewed and cancellable before confirming.

## Usability risks

- **Aeration estimate read as a promise** - prevention: target labelled estimate, Night result separate; recovery: passport history pairs estimate and settled.
- **Wet clock ignored until grade falls** - prevention: counter and band names on the tile; recovery: safety card names lot and action.
- **Failed bin repaired twice** - prevention: idempotent action, quote against asset state; recovery: journal links the single receipt.
- **Bin value trusted while ticket disagrees** - prevention: "holding value" label and settlement ticket; recovery: wizard reconciles both lines.
- **Unpublished clock read as safe** - prevention: "not published", badge stays watch; recovery: safety card names lot and aerate action.
- **Repair disabled with no reason** - prevention: "needs $X; you have $Y" under the button; recovery: quote stays visible, journal links receipt.
- **Aeration cost read as final before night** - prevention: energy marked estimate; recovery: history shows estimate vs settled.

## Emotional experience and pacing

- **Before:** responsibility — the crop is in your hands now.
- **During:** watchful, patient work — checking, airing, waiting for the clock.
- **After:** relief when the bin is stable and the ticket matches; a sting when a lot loses grade.
- **Peak and ending:** a bin that stays sound through a hot week is the peak; last lot sold with the storage recap is the ending. Remove helplessness: every risk has a visible cause and an action.

## Juice and feedback moments

- **Aeration settles** (level 2): moisture dial moves to settled value, value line updates; reduced motion: final numbers with brief highlight; sound: low fan hum that fades, opt-in.
- **Bin prepped** (level 2): prep chip turns "ready", multiplier note appears; reduced motion: static chip; sound: none.
- **Risk clears** (level 2): safety card steps watch → ok with reason; reduced motion: static card; sound: one soft tone, opt-in.
- **Delivery ticket settles** (level 3): base, discounts and net count down line by line; reduced motion: final ticket; sound: none.

## Open questions

- Should the wet-holding clock be a hard countdown or a risk gradient — and does a countdown make storage feel like a timer game, when the current table shows only hours?
- Is the bin strip the right place for grade, or should grade live only on the passport as it does today?
- How much of the drying-vs-aerating choice belongs here before it becomes the dryer's job, given neither surface has an aeration action today?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Every bin shows moisture, days held and a named risk state, not just a colour.
- [ ] Aeration shows cost and expected change as estimate before, settled result after the night.
- [ ] Prep requires an empty bin and shows cost and effect before posting.
- [ ] A failed bin shows the spoilage consequence and one repair quote.
- [ ] The delivery ticket itemises grade, moisture, dockage and fees with estimate/settled markers.
- [ ] No raw tool name, engine id or JSON on strip/passport/ticket; entities named.
- [ ] Fan hours, sale quantity and bait are bounded, unit-labelled and defaulted.
- [ ] Moisture, days held, risk and outlet limits sit beside the choice; holding value distinct from settled ticket.
- [ ] An action ends in an in-dialog receipt; a test names it: aerating moves the estimate and the night posts a separate settled line.

## Core dependencies (out of scope)

- Grain shrink, heating and spoilage math is engine authority; the UI displays it.
- Prep multipliers, aeration equilibrium, wet-holding clocks and failed-asset factors are engine models.
- Elevator grading, dockage and settlement are engine truth; the UI never recomputes them.
- Bin capacity and infrastructure condition are engine state.
