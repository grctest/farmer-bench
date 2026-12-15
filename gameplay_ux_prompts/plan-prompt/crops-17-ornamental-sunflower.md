# Ornamental/sunflower cut flowers - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-17-ornamental-sunflower.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are growing sunshine by the stem: tall, straight sunflowers headed for florist bunches. The delight is seeing a cheap hive turn into longer stems and fuller blooms, cutting at the perfect open bloom, and selling a premium bunch - while never once confusing your flower crop with the oilseed sunflower that goes to the crush plant.

## Goals

- Grow a cut-stem sunflower crop distinct from the oilseed sunflower.
- Arrange pollination at bloom (a hired hive is a real input that improves stem and bloom quality).
- Cut at the bloom stage, grade bunches (a/b/c/cull), and keep them cool.
- Sell bunches to florist channels in stems and bunches, never bushels or pounds.
- Understand the shared disease/rotation pressure with other sunflowers and beans.

## Where it appears

- **Guided Farm:** a "Cut sunflowers" field card with a bloom meter, a Pollination chip and a Hive card; a Florist Orders inbox.
- **Manual:** the crop guide record, hive arrangement action, cut work order, grade inspector, cooler and florist market.
- **AI cockpit:** pollination, cut-timing and grade decisions with their effect on bunch value.

## Core loop

1. **Notice:** the field card shows stage, predicted bloom date, pollination status and stem-quality outlook.
2. **Choose:** arrange a hive, spray or not, cut now or wait.
3. **Confirm:** hive cost, crew and cutter hours, cooler space.
4. **See:** bloom quality, stem length, bunch count, grade mix and cooler freshness.
5. **Next:** sell, hold or cull, and plan the next block.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Arrange hive | Hive card or field card | Hive density, cost | Pollination status improves at bloom |
| Spray field | Action dialog | Product, rate, window | Pest control, with bee-hazard warning |
| Cut stems | Field card "Cut" | Crew, cutter, zone | Creates a bunch lot |
| Grade bunches | Lot drawer | a / b / c / cull | Grade per lot |
| Move to cooler | Lot drawer | Cooler slot | Cold storage with decay clock |
| Sell bunches | Florist order or Market | Buyer, grade, quantity | Cash or receivable |
| Rotate block | Plan queue | Next crop | Shows shared disease pressure warning |

- **Hive and spray forms:** hive density is a bounded number (hives per acre, default 1) with cost updating live; the spray product is a picker, the rate is bounded to the label range, and the window is a select - "dusk" is a choice, not typed text.
- **Cut and sale:** zone, cutter, crew and cooler slot are pickers, the bunch count is derived and read-only, and the sell quantity is bounded by graded bunches with stems or bunches as the only unit chips.

## Screens and panels

- **Field card:** "Ornamental sunflowers - cut flowers, not seed oil" label, bloom meter, stem-quality stars, pollination chip ("Hive nearby", "No hive"), water and nitrogen stress chips.
- **Hive card:** cost, density, expected stem/bloom lift and a "place before bloom" deadline.
- **Cut review dialog:** bunch estimate, grade range, stem length, rain and wind risk, cooler check.
- **Grade inspector:** stem length, bloom openness, petal damage, with a/b/c/cull descriptions.
- **Cooler:** bunch capacity, temperature and humidity, freshness per lot.
- **Florist buyer panel:** price per bunch by grade and standing orders.
- **Rotation warning:** when planning the next crop, show the shared Sclerotinia pressure with sunflower and dry bean.

## Feedback and consequences

- **Before spraying at bloom:** a bee-hazard warning if hives are present, with "spray at dusk or skip" options.
- **After arranging a hive:** pollination status changes and the stem-quality outlook improves - a visible cause and effect, not a toast.
- **Before cutting:** bunch estimate and grade range; a too-early cut warns of short stems and tight blooms.
- **After cutting:** bunch lots with grade, cooler prompt and sales options.
- **Never bushels:** every quantity says "bunches" or "stems". A stray bushel label anywhere is a bug the player should never see.
- **Deal before commitment:** hive placement previews cost and the expected stem/bloom lift range before it is booked, and the spray dialog names the bee hazard before the rate is confirmed.
- **Receipt stage:** hive, spray, cut and sale each end on a receipt inside the dialog - cost, pollination change, grade mix, price - with the stem-quality stars updated on the card behind it.

## Progression and unlocks

- First block is guided: plant, watch, cut one bunch lot, sell.
- Hive arrangement unlocks at first bloom; grading and cooler after the first cut; florist contracts after the first sale; rotation planning after the first season.

## Failure and recovery

- Poor pollination is explained ("fewer visits, shorter stems") with a hive as the next action, not a penalty with no cause.
- Rain, wind or heat damage lowers grade and is attributed on the lot.
- A warm cooler downgrades bunches with a salvage sale path.
- Hail can destroy a stand: the field card explains it and offers replant or a new block.
- A rejected lot goes to a lower outlet; no phantom inventory and no cash mint.

## Workers and automation

- A cutting crew and flower cutter are booked on the cut dialog, with a hired-crew fallback.
- Hive service is a delivered input, shown as a card with its cost and effect.
- The advisor may suggest "place the hive before bloom" or "cut tomorrow"; Manual never acts automatically.

## Accessibility and comfort

- Bloom and stem quality show numbers and words, not just icons.
- Bee-hazard warnings are announced and shown with an icon plus text.
- Keyboard path through hive, spray, cut, grade, cool and sell.
- Units are always spelled out; reduced motion keeps the bloom meter readable.
- The hive card, cut review and florist panel fit 360 px in one column with no horizontal overflow; hive and grade controls are at least 44 px targets.
- Axe reports no serious or critical violations in the cut review; the pollination chip's accessible name reads "Hive nearby" or "No hive", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student has grown a cut flower or pollinated crop and knows a bunch lot can carry a grade.
- **Likely misconception:** this is the oilseed sunflower crop. The label "Ornamental sunflowers - cut flowers, not seed oil" must appear wherever the crop does.
- **First success:** place a hive before bloom, see stem quality improve, cut one bunch lot at open bloom and sell it to a florist.
- **Teaching order:** cut flowers versus seed oil, hives and stem quality, bloom-stage cutting, grading, the cooler, florist orders, shared Sclerotinia rotation pressure.
- **Safe practice:** the first block is guided - plant, watch, cut one bunch lot, sell - and the hive card shows cost and expected lift before placement.

## Usability risks

- **Spraying at bloom with hives present** - prevention: the bee-hazard warning offers "spray at dusk or skip"; recovery: a pollination-impact line explains any grade loss.
- **Mixing the crop up with oilseed sunflower** - prevention: the cut-flower label and stem/bunch units everywhere; recovery: the lot card confirms the crop id and channel.
- **Cutting too early** - prevention: the bloom meter and cut review warn of short stems and tight blooms; recovery: the grade inspector explains the result.
- **Expecting a premium without pollination** - prevention: the pollination chip reads "No hive" beside the stem-quality outlook; recovery: a late hive is offered if the window allows.
- **A bee-hazard warning carried by color alone** - prevention: the icon is paired with the sentence and the "spray at dusk or skip" choices; recovery: a pollination-impact line explains any grade loss.
- **A Cut blocked by cooler space with no visible reason** - prevention: the button says "Cooler full" with the free-space count; recovery: the same line opens the cooler to sell or cull.

## Emotional experience and pacing

- **Before:** cheerful ambition - growing sunshine by the stem.
- **During:** a bright, busy bloom-and-cut stretch with hives and weather to watch.
- **After:** pride in a full, tall bunch, or a clean lesson about timing.
- **Peak and ending:** the opened hive lifting stem quality is the peak; the florist sale ticket is the ending. Remove the feeling that these are just small oilseeds.

## Juice and feedback moments

- **Hive arrives** (level 2): bee glyphs cross the blooms and the stem-quality stars fill; reduced motion: stars and number; sound: opt-in buzz.
- **Bunch cut** (level 2): stems line up into a bunch with a grade preview; reduced motion: the bunch card appears; sound: opt-in snip.
- **Florist sale** (level 3): the price per bunch counts up by grade; reduced motion: final numbers highlighted; sound: opt-in register chime.

## Open questions

- Will a distinct label be enough to stop confusion with the oilseed crop across a whole season?
- Does the stem-quality star display communicate more than a single letter grade?
- How early must the hive deadline be stated so a missed hive feels fair?

## Acceptance criteria

- [ ] The crop is clearly labelled as cut flowers, distinct from oilseed sunflower, everywhere it appears.
- [ ] Pollination has a visible, explained effect on stem or bloom quality.
- [ ] All quantities are in stems or bunches, never bushels or pounds.
- [ ] Cutting is gated on the bloom stage and the reason for a block is shown.
- [ ] Cooler capacity and freshness are visible before and after a cut.
- [ ] Grades and prices are inspectable before sale.
- [ ] Keyboard-only play completes the loop.
- [ ] Hive density, spray rate and sell quantity are bounded, unit-labelled and defaulted; none accepts free text where a picker exists.
- [ ] The hive and spray dialogs show cost, effect range and the bee hazard before commitment, and each ends in a receipt.
- [ ] Every quantity on every surface reads in stems or bunches - a bushel or pound label fails the test.
- [ ] The cut review and florist panel at 360 px have no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- A distinct crop id, stem/bunch unit and florist grades must exist in the catalog and server.
- The pollination-boost response and the bloom-stage cut gate must be live mechanics, not notices.
- The cooler asset, bunch capacity and nightly stem decay are server-side systems.
- The shared pathogen/rotation group with sunflower and dry bean must be exposed at plan time.
