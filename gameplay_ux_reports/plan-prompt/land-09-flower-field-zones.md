# Flower field zones - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-09-flower-field-zones.md` against the current FarmBench dashboard.

## Verdict

Needs core work - the dashboard has a generic field/zone form and flower harvest/sell through inventory lots, but the per-zone cut counters, bunch units, zone-cut lot IDs, cooler and grader that the prompt centres on are engine capabilities the UI cannot honestly fake.

## What the prompt asks for

- Repeat-cut flowers as a zone-by-zone rhythm: `cut_flowers` and `sunflower_flowers` each advance through four cuts.
- One cut counter per zone (1-4) with an explicit parity rule or documented skip.
- Flowers measured in bunches and stems - never bushels, moisture or test weight.
- A unique lot per zone and cut, graded a/b/c/cull from that zone's stems.
- Heterogeneity preserved: a lagging or failed zone stays visible.
- Zone flower history carried into the next season.
- Guided Farm cut board, bloom chips, cooler/grader card, bunch-lot inbox cards.
- Manual Zones and Sales tools with zone and lot pickers.
- AI per-zone cut trace: GDD, counter, weather gate, lot and grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cut board with per-zone bloom and cut counter | no | no | no | No zone UI at all; field tile is one summary (`view-model.ts:72-88`) |
| Plant/cut by zone | partial | partial | no | Field-work tools accept zone args (`src/farmbench/tools/registry/field-work.ts:224-281`); form fields are free text (`action-dialog.tsx:181-284`) |
| Four-cut parity and skip | no | no | no | No cut counter or parity surface; per-zone cut state is engine data |
| Bunches/stems units | partial | partial | no | Units come from inventory lots (`inventory` in `observation.ts:113-148`); no flower-specific unit language |
| Unique zone-cut lot with grade | no | no | no | Harvest creates generic inventory lots; no zone-cut identity or grade card |
| Cooler and grade degradation | no | no | no | Storage tools are generic; no cooler card |
| Sell lot by grade | partial | partial | no | `sell_product` is one generic action (`action-catalog.ts:311-316`); inventory list in Holdings (`holdings-card.tsx`) |
| Zone history next season | no | no | no | Zone projection discarded (`view-model.ts:72-88`) |

## Gaps

- No cut board, bloom chips, parity banner or heterogeneity strip anywhere.
- No flower-specific units or grade badges; a flower lot is just an inventory row with a product id and unit.
- Zone cut counters, bunch minting and per-zone lot IDs are not exposed as engine data the UI could read; the prompt itself lists them as missing engine capabilities.
- The cooler is not a represented facility in the dashboard; degradation is invisible.
- The zone picker is free text, so zone-scoped cutting is error-prone.
- The Manual tool list hides these tools among hundreds of entries with no flower grouping (`PlayScreen.tsx:667-792`).

## Proposed UX

- **Flower field card** with a Cut board table: zone, acres, stage, cut pips 1-4, stems ready, weather gate (OK / rain / frozen / heat), last grade, next action.
- **Parity banner**: "Zone 4 has not made cut 2. Cuts 3-4 are paused until it catches up, or record a skip", with "Record skip" and reason.
- **Grade and mint dialog** after a cut: stems, grade range, cooler space, labour; on confirm show "Zone 3, cut 2: 1,240 stems, grade b - lot FLW-Z3-C2 minted".
- **Lot list** with filters by zone and grade, and a cooler card (capacity, temperature, days held, degradation).
- **Season summary**: stems by zone and cut, grade mix, revenue, costs, rotation note.
- Primary flow: bloom notice -> cut board -> cut ready zones -> grade/mint -> cool or sell -> next cut -> summary.

## Data and server needs

- `TurnContext` needs `FlowerZoneView` (zone, stage, GDD, cut counter, stems ready, weather gate, last grade), `FlowerLotView` (lot id, zone, cut, grade, stems, value, cooler slot) and `CoolerView` (capacity, temp, days held).
- Protocol: `FlowerZoneView`, `FlowerLotView`, `CoolerView`, `CutPreviewView` in `protocol.ts`; routes `GET /api/sessions/:id/flowers` and `GET /api/sessions/:id/flowers/lots`.
- Preview must return expected stems, grade range, cooler space and labour (`protocol.ts:690-698` currently lacks per-call detail).
- `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`), which hides flower seed/plug identity; a safe cultivar summary is needed.
- Until the engine mints zone-cut lot IDs and bunch units, the UI should show ordinary inventory lots labelled honestly ("product lot", not "FLW-Z3-C2").

## Accessibility

- Cut counters are numbers with pips, not color alone.
- Grades are a letter plus a word ("b - good") with an icon.
- The zone board is a real table with headers; the map overlay is optional.
- Keyboard path field -> cut board -> zone row -> dialog; focus returns to the row.
- Reduced motion stops the bloom pulse; bunch/stem counts use tabular figures.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each zone shows its own cut counter and the parity rule is explained.
- [ ] Flower lots are counted in bunches and stems, never bushels.
- [ ] Every lot ID shows its zone and cut, and a cull cannot be sold as another zone's grade a.
- [ ] A lagging zone stays visible, and rain/frost/heat refusal offers a next step.

## Core dependencies (out of scope)

- Flower crop catalog entries, per-zone cut counters, bunch units and unique zone-cut lot IDs are engine capabilities; the UI must not fake them.
- GDD targets and per-zone advancement for flower crops are engine phenology.
- Whether a flower cut binds a cutter and crew through the scheduler is engine work.
- Cooler capacity, grade derivation and sale settlement are server-side.
