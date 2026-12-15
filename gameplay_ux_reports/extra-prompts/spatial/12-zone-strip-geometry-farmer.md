# Zone-strip-geometry farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine allocates full-width zone strips by acreage with largest-remainder rounding, keeps the headland out of every strip and leaves a squeezed zone neutral (`grid-tick.ts:604-669`), and the Field desk shows the strip table, a proportional band bar with headland and a reconciled total (`field-desk.tsx:681-990`, `grid-telemetry.tsx:843-959`), but there is no strip overlay on the farm map and no layout preview or acre editor before Save.

## What the prompt asks for

- Each zone's acres, the grid dimensions and its strip row range visible before the player acts.
- With 70/30 acres the row counts track the shares rather than splitting cells evenly.
- The final zone takes the leftover rows so no cell is dropped or duplicated.
- When zone acres total less than field acres, leftover rows are headland, excluded from every strip and never double-counted.
- A squeezed zone contributes zero cells and stays neutral in rollups instead of crashing or skewing the field mean.
- Strip row and column ranges address the right cells, and the layer hash covers them.
- Night close and zone means consume the strips.
- A Season report Strip geometry evidence card with pass, fail or unavailable per guarantee.
- A Farm map Zone strip overlay with a headland hatch, a zone list with acres and rows, and a "zone too small for a cell" notice.
- A layout preview before Save, acre inputs bounded with a visible remaining total, and a balanced-total receipt after Save.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Acres, grid dimensions and strip ranges visible | partial | partial | no | Zone board (`field-desk.tsx:758-796`), strip overlay (`:867-954`), grid drawer geometry (`grid-telemetry.tsx:462-484`) and strip table (`:843-959`); all inside Office > Fields |
| Rows track acreage shares | yes | yes | yes | Largest-remainder allocation over acreage weights (`grid-tick.ts:620-656`) |
| Remainder and last zone cannot absorb rows | yes | yes | yes | Exact shares are floored, then remainders assigned by fraction with a stable index tie-break (`grid-tick.ts:638-656`) |
| Headland excluded and shown | yes | yes | yes | `usableRows` is capped by acre share (`grid-tick.ts:631-637`), strips are assigned from row 0 (`:657-667`); UI totals (`grid-telemetry.tsx:918-941`) and headland band (`field-desk.tsx:922-933`) |
| Zero-row zone neutral and labelled | yes | yes | yes | A zone with zero rows gets `[]` (`grid-tick.ts:662-665`); "no cells" badge and explanation (`field-desk.tsx:814-816`, `:857-866`; `grid-telemetry.tsx:905-910`, `:943-949`) |
| Ranges address the right cells, and the hash covers them | yes | yes | yes | Strip walk builds cell indices row by row (`grid-tick.ts:1352-1366`), the headland mask excludes the rest (`spatial/io.ts:185-252`), and the live checksum covers every named layer (`grid-telemetry.tsx:1041-1050`) |
| Night close and zone means consume strips | yes | yes | yes | `closeNightChunks` uses the strip cell lists for burn, nutrient and `qDayRollup` (`grid-tick.ts:1337-1369`, `:1460-1469`) |
| Season report Strip geometry evidence | partial | partial | no | One `Zone strips` row with pass/fail/unavailable wording (`season-recap.ts:707-723`) |
| Farm map strip overlay with headland hatch | no | no | no | FarmBoard is a field card grid with no zone layer (`farm-board.tsx:481-585`); the band bar lives in the Field desk (`field-desk.tsx:901-928`) |
| Zone list with acres and rows | yes | yes | partial | Zone board columns include acres, weight, rows, cells and range (`field-desk.tsx:758-825`) |
| "Zone too small for a cell" notice | yes | yes | no | Zero-row paragraph (`field-desk.tsx:857-866`) and drawer note (`grid-telemetry.tsx:943-949`) |
| Layout preview before Save | no | partial | no | `define_management_zones` accepts an explicit acreage plan (`advanced-systems.ts:2553-2612`) but no preview of before/after strips exists |
| Bounded acre inputs with remaining total | no | partial | no | The tool schema has `acres` with `exclusiveMinimum: 0` (`advanced-systems.ts:2577`); no curated form, clamp or remaining display |
| Sortable zone table | no | no | no | The table has no sort control (`field-desk.tsx:758-796`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read counts as partial); no = nothing in that mode.

## Gaps

- No map overlay. The Farmstead board renders field cards with crop rows and acreage (`farm-board.tsx:126-195`, `:481-585`); zones, strips and headland never appear on it. The only strip picture is the horizontal band bar inside the Office Field desk (`field-desk.tsx:901-928`).
- No layout preview. `define_management_zones` commits the plan atomically (`advanced-systems.ts:2553-2612`), and the strips are only computed afterwards in the observation (`observation.ts:4235-4249`); a player cannot see the row split before Save.
- No acre editor. The explicit plan is reachable only as a generic specialist tool form; there is no bounded input, no remaining-acreage line and no clamp to the field.
- No sort control on the zone table, despite the prompt asking for sort by share (`field-desk.tsx:758-796`).
- The headland is a flat muted block, not a hatch (`field-desk.tsx:922-927`), and it has no legend entry.
- Strip band colours are index-based chart colours (`field-desk.tsx:909-917`), so a zone's colour can change when the zone order changes; identity is not stable.
- The "strips + headland = field" statement appears only after allocation (`field-desk.tsx:938-942`; `grid-telemetry.tsx:937-941`), never in a preview.
- The zero-row consequence is shown beside the zone table (`field-desk.tsx:857-866`) but not beside Save, so the layout can be committed while a zone has no cells.
- The evidence card is one recap row; there are no separate rows for proportions, remainder, headland, zero-row neutrality, addressing and settlement (`season-recap.ts:707-723`).
- No stable affordance explains a strip range at first use beyond the footer notes (`field-desk.tsx:949-952`, `:980-984`).

## Proposed UX

- **Zone strip overlay (Farmstead board, Layers):** a per-field band strip under each field card header, drawn top to bottom with one patterned band per zone and a diagonal hatch for the headland. A legend names each zone, its acres and share, plus `Headland 2 rows · 12 ac`. A `Rows` toggle switches between the proportional bar and a row grid.
- **Zone table (Field desk):** columns zone, acres, share, rows, cells, range and state, with a `Sort: share | zone | rows` select showing the current value. Each row has a stable zone swatch keyed by zone id, and a range written as "Rows 1-17, columns 1-12".
- **Layout preview dialog:** opened from `Define zones` with a bounded acre input per zone, the remaining acreage shown live, and a before/after pair of strip bars. Under it: "70/30 acres will get 17 and 7 rows; 2 rows are headland. Strips + headland = field cells." Any zero-row zone shows an amber chip beside Save: "Zone D gets no cells at this detail."
- **Balanced-total receipt:** after Save, the dialog keeps "A 17 rows, B 7 rows, headland 2 rows. No cell counted twice." with `Adjust` and `Start season`.
- **Season report Strip geometry evidence card:** rows `Proportional rows`, `Remainder`, `Headland`, `Zero-row neutrality`, `Addressing`, `Settlement`, each pass, fail or unavailable.
- **Primary flow:** open the map layer -> see 70/30 as visibly uneven bands -> open the zone table -> change acres in the preview -> see the zero-row warning and the reconciled total -> Save -> the receipt keeps the balance.

## Data and server needs

- The strip projection already exists on `SpatialFieldView` (`protocol.ts:3569-3585`, `:3666-3675`) and is built in `observation.ts:4235-4249`; the map overlay can consume it without new engine work.
- A preview route or dry-run for `define_management_zones` that returns `{ zones: [{ id, acres, rows, cells, range }], headlandRows, fieldCells, reconcile }` before commit, reusing `zoneStripsForField` (`grid-tick.ts:613-669`).
- A bounded acre input contract: each zone `0..fieldAcres`, total `<= fieldAcres + ZONE_ACRES_TOLERANCE` (`field-zones.ts:40`, `:166-170`), with the remaining acreage derived.
- A stable per-zone colour token from the zone id, not the array index.
- Zone state fields (`cropId`, `standStage`, `status`) are already in `ZoneView` (`protocol.ts:3559-3567`); the layout preview needs only the geometry.
- Never compute the strip split in the UI; the engine is the single source (`grid-tick.ts:604-611`).

## Accessibility

- Zone strips use pattern, label and colour together; the hatch has a legend entry with its acreage.
- Row ranges are written in text, and the zone table is the accessible alternative to the overlay.
- Keyboard cycles zones and reads each range; the sort select is labelled with its current value.
- Reduced motion: strips appear instantly rather than sliding.
- Acre inputs are bounded number inputs with unit labels and a visible remaining total; Save and the inputs are 44 px at 360 px, where the preview stacks with no horizontal overflow.
- Axe-clean on field setup; each strip's accessible name reads "Zone A, 17 rows, 68 acres" to match the visible band.

## Player mental model and learnability

- **Prerequisites:** the student knows a zone is part of a field measured in acres and that cells are small squares.
- **Likely misconception:** "Every zone gets the same number of rows." The strip overlay corrects it by making the acreage share visible.
- **First success:** seeing 70/30 acres become visibly uneven strips.
- **Teaching order:** acres, rows, headland, zero-row handling.
- **Safe practice:** the layout preview happens in setup and is not committed until the season starts.

## Usability risks

- **Headland is double-counted** - prevention: the totals line "strips + headland = field"; recovery: the layout is blocked.
- **A tiny zone silently disappears** - prevention: the zero-row chip beside Save; recovery: adjust the zone or the detail.
- **Trust risk: strips look even while acres differ** - prevention: rows and share columns side by side; recovery: the evidence card.
- **Strips overlap** - prevention: an overlap check in the preview; recovery: the overlap is highlighted.
- **An acre field accepts a negative or over-field value** - prevention: clamping on blur with the remaining acreage shown; recovery: `Reset to even split` restores valid totals.
- **A layout is saved while a zone still has zero rows** - prevention: the chip sits beside Save with its consequence; recovery: raise detail or enlarge the zone.

## Emotional experience and pacing

- **Before:** designing a field.
- **During:** reading the strips and reconciling totals.
- **After:** confidence that the map matches the acres.
- **Peak and ending:** the totals reconciling is the peak; the ending is a layout that fits. Remove doubt about hidden cells.

## Juice and feedback moments

- **Strips settle** (level 1): bands snap to rows; reduced motion: instant; sound: none.
- **Headland hatch** (level 1): the hatch draws once; reduced motion: static; sound: none.
- **Zero-row zone** (level 2): a small neutral chip with a reason; reduced motion: static; sound: one soft note, opt-in.
- **Layout confirmed** (level 2): the totals stamp balanced; reduced motion: static; sound: a warm tick, opt-in.

## Open questions

- Should headland be visible by default or on demand?
- What minimum zone size should get at least one cell?
- Is a zero-row zone acceptable, or should setup warn earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Strip rows follow acreage shares and the last zone takes the remainder.
- [ ] Headland rows are excluded from every strip and shown in the totals.
- [ ] A zero-row zone is neutral in rollups and visibly labelled.
- [ ] No cell belongs to two zones, and the total equals the field.
- [ ] Strip ranges and covered cells are readable before the end of the phase.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Zone acres are bounded number inputs with units and a visible remaining total, and the sort is a select with a current value.
- [ ] The preview's deal (rows per zone, headland, zero-row zones, totals) is visible before Save, and Save ends in a balanced-total receipt.
- [ ] No zone id or cell index appears on the strip overlay; the table carries names, acres and ranges in text.
- [ ] At 360 px there is no horizontal overflow, acre inputs and Save are 44 px, and axe is clean on setup.
- [ ] A test names the behaviour: a 70/30 field yields proportional row counts whose cells plus headland equal the field count.

## Core dependencies (out of scope)

- Zone geometry, strip building and cell addressing are engine-owned (`engine/spatial/grid-tick.ts`, `engine/field-zones.ts`).
- Acreage definitions and headland rules are engine-owned (`ZONE_ACRES_TOLERANCE`, `headlandMask` in `spatial/io.ts`).
- When a zone has no cells, the UI shows a neutral state rather than a guess.
