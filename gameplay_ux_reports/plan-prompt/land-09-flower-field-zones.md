# Flower field zones - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-09-flower-field-zones.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine runs repeat-cut flowers per zone (a cut-indexed lot id, a per-zone cut counter, a final-cut rule) and the dashboard shows whole-field cut progress plus a capable florist bench with grades, vase life, cooler facts and a sale gate; but there is no cut board, no per-zone pips or parity rule, no bloom chips, no bunch-lot card after a cut, and the flower cut status alert is not even listed in its own tool description.

## What the prompt asks for

- Make repeat-cut flowers a zone-by-zone rhythm: `cut_flowers` and `sunflower_flowers` each advance through four cuts.
- Keep one cut counter per zone (1-4) and show the parity rule: zones advance together, or the player records an explicit skip.
- Measure flowers in bunches and stems - never bushels, moisture or test weight.
- Mint a unique lot for every zone and cut with a florist grade (`a / b / c / cull`) derived from that zone's stems.
- Preserve heterogeneity: a lagging or failed zone stays visible in the field view.
- Carry zone flower history into the next season so rotation memory is real.
- Teach the full cycle: plant, grow, cut, grade, sell, repeat.
- Guided Farm: a flower field card with a `Cut board`, per-zone bloom chips, a cooler and grader card, and bunch-lot cards in the inbox.
- Manual: More Tools > Fields > Zones (plant, cut, grade) and > Sales (sell a bunch lot), with zone and lot pickers.
- AI cockpit: a per-zone cut trace with GDD, cut counter, weather gate, minted lot and grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-zone cut counter with pips | no | no | no | The engine tracks the zone flower cycle and increments `cutsThisYear` (`crop-zones.ts:1285-1310, 1445-1490`); the zone board shows stage and GDD only (`field-desk.tsx:826-833`) |
| Whole-field cut progress | partial | partial | no | Field stand card: `Flower cuts 2 of 4 this year · next cut after 260 GDD · cut with <tool>` (`field-stand-card.tsx:575-590`), with `Bloom stage: Not published` (`field-stand-card.tsx:589-592`) |
| Parity rule and explicit skip | no | no | no | No parity state is modelled or displayed; the cut counter is per zone in the engine (`crop-zones.ts:1445-1490`) but no UI reads it |
| Bunch/stem units, never bushels | partial | partial | no | Lots show `quantity` + `unit` (`florist-bench.tsx:244-246`), storage maps flower to `cut flowers` (`storage-desk.tsx:233`), and `FLOWER_BUNCH_ONLY` explains the rule (`language.ts:79`); the cut form itself still comes from the generic harvest inputs (`action-catalog.ts:260-266`) |
| Unique lot per zone and cut | partial | partial | no | The engine mints `L-{field}-{zone}-{crop}-Y{year}-cutN` (`crop-zones.ts:1406-1410`); the florist bench lists lot ids (`florist-bench.tsx:240-278`), but nothing ties a lot card to the cut that made it in the inbox |
| Grade shown, derived from the zone's stems | partial | partial | no | Grade comes from the persisted flower-quality snapshot (`storage.ts:1854`) and renders as a letter word (`florist-bench.tsx:27-44, 243`), with the grade ladder (`florist-bench.tsx:287-303`); there is no per-zone grade form and no `cull` relabel guard in the UI |
| Cooler and grader card | partial | partial | no | Florist bench: cooler temperature and RH, wilting warning, no-cooler path and decay not published (`florist-bench.tsx:381-446`); no capacity in bunches, days held or degradation table |
| Heterogeneity strip keeps a lagging zone visible | no | no | no | All flower rows are enterprises and lots (`florist-bench.tsx:53-72`); no per-zone mini-cards exist |
| Zone flower history carried next season | no | no | no | History is per field and rotation-only (`crop-plan.ts:1018-1087`); no flower cut history exists |
| Zone cut status alert | no | no | partial | The engine raises `FLOWER_CUT_STATUS` with cut count, grade and vase life (`zone-observability.ts:483-500, 613-660`); `get_zone_alerts` exists but its description lists only four alert types (`observability.ts:1536`) |
| AI per-zone cut trace | no | no | partial | Round trace groups calls by domain (`decision-trace-panel.tsx:107-160`); no per-zone GDD, cut or grade trace |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The cut is a generic harvest.** `harvest_field` carries the whole-field cut (`crop-completion.ts:1413-1630`), and zone cuts go through `zones[]` text args (`field-work.ts:215-282`); no flower-specific form shows the zone, the cut number, the stems, or the parity state.
- **The bloom gate is not on screen.** `Bloom stage: Not published` is honest, but the engine does publish GDD accrued and target, so a per-zone bloom chip could show progress without inventing a stage (`field-stand-card.tsx:589-592`).
- **The cut counter is invisible.** The engine keeps it per zone (`crop-zones.ts:1445-1490`), while the UI shows one whole-field number (`field-stand-card.tsx:577-582`).
- **Parity is absent.** Nothing models "Zone 4 has not made cut 2, cuts 3-4 are paused", so a zone can silently fall behind.
- **The lot is a storage row.** Lot grade and vase life appear in the florist bench (`florist-bench.tsx:240-318`), but a cut produces no inbox card, no `FLW-Z3-C2` receipt and no `Sell now` / `Cut another zone` choice.
- **Grade is engine-derived, so a grade picker would be a lie.** The prompt asks for a picker; the honest UI shows the derived grade with its basis and refuses to let a cull be relabelled (`storage.ts:1854`; `flower-plan.ts:76-95`).
- **The cooler card is thin.** Temperature and RH appear per lot, but there is no capacity in bunches, days held or degradation forecast; the decay rate is explicitly not published (`florist-bench.tsx:442-445`).
- **The zone alert is undiscoverable.** `FLOWER_CUT_STATUS` exists (`zone-observability.ts:613-660`) but the `get_zone_alerts` description omits it (`observability.ts:1536`), and the required `zoneId` is typed by hand.
- **No season summary.** The enterprise budget shows cuts per crop (`florist-bench.tsx:199-213`) but there is no stems-by-zone-and-cut summary or next-year note.

## Proposed UX

- **Cut board** on the flower field card: one row per zone with the zone name, acres, GDD progress bar against the target, cut pips 1-4 as numbered circles with `cut 2 of 4` in the accessible name, stems ready, a weather gate chip (`OK / rain / frozen / heat`), last grade, and one primary verb (`Cut` or `View growth`).
- **Parity banner** above the board: `Zone 4 has not made cut 2. Cuts 3-4 are paused until it catches up, or record a skip.` with `Record a skip` asking for a reason from a short list before later cuts unlock.
- **Cut form** (shared shell): `Zone 3 · cut 2 of 4`, expected stems and grade range as `estimate`, cooler space, labour, and a preview of blocks (`not at bloom - GDD 640 of 900`, `frozen`, `cooler full`). The grade is read-only: `Grade b - good (derived from the zone's stems)`.
- **Cut receipt:** `Zone 3, cut 2: 1,240 stems, grade b - lot FLW-Z3-C2 minted` with the cooler location and `Sell now` / `Cut another zone`.
- **Lot list:** lot id, zone, cut number, grade badge with a word, stems, value and cooler location, filterable by zone and grade; a cull badge never reads as a premium grade.
- **Heterogeneity strip:** per-zone mini-cards side by side with the field total underneath and a note on how it was combined, so a lagging zone is a task, not a failure.
- **Cooler card:** capacity in bunches, temperature and RH, days held, and a grade-degradation note that says what is not published instead of guessing.
- **Season summary:** stems by zone and cut, grade mix, revenue, costs and a rotation note for next year.
- **Empty state:** `No flower zones yet. Create zones on a flower field, then plant cut flowers or sunflowers.`
- **Primary flow:** notice a zone approaching bloom -> check stage, cut counter, weather and trafficability -> cut ready zones under parity -> grade and mint -> sell or cool -> repeat cuts 2-4.

## Data and server needs

- Project the per-zone flower cycle (`cutsThisYear`, `expectedCutsPerYear`, `gddAccrued`, `gddTarget`, parity state) into `desks.crop` or the field observation instead of only whole-field `flowerCutting` (`observe-views.ts:3423`).
- Publish the lot's zone and cut as typed fields on the flower lot, with the derived grade and its basis (`storage.ts:1854`; `crop-zones.ts:1406-1410`).
- Add `FLOWER_CUT_STATUS` to the `get_zone_alerts` description and return it with the zone name (`observability.ts:1529-1570`; `zone-observability.ts:613-660`).
- Expose a parity/skip record on the work order so a skip is documented rather than inferred (`crop-zones.ts:1445-1490`).
- Project cooler capacity, held bunches and days held from the storage slice; the degradation rate stays `not published` until the engine publishes it (`florist-bench.tsx:442-445`).
- Carry zone flower history across seasons (engine-owned persistence).
- Add `FLOWER_ZONE_PARITY_PAUSED`, `FLOWER_CUT_LIMIT` and cooler codes to `language.ts` beside the existing flower entries (`language.ts:79-93`).

## Accessibility

- Cut counters are numbers with pips, and the accessible name carries `cut 2 of 4`.
- Grades are a letter plus a word (`b - good`) with an icon, never a colour alone.
- The cut board is a real table with headers; the map overlay is optional.
- Bunch and stem counts use tabular figures.
- Keyboard path: field -> cut board -> zone row -> cut form -> receipt, with focus returned to the row.
- At 360 px the board rows and lot list stack as cards, buttons keep 44 px targets, and the parity banner stays above the fold.
- Reduced motion stops the bloom pulse and the pip tick; the pip updates with a static result line.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (zone, acres, stage) and knows flowers are cut repeatedly and sold in bunches and stems.
- **Likely misconception:** one field means one cut. Four numbered pips per zone make the repeat rhythm visible immediately.
- **First success:** plant two zones, cut the first zone at bloom, and see `FLW-Z1-C1` appear in the lot list with its grade badge.
- **Teaching order:** zones and the bloom gate, cutting, grading and lot minting, parity, the cooler, then selling by grade.
- **Safe practice:** a starter flower field keeps the first cut low-stakes, and a refused cut leaves the zone and the lot list unchanged.

## Usability risks

- **Cutting a zone that is not at bloom** - prevention: the cut is disabled with `GDD 640 of 900` beside it; recovery: the row offers `View growth` and nothing changes.
- **Reading one zone's grade as the field's grade** - prevention: every lot names its zone and cut; recovery: the heterogeneity strip shows each zone's last grade side by side.
- **Forgetting parity** - prevention: the banner names the lagging zone; recovery: `Record a skip` asks for a reason and unblocks later cuts.
- **Trusting a lot value before grading** - prevention: the cut result is labelled `estimate` until the lot is minted; recovery: the lot list shows the settled grade and value.
- **A cut refused with no visible reason** - prevention: the disabled cut says `not at bloom`, `frozen` or `cooler full`; recovery: the row offers `View growth`, `Wait for the forecast`, `Sell now` or `Expand the cooler`.
- **A duplicate lot id read as success** - prevention: minting is refused with `nothing was minted` and the list unchanged (`language.ts:82-83`); recovery: `View history` shows the existing lot.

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

- Do students read a cut counter faster as pips or as `cut 2 of 4` text?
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
- [ ] The cut board, grade view and sale form share one shell, and no lot id is typed by the player - it is generated and shown read-only.
- [ ] Stems and bunches are bounded whole numbers with units, and a lot's value is labelled `estimate` until the lot is minted.
- [ ] Each cut and sale ends in a receipt, and a cull never carries another zone's grade.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a zone's cull cannot be sold as another zone's grade a".

## Core dependencies (out of scope)

- Flower crop catalog entries, per-zone cut counters, bunch units and unique zone-cut lot ids are engine capabilities; the UI must not fake them.
- GDD targets and per-zone advancement for flower crops are engine phenology.
- Whether a flower cut binds a cutter and crew through the scheduler is engine work.
- Cooler capacity, grade derivation and sale settlement are server-side.
