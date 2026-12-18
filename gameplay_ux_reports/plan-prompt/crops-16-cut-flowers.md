# Cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-16-cut-flowers.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Cut flowers are well represented: the field stand card shows "Flower cuts X of Y this year · next cut after Z GDD" (`src/_astro/src/components/game/field-stand-card.tsx:575-596`), the florist bench shows a grade mix, per-crop cut counts, bunches on hand, a cull share, grade badges with words, stems/blooms/turgor/damage details, vase-life days and cooler readings (`src/_astro/src/components/game/florist-bench.tsx:121-299`), and a sale gate names the cooler, vase-life and grade checks (`src/_astro/src/game/flower-plan.ts:28-116`). But the defining fantasy — cutting at the exact bloom and racing freshness into the cooler — is not taught: the field card explicitly says "Bloom stage: Not published", the price ladder and settled bunch price are "not published", and there is no mandatory "Cool now" step, cool-space check before cutting, or per-grade price. The cull path is honest (`flower-cull-tray.ts:49-121`).

## What the prompt asks for

- Plan four cuttings per season and manage regrowth after each cut.
- Cut at flowering — not too early (short stems) or too late (faded, seeding blooms).
- Grade bunches honestly (a/b/c/cull) and understand what each earns.
- Move bunches into the cold chain fast and keep temperature and humidity in range.
- Learn why a warm cooler quietly destroys value overnight.
- Guided Farm: field card with four-cut counter and bloom meter, Cooler card, Florist Orders inbox.
- Manual: guide, cut work order, grade inspector, cooler hold action, florist sale.
- AI cockpit: per-cut view of bloom decisions, cooler nights, grades and bunch sales.
- Cut form: zone multi-select, crew/cutter pickers, cooler-slot pickers with days held, derived read-only bunch count.
- Hold nights default 1 (bounded 1-14); sale quantity bounded by graded bunches; buyers filtered to contracts accepting that grade.
- Accessibility: text bloom percentage and stage, badges with letter+word+shape, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-cut counter and regrowth | yes | yes | no | "Flower cuts X of Y this year · next cut after Z GDD" (`field-stand-card.tsx:575-590`); per-crop cut count on the bench (`florist-bench.tsx:195-209`) |
| Bloom meter with percentage and stage | no | no | no | Field card says "Bloom stage: Not published — the engine reports cuts taken and GDD to the next cut" (`field-stand-card.tsx:591-594`) |
| Grade mix a/b/c/cull | yes | yes | no | Grade ladder `cull, florist_c, florist_b, florist_a` (`processing-plan.ts:305-311`); mix bar and words (`florist-bench.tsx:160-176`) |
| Grade inspector with stems/bloom/defects | partial | partial | no | Lot list shows stems cm, blooms, turgor %, damage % and a grade word (`florist-bench.tsx:221-282`); no per-grade picture/description |
| Cooler capacity and temperature/humidity | partial | partial | no | Holdings show holding °C and RH (`florist-bench.tsx:261-268`); "No cooler" warning with vase-life note (`:406-412`) |
| Sale gate: cooler / vase life / grade | yes | yes | partial | `flowerSaleGate` blocks on cooler alert, expired vase life and warns on short vase life or cull (`flower-plan.ts:28-116`) |
| Price per grade / settled bunch price | no | no | no | "Price ladder … not projected" and one market price per product (`florist-bench.tsx:489-494`, `:269-273`) |
| Mandatory "Cool now" step with countdown | no | no | no | No cooling gate on the cut; vase-life is shown after the fact (`florist-bench.tsx:243-260`) |
| Cool-space check before cutting | no | no | no | No cut dialog with cooler reservation; `COOLER_FULL` only fires later (`language.ts:100-101`) |
| Derived read-only bunch count | partial | partial | no | Bunches on hand and settled-vs-cap counts shown (`florist-bench.tsx:192-209`); no cut-time derived count |
| Cull handling with no cash | yes | yes | no | Cull rows, disposal costs and cull actions filtered to flower lots (`flower-cull-tray.ts:49-121`); buyer rule says cull never sells premium (`florist-bench.tsx:527-531`) |
| Empty state / guided first cut | partial | partial | no | "No lots" states exist in the bench; no guided four-cut lesson |

## Gaps

- **No bloom meter.** The field card says bloom stage is not published (`field-stand-card.tsx:591-594`), so "cut at the exact bloom" cannot be taught.
- **No cut dialog.** Zone, crew, cutter and cooler-slot pickers do not exist for a flower cut; the action catalog has a generic florist settlement (`action-catalog.ts:1326-1330`) but no cut work order with derived bunch count.
- **No price ladder.** The bench says the A/B/C ladder and cull price are settlement inputs not projected (`florist-bench.tsx:489-494`), and `flowerSaleGate` marks settlement price "not published" (`flower-plan.ts:97-103`).
- **No cool-now gate.** The gate reads cooler alerts after the fact (`flower-plan.ts:32-48`; `language.ts:98-101`), so there is no immediate freshness penalty on the cut.
- **Decay rate is not published.** "The engine applies cooler decay each night but does not publish a per-day grade-step rate" (`florist-bench.tsx:438-441`).
- **Grade inspector lacks per-grade pictures/descriptions**, showing raw measurements only (`florist-bench.tsx:221-282`).

## Proposed UX

- **Field card.** Keep the four-cut counter (`field-stand-card.tsx:575-590`) and add a bloom meter — a text percentage and stage name — once the engine publishes it; until then show "Bloom stage: not published" and use GDD-to-next-cut as the honest proxy.
- **Cut review dialog.** Zone multi-select, crew/cutter pickers of what is free, cooler-slot pickers listing free shelves with days held, and a derived read-only bunch count with a "bunches" chip. Before Confirm restate bunch estimate, predicted grade range, reserved cooler slot and crew hours; a full cooler blocks with "Free space or cull first" and offers sell / discard culls / hold. Reuse the **action dialog** preview/receipt (`action-dialog.tsx:115,1043-1082`) and named **entity pickers** (`entity-options.ts:171-200`).
- **Mandatory Cool now step.** After the cut, a countdown and a prominent Cool action; delays show an immediate freshness penalty attributed to the delay. Reuse `COOLING_REQUIRED` / `COOLER_FULL` copy (`language.ts:98-101`).
- **Grade inspector.** Letter + word + shape badges ("A — premium"), with stems, bloom openness and defects described for each grade; keep the existing measurement lines (`florist-bench.tsx:221-282`).
- **Cooler.** Capacity in bunches, temperature/humidity gauge and shelves by lot with days held and a freshness bar; warm shelves carry a warning. Hold nights default 1, bounded 1-14. Warm nights reduce grade and the nightly report attributes the loss to the cooler.
- **Florist market.** Standing orders and price per bunch by grade once published; until then mark "market price not published" rather than showing one product price as a grade price (`florist-bench.tsx:489-494`).
- Reuse **Records/Crop guide**, **farm map**, **field card**, **processing desk**, **florist bench**, **storage desk**, **action dialog**, **market desk**, **inbox**, **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish bloom stage percentage and stem-length outlook on the field observation so the cut gate can be honest (`field-stand-card.tsx:591-594` says it is not published).
- Publish a per-grade bunch price ladder and cull price; currently one price per flower product is projected (`florist-bench.tsx:489-494`; `flower-plan.ts:97-103`).
- Publish cooler capacity by shelf/slot and a per-day decay/grade-step rate (`florist-bench.tsx:438-441`).
- Publish the derived bunch count at cut time and a hard cooling gate (core, see below).
- Redaction: unpublished price/capacity reads "not published", never zero.

## Accessibility

- The bloom meter shows a text percentage and stage name; grade badges pair letter, word and shape, never colour alone.
- Cooler temperature is announced on focus and in the nightly summary; full keyboard path through cut, grade, cool and sell; reduced motion stops bloom animations but keeps values.
- At 360 px cut review, grade inspector and cooler stack in one column with no horizontal overflow; grade tiles and cooler slots at least 44 px.
- Axe reports no serious/critical violations; a grade badge's accessible name reads "A, premium", matching visible content.

## Player mental model and learnability

- **Prerequisites:** harvested a specialty crop, can read a bloom stage, knows a lot can carry a grade.
- **Likely misconception:** flowers keep on the field once cut. A mandatory "Cool now" step with a countdown must show freshness falling immediately.
- **First success:** one guided cut, grade the bunches a/b/c, move them into the cooler and sell a premium bunch.
- **Teaching order:** four-flush cycle, cutting at bloom, grading, cold chain, cooler capacity, florist orders, termination after cut 4.
- **Safe practice:** the first cut is guided end to end; cut review shows grade range and cooler check before committing.

## Usability risks

- **Cutting with a full cooler** - prevention: cut dialog checks space and blocks with "Free space or cull first"; recovery: sell, discard culls or hold.
- **Delaying the cool step** - prevention: mandatory "Cool now" countdown; recovery: freshness penalty shown immediately and attributed to delay.
- **Cutting too early or too late** - prevention: bloom meter names stage and stem outlook; recovery: grade inspector explains short stems or faded blooms.
- **Trusting a warm cooler** - prevention: warm shelves warn; recovery: nightly report attributes grade loss and offers salvage.
- **Grade badge carried by colour alone** - prevention: letter, word and shape; recovery: inspector lists defects that produced the grade.
- **Cooler-hold dialog with no way out** - prevention: Escape with discard guard and focus return; recovery: draft keeps the nights entered.

## Emotional experience and pacing

- **Before:** florist excitement — armfuls of colour ahead.
- **During:** brisk cut-grade-cool rush against the decay clock.
- **After:** delight at a premium sale, or a clear reason a lot went cull.
- **Peak and ending:** first bouquet graded A is the peak; season recap of best cut and cooler losses is the ending. Remove silent-cooler panic.

## Juice and feedback moments

- **Bunch lot graded** (level 2): badge settles with letter, word and shape; reduced motion: text badge; sound: none.
- **Bunches enter the cooler** (level 2): freshness bar resets and shelf fills; reduced motion: bar value updates; sound: opt-in hum.
- **Nightly cooler report** (level 1): warm shelves drain a notch with loss attributed; reduced motion: static values; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Is four flushes per season the right rhythm, or exhausting before cut 4?
- How much cooler management is fun before it becomes babysitting?
- Do grades a/b/c/cull teach market judgement, or only a price ladder?

## Acceptance criteria

- [ ] The player can cut, grade, cool and sell bunches without JSON or a tool name.
- [ ] Cooler capacity is checked before a cut is confirmed.
- [ ] Every lot shows grade, cooler history and price before sale.
- [ ] The four-cut counter and regrowth are visible after each cut.
- [ ] Cull handling is clear and never pays cash.
- [ ] Warm-cooler losses are attributed and recoverable.
- [ ] The flow works keyboard-only with reduced motion.
- [ ] Zone, cooler slot and buyer are pickers; no typed ids.
- [ ] Bunch count is derived and read-only; sale quantity bounded by graded lot.
- [ ] Cut review shows cooler reservation and grade range before commitment and ends in a receipt.
- [ ] Cooler and grade inspector fit 360 px with no overflow and no serious/critical axe violations; badges carry letter, word and shape.

## Core dependencies (out of scope)

- Publishing the cut counter, bloom-stage gate and per-cut GDD.
- A hard cooling gate immediately after cutting (core guarantee; the UI can only warn today).
- Bunch unit, florist grades, bunch-denominated cooler and nightly decay must exist server-side.
- Per-grade bunch price ladder and cooler capacity published to the information projection.
