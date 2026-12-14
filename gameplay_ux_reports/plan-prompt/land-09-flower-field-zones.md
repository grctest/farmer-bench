# Flower field zones - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-09-flower-field-zones.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - repeat-cut flowers, per-zone cut counters, florist grading, bunch units and a flower cooler gate exist in the engine, and the wire carries a field cut counter, but no cut board, lot list, parity banner or zone heterogeneity strip is rendered in the dashboard.

## What the prompt asks for

- Repeat-cut flowers as a zone-by-zone rhythm: `cut_flowers` and `sunflower_flowers` advancing through four cuts.
- One cut counter per zone (1-4) with the parity rule: zones advance together or the player records an explicit skip.
- Flowers measured in bunches and stems - never bushels, moisture or test weight.
- A unique lot per zone and cut with a florist grade (a / b / c / cull) derived from that zone's stems.
- Heterogeneity preserved: a lagging or failed zone stays visible in the field view.
- Zone flower history carried into the next season.
- The full cycle taught: plant, grow, cut, grade, sell, repeat.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-zone cut board with pips | no | no | no | No UI reads `flowerCutting`; the field observation carries `cutsThisYear`, `expectedCutsPerYear` and `gddToNextCut` (`observe-views.ts:2855-2880`) but nothing renders them |
| Cut counter and parity rule | no | no | no | Zone cut counters exist (`crop-zones.ts:1285-1305`, `:1449-1486`); no parity banner or skip action exists in the UI |
| Bunches and stems units | partial | partial | no | Flower unit is `bunch` (`flower-contract.ts:26-61`); storage shows the lot unit (`storage-desk.tsx:150-200`) and lot-quality guidance is flower-aware (`lot-quality.ts:798-880`) |
| Unique lot per zone and cut | no | partial | no | Harvest creates `FL-${order.id}` lots (`crop-completion.ts:1535`); storage lists lot ids (`storage-desk.tsx:400-420`) but no lot card names zone and cut |
| Grade shown honestly | no | partial | no | Grade is state-derived (`flower-quality.ts:60-90`) and appears in storage hints (`storage-desk.tsx:180-205`); no grade badge ladder or zone attribution |
| Lagging zone stays visible | no | no | no | `FLOWER_CUT_STATUS` zone alerts exist (`zone-observability.ts:623-680`) but `get_zone_alerts` has no desk (`observability.ts:1528-1570`) |
| Zone history into next season | no | no | no | Zone stand/history persists (`crop-zones.ts:520-570`); no view exists |
| Cooler capacity and degradation | no | partial | no | Harvest refuses without a serviceable flower cooler (`crop-completion.ts:1470`); flower enterprise shows settled bunches and cap in the Finance desk (`finance-desk.tsx:728-770`) |
| Season summary | no | partial | no | `FlowerEnterpriseView` carries revenue, cost, margin, cull share, by-crop rows (`protocol.ts:1106-1125`); no season summary screen |
| AI cut trace | no | no | partial | Trace groups tool names per round only (`decision-trace-panel.tsx:60-120`) |

Legend: yes = supported end to end; partial = reachable but unshaped; no = not represented.

## Gaps

- No cut board anywhere: the field card, field desk and crop desk never show the cut counter, stage, stems ready, weather gate, last grade or next action. The data is already on the wire (`observe-views.ts:2855-2880`) and per zone in the engine (`crop-zones.ts:1285-1305`).
- No parity rule surface: the engine enforces a cut ceiling per zone (`crop-zones.ts:1298-1305`) but there is no banner naming the lagging zone and no way to record a skip.
- No lot list: lots are rows in storage (`storage-desk.tsx:400-430`), with no zone, cut number, grade badge, stems, value or cooler location, and no filter by zone or grade.
- Grade attribution is absent: a cull in one zone cannot be traced because no card names the producing zone and cut.
- The heterogeneity strip does not exist; `FLOWER_CUT_STATUS` alerts with grade and vase life (`zone-observability.ts:623-680`) are never shown.
- No bloom or weather gate on the board; refusals arrive after submission through `OutcomeBanner` (`outcome-banner.tsx:190-260`).
- The cooler is a hard gate with no capacity card, days-held or degradation readout in the game.
- No flower season summary or next-year rotation note in the game; the finance desk aggregate is the only flower surface.

## Proposed UX

- **Cut board** on a flower field, one row per zone: zone name, acres, stage, cut counter as numbered pips (1-4), stems ready, weather gate (OK / rain / frozen / heat), last grade, next action. Rows are a real table with a caption.
- **Parity banner**: "Zone 4 has not made cut 2. Cuts 3-4 are paused until it catches up, or record a skip." The skip asks for a short preset reason and unblocks later cuts.
- **Cut confirm**: the action dialog for `harvest_field` scoped to the chosen zones, with expected stems, grade range, cooler space and labour before commit.
- **Lot list**: lot id, zone, cut number, grade badge with a word, stems, value, cooler location; filters by zone and grade; each row links back to its zone row.
- **Heterogeneity strip**: per-zone mini-cards side by side with the field total underneath and a note on how it was combined; a lagging zone is named, never averaged away.
- **Cooler card**: capacity in bunches, temperature, days held, grade degradation, and a "Sell now" or "Expand" action when full.
- **Season summary**: stems by zone and cut, grade mix, revenue, costs and a rotation note for next year.
- **Units everywhere**: "1,240 stems · 124 bunches", with a hover explanation; bushels and moisture never appear on a flower lot.
- **Empty state**: "No flower zones yet. Create zones on a flower field, then plant cut flowers or sunflowers."
- Primary flow: notice bloom -> check zone -> cut -> grade and mint -> sell or cool -> repeat cuts 2-4 -> season summary.

## Data and server needs

- A `FlowerCutBoardView` on `TurnContext` with per-zone cut counter, expected cuts, GDD to next cut, weather gate, last grade and next action; the engine source is `crop-zones.ts:1285-1305` plus `observe-views.ts:2855-2880`.
- Zone alerts (`buildZoneAlerts`) delivered to the board and inbox, not only to a tool (`observability.ts:1528-1570`).
- Lot metadata per zone and cut (zone id, cut number, grade, stems, vase life, cooler) on the storage desk projection (`protocol.ts` storage view).
- Parity skip state and reason persisted in the zone cycle; today no skip record exists.
- Cooler capacity and degradation in a desk view (`flower-enterprise.ts:160-270`).
- Season summary fields exposed from `FlowerEnterpriseView` (`protocol.ts:1106-1125`).
- A trace that names each cut call, its zone slice and its minted lot (`decision-trace.ts:1-120`).

## Accessibility

- Cut counters are numbers with pips, not colour alone; each pip has an aria label ("cut 2 of 4").
- Grades are letter plus word ("b - good") with an icon.
- The zone board is a real table with headers; the map overlay is optional.
- Keyboard path: field -> cut board -> zone row -> action dialog; focus returns to the row.
- Reduced motion stops the bloom pulse; bunch and stem counts use tabular figures.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (zone, acres, stage) and knows flowers are cut repeatedly and sold in bunches and stems, not bushels.
- **Likely misconception:** one field means one cut. Four numbered pips per zone show that each zone is cut up to four times.
- **First success:** plant two zones, cut the first zone at bloom, and watch its lot appear in the lot list with a grade badge.
- **Teaching order:** zones, bloom and the weather gate, cutting, grading and lot minting, parity, the cooler, then selling by grade.
- **Safe practice:** a starter flower field keeps the first cut low-stakes, and a refused cut leaves the zone and the lot list unchanged.

## Usability risks

- **Cutting a zone that is not at bloom** - prevention: the cut action is disabled with "GDD 640 of 900" beside it; recovery: the row offers "View growth" and nothing changes.
- **Reading one zone's grade as the field's grade** - prevention: every lot card names its zone and cut; recovery: the heterogeneity strip shows each zone's last grade side by side.
- **Forgetting the parity rule** - prevention: the parity banner names the lagging zone; recovery: "Record a skip" asks for a reason and unblocks later cuts.
- **Trusting a lot value before grading** - prevention: the cut result is labelled "estimate" until grading mints the lot; recovery: the lot list shows the settled grade and value.

## Emotional experience and pacing

- **Before:** curiosity about which zones are ready, with a little worry about frost or rain.
- **During:** a steady garden rhythm - walk the rows, cut one zone, tie and tag the bunch.
- **After:** pride in a lot list where every bunch traces to a zone and cut; a lagging zone is a task, not a failure.
- **Peak and ending:** the first grade-a lot is the peak; the season summary with next year's rotation note is the ending.

## Juice and feedback moments

- **Cut confirm** (level 2): the stem count ticks up and the zone pip advances from 1 to 2; reduced motion: the pip updates with a static result line; sound: shears snip, opt-in.
- **Lot mint** (level 2): the lot card slides into the list with its grade badge and id; reduced motion: instant insert with a highlight; sound: none.
- **Parity pause** (level 1): the banner names the lagging zone in plain words, not an alarm; reduced motion: same; sound: none.

## Open questions

- Do students read a cut counter faster as pips or as "cut 2 of 4" text?
- Which comes first in a student's plan - the cooler or the sale - and should the cooler card be shown earlier?
- Is a free-text skip reason worth it, or is a short preset list enough?

## Acceptance criteria

- [ ] A student can plant, cut, grade and sell flower zones without reading JSON or a tool name.
- [ ] Each zone shows its own cut counter and the parity rule is explained.
- [ ] Flower lots are counted in bunches and stems, never bushels.
- [ ] Every lot id is unique and shows its zone and cut.
- [ ] A cull from one zone cannot be sold as another zone's grade a.
- [ ] A lagging zone stays visible in the field view.
- [ ] Rain, frost or heat refusal is specific and offers a next step.
- [ ] Four cuts per zone can be completed and the season summary reconciles.
- [ ] The AI trace shows the zone choices, cut calls, grades and sales in order.

## Core dependencies (out of scope)

- Flower crop catalog entries, per-zone cut counters, bunch units and unique zone-cut lot ids are engine capabilities; the UI must not fake a zone-cut lot id the engine does not mint (`crop-completion.ts:1535`).
- GDD targets and per-zone advancement for flower crops are engine phenology (`crop-zones.ts`).
- Whether a flower cut operation binds a cutter and crew through the scheduler is engine work.
- Cooler capacity, grade derivation and sale settlement are server-side (`flower-quality.ts`, `flower-enterprise.ts`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - No cut board anywhere: the field card, field desk and crop desk never show the cut counter, stage, stems ready, weather gate, last grade or next action. The data is already on the wire (`observe-views.ts:2855-2880`) and per zone in the engine (`crop-zones.ts:1285-1305`). - still open
  - No parity rule surface: the engine enforces a cut ceiling per zone (`crop-zones.ts:1298-1305`) but there is no banner naming the lagging zone and no way to record a skip. - still open
  - No lot list: lots are rows in storage (`storage-desk.tsx:400-430`), with no zone, cut number, grade badge, stems, value or cooler location, and no filter by zone or grade. - still open
  - Grade attribution is absent: a cull in one zone cannot be traced because no card names the producing zone and cut. - still open
  - The heterogeneity strip does not exist; `FLOWER_CUT_STATUS` alerts with grade and vase life (`zone-observability.ts:623-680`) are never shown. - still open
  - No bloom or weather gate on the board; refusals arrive after submission through `OutcomeBanner` (`outcome-banner.tsx:190-260`). - still open
  - The cooler is a hard gate with no capacity card, days-held or degradation readout in the game. - still open
  - No flower season summary or next-year rotation note in the game; the finance desk aggregate is the only flower surface. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
