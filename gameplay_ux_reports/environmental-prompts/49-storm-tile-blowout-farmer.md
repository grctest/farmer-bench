# Storm tile blowout - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/49-storm-tile-blowout-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk lists drainage records and infrastructure conditions, and the engine publishes capacity, blowout probability, waterway condition and repair cost, but none of those numbers, the blowout story or the repair dialog reach Guided Farm.

## What the prompt asks for

- A drainage card per field: tile condition, effective capacity in mm/day and sediment status at a glance.
- A storm signal: blowout risk rising with storm intensity, shown as an uncertain band, not a promise.
- A blowout that is real and attributed: capacity drops and the storm that caused it is named.
- A deliberate repair: quote, downtime, capacity restored, receipt reconciling the cost.
- A trustworthy night loop: blowouts are checked each night and the morning card links to the night log.
- A sediment consequence shown as its own line, separate from the tile repair.
- A season summary that compares repairing early with repairing late.
- Honest unavailable states for capacity, probability or quote when the engine has not published them.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drainage record and tile condition | partial | partial | partial | `water-desk.tsx:1143-1214` lists drainage records and asset condition; `drainageFacts` filters keys at `water-desk.tsx:287-291` |
| Effective capacity in mm/day | no | partial | partial | `get_drainage_status` returns it (`infrastructure.ts:919-990`) but there is no `action-catalog.ts` entry |
| Storm blowout risk band | no | partial | no | `stormTileBlowoutProbability` (`tile-drainage.ts:513-557`) is readable only through the Manual tool |
| Blowout event card with before/after | no | no | partial | `tileBlowout` is a boolean record field (`tile-drainage.ts:37`), not a card; no capacity delta anywhere |
| Repair quote and downtime | no | partial | no | `repair_tile` posts the engine cost (`infrastructure.ts:1002-1100`); the Water desk shows no quote |
| Waterway sediment line | no | partial | partial | Waterway condition is returned by `get_drainage_status` (`infrastructure.ts:966-967`); no client line |
| Nightly check traceable | no | no | partial | Night effects are engine-only (`tile-drainage.ts:733-785`); the journal is generic |
| Season early-vs-late comparison | no | no | no | Recap is money/score/decisions only (`season-recap.ts:19-40`) |
| Outlet blocked visible | partial | partial | partial | Destructive badge at `water-desk.tsx:1160-1164`; `outletBlocked` in `tile-drainage.ts:38` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The Water desk's drainage card is a record dump: `outletBlocked`, condition and due day are shown, but there is no capacity meter, no before/after figure and no blowout chip (`water-desk.tsx:1143-1214`).
- `DRAINAGE_KEYS` filters for `tile|outlet|wet|waterway|pond|condition|blocked|control|blowout|inspect` (`water-desk.tsx:65-66`), so a record that reports capacity under another key silently hides it.
- Entity record fields are capped at 14 (`records.ts:125,149-165`), so a detailed drainage record can lose exactly the tile facts the card needs.
- There is no storm alert in the client; the storm and its path are only engine weather (`calibrated-weather.ts:333-340`).
- A blown tile is one boolean in a record; it is not attributed to a storm, has no wet-area figure and no repair call to action.
- `repair_tile` and `get_drainage_status` exist only in the Manual tool browser; Guided Farm has no chore for either (`action-catalog.ts` has no drainage entry).
- The waterway line is absent after a repair, so a repaired field reads as fully healed (`tile-drainage.ts:590-600` restores tiles, not the waterway).
- No glossary entry explains tile, blowout, capacity or sediment; the environment terms cover holding windows and setbacks instead (`glossary.ts:394-431`).
- The morning journal does not group the nightly blowout check, so the player cannot tell a quiet night from a missed event (`feedback.ts:76-113`).

## Proposed UX

- **Drainage card** on the Water desk, one row per drained field: `F-12 · Capacity 8.4 / 12 mm/day` gauge, `Tile condition 72%`, `Sediment: waterway 61%` and a chip `Holding / Blown tile / Outlet blocked`. Capacity is a labelled engine value; a missing one reads `Capacity unavailable - ask field status`.
- **Storm strip** when a storm is forecast: `Storm path crosses F-12, F-14 · Blowout risk: elevated (estimate)` with the drivers in a tooltip ("120 mm rain, 12% slope, old tiles"). The band is estimate-styled and never a percentage promise.
- **Blowout card** in the morning journal, grouped under `Night log`: field, storm name, `Capacity 8.4 -> 1.3 mm/day`, wet area in acres, and a `Repair tiles` button.
- **Repair dialog**: quote, downtime, capacity restored, crew, and a separate line `Tile repair does not restore the waterway` with a link to the waterway line. Confirm names the field; the receipt posts once and the button disables.
- **Night log** section in the History desk: each blowout check with field, result and probability band, so the morning card is traceable.
- **Season recap drainage ledger**: early repairs, late repairs and skipped ones with cost and capacity lost, plus one sentence on the cheapest path.

Primary flow: storm alert -> drainage card -> blown-tile row -> blowout card -> repair dialog -> confirm -> receipt and capacity bar recovery -> waterway line remains.

## Data and server needs

- Promote `get_drainage_status`'s projection (`infrastructure.ts:947-990`) to a typed `TurnContext.desks.infrastructure.drainage[]` row: fieldId, installed, blowout, conditionPct, capacity mm/day, design capacity, waterway condition, outlet state, blowout probability and enabling tool.
- Repair preview and settled receipt: cost, downtime, capacity restored and the crew, from `tileBlowoutRepairCostCents` (`tile-drainage.ts:559-570`) and the repair handler (`infrastructure.ts:1002-1100`).
- Storm path and intensity for the alert come from engine weather; the client must not derive its own band.
- Night-log entries for blowout checks and repairs (`tile-drainage.ts:733-785`).
- Recap rows for early/late/skipped repair from the ledger and drainage records (`season-recap.ts:42-51`).
- If capacity or probability is unpublished for a field, the projection must carry an explicit unavailable reason.

## Accessibility

- Keyboard path: Water desk -> drainage card -> field row -> blowout card -> repair dialog -> confirm, with focus returning to the field row.
- Capacity and sediment use tabular figures and units; wet areas are text + pattern, never colour alone.
- The map has a list equivalent of affected fields and the waterway.
- Reduced motion: the capacity bar snaps to its new value with a 150 ms highlight; no count-down on the journal card.
- The repair dialog states its quote and downtime as text, not only as a bar.

## Player mental model and learnability

- **Prerequisites:** drainage carries water away, and buried tiles can break when a storm pushes water through them.
- **Likely misconception:** "Buried tiles cannot be damaged" and "a repair fixes the whole water problem" - the repair dialog separates tile capacity from waterway sediment.
- **First success:** repairing one blowout and watching the capacity bar return before the next rain.
- **Teaching order:** capacity -> storm risk -> blowout -> repair -> sediment.
- **Safe practice:** a practice storm on one field with a cheap, cancelable repair.

## Usability risks

- **The repair is charged twice** - prevention: the receipt is shown and the action disables; recovery: the journal receipt is the source of truth.
- **A repaired field is assumed fully healed** - prevention: the waterway line stays visible after the tile repair; recovery: the waterway explanation says what remains.
- **The blowout band is read as certainty** - prevention: band styling and an estimate tag; recovery: the storm strip explains its drivers.
- **A night event is missed** - prevention: the morning journal groups it with a badge; recovery: the night log shows every check.

## Emotional experience and pacing

- **Before:** post-storm worry and a wet patch that does not belong.
- **During:** inspection - reading capacity, comparing the quote, watching the rain estimate.
- **After:** resolve when the repair posts, or a deliberate choice to wait.
- **Peak and ending:** the peak is the capacity bar recovering before the next storm; the ending is the season drainage ledger. Remove confusion about where the water went.

## Juice and feedback moments

- **The storm hits** (level 2): the alert pulses once and the field row shows the wet area; reduced motion: static alert; sound: a rain bed, opt-in.
- **A blowout is discovered** (level 2): the blowout card rises into the journal with the capacity drop settling to its value; reduced motion: final number; sound: one water rush, opt-in.
- **A repair completes** (level 3, milestone): the capacity bar fills to the settled value and the receipt posts; reduced motion: final bar; sound: one solid completion, opt-in.

## Open questions

- Should blowout probability be visible at all, or only the storm band that drives it?
- How do we teach sediment loss without making the waterway feel like a second crop?
- Should the player be offered an automatic repair rule, and what would it wait on?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Drainage capacity is shown before and after a blowout.
- [ ] Storm blowout risk is shown as a labelled estimate, not a certainty.
- [ ] A repair previews cost, downtime and capacity restored, and posts once.
- [ ] The waterway sediment line stays visible after a tile repair.
- [ ] A nightly blowout appears in the morning journal with its cause.

## Core dependencies (out of scope)

- Blowout probability, capacity, repair settlement and sediment loss are engine-owned (`tile-drainage.ts`); the UI displays them.
- Nightly agronomy wiring decides when a blowout is evaluated; the UI shows the result and never triggers a hidden check.
- Waterway restoration is not part of a tile repair; the UI states this rather than implying it.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The Water desk's drainage card is a record dump: `outletBlocked`, condition and due day are shown, but there is no capacity meter, no before/after figure and no blowout chip (`water-desk.tsx:1143-1214`).
  - `DRAINAGE_KEYS` filters for `tile|outlet|wet|waterway|pond|condition|blocked|control|blowout|inspect` (`water-desk.tsx:65-66`), so a record that reports capacity under another key silently hides it.
  - Entity record fields are capped at 14 (`records.ts:125,149-165`), so a detailed drainage record can lose exactly the tile facts the card needs.
  - There is no storm alert in the client; the storm and its path are only engine weather (`calibrated-weather.ts:333-340`).
  - A blown tile is one boolean in a record; it is not attributed to a storm, has no wet-area figure and no repair call to action.
  - `repair_tile` and `get_drainage_status` exist only in the Manual tool browser; Guided Farm has no chore for either (`action-catalog.ts` has no drainage entry).
  - The waterway line is absent after a repair, so a repaired field reads as fully healed (`tile-drainage.ts:590-600` restores tiles, not the waterway).
  - No glossary entry explains tile, blowout, capacity or sediment; the environment terms cover holding windows and setbacks instead (`glossary.ts:394-431`).
  - The morning journal does not group the nightly blowout check, so the player cannot tell a quiet night from a missed event (`feedback.ts:76-113`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
