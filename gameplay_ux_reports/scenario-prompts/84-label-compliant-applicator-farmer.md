# Label-compliant applicator farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/84-label-compliant-applicator-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Pests desk is the strongest current evidence for this prompt: a Crop Protection drawer compares treatment options with a disabled reason, a Label catalog panel prints max rate, wind cap, PHI, REI, rainfast, buffer, plant-back, stage window and flags in real text, and a Stage Window strip plus resistance history give the clocks and mode-of-action context. The decisive gap is the Gate summary: there is no row per check with a Blocked / Warned / Priced / Not enforced word, no buffer map with required vs actual distance, and no zone picker, so the player cannot tell which rule actually bites before clicking Spray. Product names in the catalog are derived from product ids and magnitudes are labelled provisional.

## What the prompt asks for

- Read before booking: crop/stage, inventory, rate units, wind, buffer, bloom/pollinators, PHI/REI/plant-back and resistance history.
- A Label card where every product's rules are coherent, visible, real text.
- A Gate summary with a status word and one-line reason per check: Blocked, Warned, Priced, Not enforced.
- A Buffer map with required and actual distance and a list view.
- The same checks at creation and activation, per zone.
- Consequences: re-entry closure, safety block, complaint risk, efficacy, resistance and harvest PHI.
- A spray form with field/zone pickers, inventory-only product picker, bounded rate with unit, and a boom width that updates the buffer live.
- An in-dialog receipt with field, zone, product, rate, acres, cost, REI start and PHI date; a refusal names one blocking rule and keeps typed values.
- No raw product or field id as a primary label; missing measurements say "not measured".
- A season summary reconciling yield, cost, standing and penalties.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card: crop, stage, GDD, wind, moisture, bloom | partial | partial | partial | `src/_astro/src/components/game/pest-desk.tsx:1484` FieldConditionCard; facts at `:236-249` |
| Scout / record observations | yes | partial | partial | `scout_field` `src/_astro/src/game/action-catalog.ts:245-249` |
| Label card: rates, buffers, REI/PHI/plant-back, resistance | partial | partial | no | `src/_astro/src/components/game/pest-desk.tsx:1968-2042` label catalog panel |
| Label as real text with a source chip | partial | no | no | catalog rows `:1979-2035`; "provisional magnitudes" badge `:2040-2042` |
| Gate summary with Blocked/Warned/Priced/Not enforced | no | no | no | no such component in `src/_astro/src/components/game/pest-desk.tsx` |
| Buffer required vs actual + map/list | no | partial | no | only a label buffer number `:1999`; no map |
| Rate bounded to label maximum with unit | partial | partial | partial | `spray_field` rate hint `src/_astro/src/game/action-fields.ts:565-577`; no label max applied in UI |
| Zone picker disabled until a zoned field is chosen | no | partial | no | no zone control in the crop-protection drawer |
| Boom width changes buffer live | no | no | no | no boom control in the drawer |
| Spray booking with refusal reason | partial | partial | partial | `spray_field` `src/_astro/src/game/action-catalog.ts:235-239`; disabledReason `:1471-1480` |
| PHI enforced at harvest | partial | partial | no | Stage Window strip `src/_astro/src/components/game/pest-desk.tsx:1865-1868`; plantBackGate `:209` |
| Resistance group history and alternative | partial | partial | no | `src/_astro/src/components/game/pest-desk.tsx:1134-1146, 1766-1838` |
| Re-entry clock shown as a closure | no | no | no | REI is a label number only (`:1997`) |
| In-dialog receipt with REI + PHI | no | partial | no | generic receipt `src/_astro/src/components/game/action-dialog.tsx:1043-1133` |
| Product and field named, not raw ids | partial | no | no | catalog buttons use `titleCase(productId.replace(/-/g,' '))` `:2054` |
| Season summary yield/cost/standing/penalties | no | no | no | no spray section in `src/_astro/src/components/game/season-recap.tsx` |

## Gaps

- There is no Gate summary component anywhere in `src/_astro/src/components/game/pest-desk.tsx`; the closest is a single `disabledReason` string for the spray option (`:1471-1480`), which cannot express four distinct statuses per check.
- No buffer map exists. The only buffer value is a label number (`src/_astro/src/components/game/pest-desk.tsx:1999`), so "15 m available vs 30 m required" cannot be shown.
- No zone picker in the crop-protection drawer; zone tools appear elsewhere (`src/_astro/src/components/game/field-desk.tsx:726-870`) but are not joined to the spray decision.
- The label catalog's product selector renders ids as pseudo-names (`src/_astro/src/components/game/pest-desk.tsx:2054`) and carries a "provisional magnitudes" badge (`:2040-2042`); the prompt requires plain product names and a "source: label" chip.
- Rate is bounded at `min: 0` with `L/ac` (`src/_astro/src/game/action-fields.ts:565-577`) but is not clamped to the label maximum shown in the catalog.
- No boom-width control exists in the drawer, so the buffer figure cannot update live.
- REI is a static number (`:1997`), not a closure with a crew blocked until it ends; PHI appears in the Stage Window strip (`:1865-1868`) but is not enforced in a harvest card here.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1007, 1043-1133`): no REI start, PHI date, zone or acres treated line, and no refusal card preserving typed values.
- Missing measurements are not consistently worded: `residualCm === null ? 'not published'` is handled on the pasture board (`src/_astro/src/components/game/animals-desk.tsx:2458-2462`), but the pest desk has no equivalent for buffer distance.
- No season yield/cost/standing/penalty reconciliation for spraying.

## Proposed UX

- **Label card** on the Pests desk: keep the rule table from `ProtectionLabelCatalogPanel`, add a "source: label" chip and a plain product name (not the id-derived title). Long sections collapse behind "More"; every rule stays real text.
- **Field conditions card** gains wind speed/direction, buffer distance, bloom status, stage and trafficability with a status word beside each value.
- **Gate summary** as a table above Spray: one row per check with a status word and icon (Blocked, Warned, Priced, Not enforced) and a one-line reason; this is the deal the player checks before booking. It is the same table the receipt quotes, so a warned row cannot become a pass later.
- **Buffer map** as a small inset over the existing farm map with required ring and actual distance, plus a text list view at 360 px; a missing distance says "distance not measured".
- **Spray form** reuses `ActionDialog`: field and zone pickers (zone disabled with a written reason while no zoned field is chosen), product picker limited to inventory on hand, bounded rate with the product's unit and a label-midpoint default, and a boom select that recomputes the buffer figure in the preview.
- **Consequence panel** after booking: re-entry hours as a closure (crew blocked), safety block, complaint risk, efficacy band and resistance group.
- **Harvest card** carries the PHI clock; an early harvest is refused with days remaining.
- **Receipt**: field, zone, product, rate + unit, acres, cost, REI start and PHI date, with `Do another`; a refusal names the single blocking rule, its label line and the fix, preserving values.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Publish a per-check gate array in `PestDeskView` (`src/_elysia/app/src/protocol.ts:3333`) with check name, status, reason and the label line it cites; today only flat facts and a label catalog exist.
- Publish required and actual buffer distance, boom options, wind, bloom and trafficability, or mark each "Not published".
- Publish product names and inventory quantities keyed by product id; the UI should not derive names from ids.
- Publish REI/plant-back clocks with crew-blocked state and PHI days, and resistance group with annual use count and an alternative suggestion.
- Keep the four statuses engine-authored; the UI must never invent enforcement where the engine says "not enforced in this run".
- Server projections are redacted through `src/_elysia/app/src/redact.ts:47-95`; supplier product data is published catalog content, not private data.

## Accessibility

- Label is readable text with a table of rules; long sections collapse; no scanned image.
- Rates show both units (L/ac and lb/ac) where used, tabular figures.
- Every gate row carries a status word plus icon, never colour alone.
- Buffer map has a text list of distances; wind arrow has direction and speed.
- Reduced motion removes map transitions (`src/_astro/src/styles/global.css:216`); distances and gates remain.
- 360 px: label card, gate summary and buffer list stack to one column; the label table scrolls inside itself; 44 px targets on Book and each gate detail; names match visible status words; axe clean.

## Player mental model and learnability

- **Prerequisites:** products have rules and crops have stages.
- **Likely misconception:** a first refusal equals the tool's behaviour, or a warning is a block. The Gate summary must separate Blocked, Warned, Priced and Not enforced.
- **First success:** book a fully compliant pass and see it work without a complaint.
- **Teaching order:** read label → check conditions → book → handle a refusal → harvest after PHI.
- **Safe practice:** practice mode; forgiving first field; a refusal never destroys the crop.

## Usability risks

- **A warning is read as a block, or a block as a warning** - prevention: explicit status word and icon per row; recovery: the reason detail.
- **The buffer is guessed** - prevention: the map shows required and actual; recovery: a smaller boom or different zone.
- **The PHI is forgotten at harvest** - prevention: the harvest card carries the PHI clock; recovery: the gate refuses early harvest.
- **Trust risk: a rule is assumed enforced when it isn't** - prevention: "not enforced in this run" is stated per row; recovery: no false confidence.
- **A refusal is read as a product ban** - prevention: the refusal names the single condition; recovery: fix it and rebook.
- **Book is disabled with no visible reason** - prevention: the blocking gate row is named beside the button; recovery: the row links to the field or clock.
- **A missing buffer distance reads as 0 m** - prevention: "distance not measured" in text; recovery: recompute from field geometry.

## Emotional experience and pacing

- **Before:** focus - the label is in front of you.
- **During:** careful reading and a satisfying checklist of statuses; decision surfaces at level 1.
- **After:** confidence on a clean pass; a lesson when refused.
- **Peak and ending:** the peak is a legal pass that visibly works; the ending is the resistance and season summary. Remove arbitrary rules: every gate cites its label line.

## Juice and feedback moments

- **Gate passes** (level 1): each check row settles to "pass" in order and Book enables; reduced motion: static rows; sound: none.
- **Pass completes** (level 2): coverage fills to the settled value and the REI clock starts; reduced motion: final values; sound: soft sprayer hiss, opt-in.
- **Resistance warning** (level 2): a calm amber card names the mode of action and an alternative; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much label text should be shown before the student tunes out?
- Should warnings ever be hard blocks, or is the current split right?
- How do we teach legal versus advisory without a lecture?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every gate row states blocked, warned, priced or not enforced.
- [ ] Buffer requirement and actual distance are both shown before booking.
- [ ] REI, PHI and plant-back clocks are visible and enforced at the right places.
- [ ] A zone pass and whole-field pass receive the same checks.
- [ ] Harvest refuses inside PHI and says how long remains.
- [ ] No raw tool name, JSON, product id or field id is a primary label.
- [ ] Rate is bounded by the label maximum with its unit and default; boom changes buffer live.
- [ ] The gate summary shows every check and current value beside the choice before booking.
- [ ] Booking ends in a receipt with REI clock and PHI date; a refusal keeps values and names one rule.
- [ ] A missing measurement is worded "not measured", never 0.
- [ ] The desk and form render at 360 px without horizontal overflow and pass axe clean.

## Core dependencies (out of scope)

- The label table, stage ladder, buffer geometry and REI/PHI/plant-back clocks are engine authority.
- Drift deposition, resistance accumulation and complaint risk are engine/weather models.
- Spray efficacy, coverage and over-application pricing are engine rules.
- Exposing a typed gate array and product names in the projection is a server/frontend change; the engine checks already exist.
