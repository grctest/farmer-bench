# Burn-threshold farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/01-burn-threshold-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field desk renders the engine burn-threshold table, bounded per-zone burn counts from the Night close and a half-versus-whole application receipt with match/differs stamps (`grid-telemetry.tsx:528-680`), but there is no Burn layer on the map, no coverage brush with a pre-commit burn estimate, and no half-versus-whole comparison before the pass is committed.

## What the prompt asks for

- Per-cell nutrient and spray state when the season simulates cells, with a clearly labelled whole-field value when it does not.
- Burn locality: a half-field pass at double rate burns the worked half, and unworked cells contribute nothing to severity.
- Legacy parity: at the same total product, worked cells burn as severely as under a whole-field pass.
- A visible distinction between a real burn and a preview, and between a simulated cell and a fallback number.
- Burned cells settling into a same-season quality, yield or farm-value delta, not a footnote.
- A ruleset explanation for missing zone and cell views in a Standard season, without pretending they exist.
- A season report that says pass, fail or unavailable per guarantee, with links to evidence.
- A Burn layer, a coverage brush with a "2x on half" preset, a comparison drawer, a field-card nutrition row with a burn-floor notch, and an empty state.
- Before commitment: covered acres, rate, product amount, projected burned cells and cost, with projected burn labelled as an estimate.
- After commitment: a journal line such as "Sprayed 12 of 24 acres at 2x. 8 cells at the burn floor, 3 burned. Field quality -2.1."
- Warnings for spending the whole product budget on half the field and for non-simulated per-cell burn; never zero burn shown as if measured.
- Progression from a simple warning icon, to the brush and comparison after the first spray, to the Burn layer and the evidence card.
- Recovery for a locked field, missing per-cell data, unequal comparison rates and an unexpected result.
- A crew mask preview, auto-repeat that never silently changes mask or rate, and a receipt that survives later crews.
- Accessibility: colour plus hatch plus word, a keyboard brush, units, estimate styling, reduced motion, and a first-use definition of "burn".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Burn threshold table | yes | no | no | `grid-telemetry.tsx:536-552` and `field-desk.tsx:991-1010` render `spatial.burnThresholds`, mapped verbatim in `observation.ts:4309-4314` from `spatialNutrientSprayThresholdTable()` (`spatial-nutrients-spray-health.ts:117-191`); type `protocol.ts:3754-3760` |
| Per-zone burn counts | yes | no | no | `grid-telemetry.tsx:561-637` reads `SpatialBurnSummaryView` (`protocol.ts:3699-3723`) copied by `burnSummaryView` (`observation.ts:3887-3920`); `get_grid_status` publishes no burn (`grid.ts:97-130`) |
| Half-versus-whole application receipt | yes | no | no | `grid-telemetry.tsx:639-678`; parity compared in `applicationReceipts` (`observation.ts:3939-3999`); `SpatialApplicationView` `protocol.ts:3724-3743` |
| Burn-adjusted nutrient quality per zone | yes | no | no | `field-desk.tsx:847-851`, described at `985-988`; data `nutrientQByZone` (`protocol.ts:3683-3684`) |
| Honest unavailable state | yes | no | no | `grid-telemetry.tsx:553-559` says the layer is unavailable and separates the engine rule from a measurement; `season-recap.ts:740-750` reports the threshold row as not reported when absent |
| Burn layer on the farm map | no | no | no | The only map is a schematic tile grid with crop colour and no layers (`farm-map.tsx:89-121`); field tiles carry pest/resistance/pollination/weed chips only (`view-model.ts:176-215`, `crop-plan.ts:201-300`) |
| Field-card burn badge or floor notch | no | no | no | No burn chip is produced by `fieldRisk` (`crop-plan.ts:201-300`); the N/P/K rows are generic record fields (`field-desk.tsx:87-103`, `264-276`) |
| Coverage brush or mask painting | no | no | no | Spray and fertilize accept `zoneId`/`zones` (`field-work.ts:240-281`) but the dialog renders schema inputs with no zone picker (`entity-choices.ts:38-178` has fields, herds and housing only); spray/fertilize forms expose rate only (`action-fields.ts:544-562`) |
| Pre-commit burn estimate or risk meter | no | no | no | The preview stage lists outcome banners, changed sections and a state digest only (`action-dialog.tsx:467-505`); no component projects burned cells |
| Half-versus-whole comparison before commit | no | no | no | No comparison drawer exists; parity is post-pass only (`grid-telemetry.tsx:639-678`) |
| In-dialog burn receipt with "Do another pass" | partial | partial | no | `action-dialog.tsx:86` has a receipt stage and `883-980` renders a generic receipt with a "Do another" button, but it carries money lines and a seal, not burned cells or quality delta |
| Journal burn line | no | no | no | Journal rows render generic result details (`journal-panel.tsx:256-276`); no burn notice or field is published |
| Downstream quality delta per pass | partial | no | no | `qDay` and quality source are shown (`grid-telemetry.tsx:441-445`, `692-718`) and settlement reads `qDay`, but no per-pass attribution exists |
| Ruleset explanation | no | no | no | Ruleset id appears in the HUD and history (`farm-summary.tsx:276-281`, `history-desk.tsx:609-610`); no copy ties a Standard season to whole-field-only values |
| Spatial evidence rows with links | partial | no | no | `season-recap.tsx:133-141` renders `spatialRows` (`season-recap.ts:589-756`); rows are value/detail text, not pass/fail/unavailable with links (`season-recap.ts:12-18`) |
| Product picker with stock and units | partial | partial | no | Product inputs come from entity options and unit-labelled schema fields; no on-hand stock is shown beside the choice |

Legend: yes = the surface carries the requirement today; partial = some published value or a generic surface exists but the requirement's core interaction is missing; no = no player-facing affordance.

## Gaps

- Burn is a table buried in the Field desk (`field-desk.tsx:1432-1436`), not a layer on the map, so the player cannot see scorch in place; `farm-map.tsx:89-121` has no overlay concept at all.
- Zone strips and burn counts are both published (`protocol.ts:3666-3674`, `3699-3723`) but are never joined into a shaded strip; the strip overlay uses arbitrary chart colours (`field-desk.tsx:901-929`).
- The spray/fertilize dialog offers no mask, no worked-fraction readout and no "2x on half" preset; zone scope is a free-text id with no picker (`field-work.ts:240-281`, `entity-choices.ts:38-178`).
- There is no pre-commit burn projection or burn-risk meter; the dry-run preview is generic (`action-dialog.tsx:467-505`).
- The parity receipt is post-pass only; a "differs" stamp gives no reason, no applied-versus-whole explanation, and no way to file it as a finding (`grid-telemetry.tsx:663-672`).
- The application receipt is truncated to eight rows per field (`grid-telemetry.tsx:645`) with no "showing 8 of N" line, and burn is only the latest Night close, so an earlier crew's burn can disappear.
- The threshold table exposes raw engine expressions such as `max(0.35, 1-(ratio-1.4)*0.5)` and scopes like "per cell → per-zone distribution" (`spatial-nutrients-spray-health.ts:117-191`), which is engine language on a player surface.
- The unavailable copy attributes absence to "no Night close has published per-zone burn counts" (`grid-telemetry.tsx:553-559`), but a fallow field also publishes no summary; the reason is not discriminated.
- No burn badge derives from the worst zone, and there is no "at the limit" wording or notch on the nutrition row (`field-desk.tsx:847-851`).
- Manual and AI cockpit cannot see burn at all: `get_grid_status` omits it (`grid.ts:97-130`), and the AI job detail shows only `kind` and `argvSummary` plus log lines (`live-output.tsx:90-107`).

## Proposed UX

- **Field card nutrition row:** N/P/K bars with a floor notch, a small flame glyph, and a sentence such as "3 cells burned · worst 0.62 · Zone B" that opens the Burn drawer. Top three zones only, with "all zones" one level down.
- **Burn layer:** a toggle on the existing field map beside a legend ("none · at limit · burned"), burned cells cross-hatched, unworked cells neutral. A caption states the source: "from the Night close on day 143" or "unavailable - no cell burn in this season".
- **Application dialog:** after field, product and rate, add a coverage scope control (whole field default, or zones via a picker) and a burn-risk strip: "Projected: 8 cells at the floor, 3 burned (estimate)". The Apply footer carries cost, cash after, worked acres and the burn estimate in one block.
- **Comparison drawer:** two columns, "Half-field at 2x" and "Whole field at 1x", with the total product held equal; a "Match total rate" button; each column ends in a match/differs stamp with a one-line reason.
- **Receipt stage:** after Apply, keep the receipt in the dialog - worked acres, burned cells, field quality delta, cost - with "Do another pass" and "Close", matching the existing receipt pattern (`action-dialog.tsx:883-980`).
- **Ruleset notice:** on the Field desk when no grid exists, "This season is Standard: fields show whole-field values. Zones and cells are simulated in Realism seasons." with a link to season setup.
- **Evidence card:** rows for threshold parity, partial coverage, live application and settlement, each pass/fail/unavailable with an expandable evidence line, not a bare value.
- **Empty state:** "No spray or fertilizer pass yet. The burn layer appears after your first application."

## Data and server needs

- Publish a per-application burn summary (burned cells, floor cells, worst factor, quality delta) beside the existing application receipt, or join it to the work-order result so the dialog receipt can show it.
- Discriminate the unavailable reason in `SpatialFieldView.burn` or a sibling field: `no-close`, `fallow`, `standard-ruleset`, `not-simulated`.
- Publish a bounded per-zone nutrient state (N/P/K sufficiency or floor proximity) for the nutrition row; today only `nutrientQByZone` exists (`protocol.ts:3683-3684`).
- Add a burn projection to the dry-run preview result, or a dedicated preview field the dialog can read; the preview protocol currently carries generic details.
- Add a finding/intent or season-report pin route so a differs result can be kept; no such route exists in the current protocol.
- Expose `cellM`, ruleset and grid-enabled state together so the UI can say why a Standard season has no grid (`grid-tick.ts:584-588`).

## Accessibility

- Burn severity must use colour plus hatch plus a word ("light", "heavy"); the current burn table uses only a warning text colour (`grid-telemetry.tsx:609-613`).
- The risk strip and comparison drawer need keyboard reachability; the existing threshold `<details>` is keyboard-safe but the drawer would be new.
- Numbers need units: burned cells as integers, acres to one decimal, rate per acre, cost in dollars; the burn table currently labels no units at all (`grid-telemetry.tsx:577-598`).
- Estimates need dotted underlines and the word "estimate"; settled values must not share the styling.
- Reduced motion: ember pulse becomes a static hatch; the app already respects motion-reduce in shell classes but the burn surfaces have no motion fallback yet.
- At 360 px the threshold list, burn table and application receipt must stack without horizontal overflow; the zone table already uses `overflow-auto` (`field-desk.tsx:753`), which scrolls rather than wraps.
- Axe: tables need captions and scoped headers; the burn table has scoped headers but no caption (`grid-telemetry.tsx:577-598`).

## Player mental model and learnability

- **Prerequisites:** fertilizer helps up to a point, more is not always better, and a field has parts.
- **Likely misconception:** "Half the field at double rate is the same as the whole field." The comparison drawer is the correction: same total product, but the worked half can burn while the other half is untouched.
- **First success:** painting a half-field mask and watching only that half darken in the preview.
- **Teaching order:** see the whole-field warning, paint a mask, compare half against whole, read the receipt, open the evidence.
- **Safe practice:** a practice season with a small field; a pass can be cancelled before the day closes.

## Usability risks

- **The player reads a field average and misses local burn** - prevention: the field card shows burned cells and the worst zone; recovery: open the Burn layer and the receipt.
- **The player assumes a Standard season shows cells** - prevention: the ruleset notice on the Field desk; recovery: switch to Realism or read the scalar value.
- **Trust risk: a green burn badge while cells are burned** - prevention: the badge derives from the worst cell/zone and shows the count; recovery: the evidence card lists the disagreement.
- **The player compares passes with different total rates** - prevention: Compare offers "Match total rate"; recovery: reset the dialog.
- **Apply is disabled with no visible reason** - prevention: the reason sits beside the button ("paint at least one cell", "crew busy today"); recovery: the reason links to the control that fixes it.
- **A missing burn reading reads as zero burn** - prevention: the same slot says "unavailable" with its reason; recovery: switch seasons or read the whole-field value.

## Emotional experience and pacing

- **Before:** caution - "I want to feed this field without hurting it."
- **During:** focus while painting the mask and watching the risk meter.
- **After:** relief when the burn matches expectation; healthy suspicion when it does not.
- **Peak and ending:** the side-by-side comparison is the peak; the ending is a receipt that confirms parity or becomes a filed finding. Remove the feeling that the numbers are decorative.

## Juice and feedback moments

- **Mask painted** (level 1): cells tint under the brush; reduced motion: instant tint; sound: a soft brush tick.
- **Burn appears** (level 2): ember-orange cells pulse once with a count; reduced motion: static hatch and count; sound: dry crackle, opt-in.
- **Comparison settles** (level 2): both columns stamp "match" or "differs"; reduced motion: static stamp; sound: one comparison tone.
- **Evidence card passes** (level 3): a milestone seal when every row passes; reduced motion: static seal; sound: a quiet completion chime.

## Open questions

- Should a student see the burn threshold values, or only the words "at the limit"?
- Is the half-versus-whole comparison a teaching moment or too technical for a first season?
- How much burn history should the map keep before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Burn layer shades worked cells only; unworked cells are never shown as burned.
- [ ] A half-field pass at double rate shows the same burn severity on worked cells as a whole-field pass at the same total rate, or an honest unavailable state explains why not.
- [ ] Standard seasons show whole-field values with a visible reason, never a fake cell grid.
- [ ] Burned cells produce a downstream quality or value delta in the same season.
- [ ] The Spatial evidence rows are pass, fail or unavailable, each linked to its evidence.
- [ ] The comparison refuses unequal total rates or explains the difference.
- [ ] No raw tool name, JSON or id (field id, product id, mask id) appears on the burn layer, the dialog or the receipt; ids live only in a details disclosure.
- [ ] Every number in the dialog is bounded and unit-labelled (rate per acre, acres to one decimal, burned cells as integers, cost in dollars), and the rate defaults to the last used value.
- [ ] The deal block (cost, cash after, worked acres, projected burn) is visible before Apply, and the dialog ends in a receipt stage with "Do another pass".
- [ ] At 360 px the dialog and comparison drawer have no horizontal overflow, and axe reports no serious/critical violations with the dialog open.
- [ ] A test names the behaviour: a half-field mask at 2x produces a burn receipt whose worked-cell severity matches a whole-field pass at the same total product.

## Core dependencies (out of scope)

- Per-cell burn thresholds, coverage measurement and zone/cell gating are engine-owned; the UI displays them and never recomputes burn.
- The legacy whole-field scalar path remains the authority for Standard seasons.
- The engine publishes burn as a per-zone summary only (`protocol.ts:3699-3723`); a per-cell raster view needs an engine projection.
- If the engine does not publish a per-cell value, the UI shows an honest unavailable state rather than an estimate.
