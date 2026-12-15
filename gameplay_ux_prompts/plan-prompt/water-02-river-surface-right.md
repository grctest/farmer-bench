# River surface right - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-02-river-surface-right.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The river is your big lever: strong enough to carry a whole field and cheaper to run than the well - but moody, because a dry year shrinks it. You want to read the gauge, respect the drought, and feel clever when you move water to the river on the right day.

## Goals

- Present the river right as bigger but less reliable than the well: high flow and annual limit, lower reliability, cheaper energy.
- Make the drought cutoff tangible: the gauge, the season, and a clear "the river is low" state before the player commits.
- Teach the acreage gate: a right covers acres, and a field larger than the right will be refused.
- Show setbacks from surface water, and how over-application near the river is penalised.
- Keep the `WR-<field>` right's expiry, remaining volume and energy tariff in view.
- Carry the same cold-season duties as any water source: winterisation and burst repair.

## Where it appears

- **Guided Farm:** `Water` card on the farmstead map with a `River` row and gauge, a River detail screen, field water chips, suggestion cards ("The river is running high - irrigate the north field cheaply"), journal and inbox receipts.
- **Manual:** `More Tools` -> `Water`; `buy_water_right` with source `river`, `irrigate_field`, `schedule_irrigation`, `inspect_pivot`, `winterise_irrigation`, `repair_burst_pipe`, `manage_water_ops`; entity picker for the river right and fields.
- **AI cockpit:** a `Water` job view showing the model's source choice under drought, with litres, kWh, cents and any refusal.

## Core loop

1. **Notice** the river gauge on the Water card: flow today, drought band, annual limit remaining and the right's expiry.
2. **Choose** whether to irrigate from the river, move a field to the well, or wait for rain.
3. **Confirm** with a preview that compares river and well side by side: deliverable mm, kWh, cents, annual limit after and drought availability.
4. **See** the result: field water rises, the energy receipt posts, the gauge card updates, the journal records the source.
5. **Plan** the next pass - the planner remembers the cheaper source last time but warns when the drought makes it unavailable.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy or renew river right | River card > Rights, or Shop > Water | Field, acres, annual limit (ML), years | Creates or renews the `WR-<field>` right |
| Irrigate from river | Field card or River card | Field, mm, source | Applies water, consumes right, posts energy |
| Compare sources | Irrigation dialog | Field | Side-by-side river vs well cost and reliability |
| Schedule irrigation | Planner | Field, day, amount, source | Queues a work order |
| Inspect pivot | Field card > Equipment | Field | Shows uniformity and risk |
| Winterise irrigation | Water card (autumn) | Lines | Marks the season done |
| Repair burst pipe | Burst banner | Line, crew | Restores service |
| Manage water ops | More Tools > Water | Field, outlet block/unblock | Changes drainage |

- **Control specificity:** the source choice is two side-by-side cards (River / Well) that show deliverable mm today, cents and reliability on their faces; the amount slider is bounded by the lower of the two sources' deliverable mm and defaults to the cheaper source's suggested amount, with the unit beside the value.
- **Picker over id:** the river right and field are chosen from the farm's own rights and fields by name (`WR-1 - Field 3`), never typed as an id.

## Screens and panels

- **River header:** `420 LPM max flow`, `80 ML/yr limit`, `75% reliability`, `11¢/kWh`, condition, and a status pill (`Flowing`, `Drought-limited`, `Unavailable`, `Winterised`, `Burst`).
- **Gauge card:** a simple river level with a drought band (`normal`, `low`, `critically low`), today's available share and a plain sentence explaining the cutoff.
- **Right card:** `WR-1`, field, acres, expiry, remaining ML and a `Renew` action near expiry.
- **Source comparison:** two columns, River and Well, each with reliability, tariff, deliverable mm today and estimated cents; the cheaper one is highlighted with a word, not just colour.
- **Irrigation dialog:** the shared preview block plus a one-line note of which limits bind (annual, daily, drought, burst).
- **Setback map:** river, ditches and field outlines with the surface-water setback distance and a warning when the application rate is too high near the bank.
- **Empty state:** "No river right yet. River water is cheaper but less reliable in drought."

## Feedback and consequences

- **Before commitment:** deliverable mm, litres, kWh, cents, annual limit after, drought availability, and the reliable-flow figure the gauge implies.
- **After commitment:** journal line naming the source ("Irrigated Field 1 from the river: 10 mm, 80 kWh, 880¢"), inbox receipt, gauge and cash deltas.
- **Warnings:** drought band worsening, river unavailable tomorrow (forecast), annual limit nearly used, acreage mismatch, winterisation due, burst active, soil saturated, setback breach.
- **Never hide:** that the river is cheaper per kWh but may deliver nothing in a severe drought; the reason a source is greyed out is always stated.
- **In-dialog receipt:** a river pass ends on a receipt stage naming the source, deliverable mm, litres, kWh, cents and annual limit after, with `Irrigate again` or `Done`; it stays until dismissed instead of collapsing into a toast.
- **Deal visible before commitment:** the confirm button carries the deal line (`River - 10 mm - 80 kWh - 880¢ - 24 ML left after`) so the cheaper source is chosen with its remaining volume in view.

## Progression and unlocks

- **New player:** the starter well teaches irrigation; the river right appears as a second tutorial choice after the first drought.
- **Mid game:** drought forecast and source switching; the acreage gate; setback warnings.
- **Later:** multiple river rights, variable irrigation, the irrigation controller, and mastery badges ("Moved every field to the cheaper source in time", "No pass refused for acreage").

## Failure and recovery

- `No river right for this field.` -> `Buy a river right`.
- `This right covers 40 acres - the field is 55.` -> `Increase acres`.
- `The river is below its cutoff today.` -> `Use the well` or `Wait for the gauge to rise`.
- `The annual limit is used up.` -> `Switch to the well`.
- `A burst pipe is active on this line.` -> `Repair burst pipe`.
- `The soil is saturated - more water would run off.` -> `Check drainage` or `Wait a day`.
- Each rejection is a single sentence in the journal with the next valid action; nothing is spent.

## Workers and automation

- The river pass and winterisation can be delegated as work orders; the crew panel shows crew and hours.
- The irrigation controller automation can switch sources on drought but asks for confirmation before spending on a pass.
- AI mode: the cockpit explains the model's source switch and shows the cents saved or lost.

## Accessibility and comfort

- Keyboard path from map -> Water -> river -> dialog -> confirm with a visible focus ring.
- Drought bands use text and icon alongside the gauge colour.
- Numbers carry units and use tabular figures; the comparison has a text summary.
- Reduced motion: the gauge does not animate.
- Plain language for reliability: "Usually delivers about three years in four" rather than only "75%".
- Full keyboard path: Tab reaches the gauge, the two source cards, the amount slider (arrows adjust, typed entry accepted), the preview and Confirm; Escape closes the dialog back to the field card with focus on the River action.
- At 360 px the source comparison stacks the two columns into one card per source with no horizontal overflow; the source cards and Confirm keep 44 px targets; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student learned the well basics in the first irrigation tutorial.
- **Likely misconception:** bigger flow means always available. The gauge card and the "usually delivers about three years in four" text must show the drought risk.
- **First success:** open the source comparison and pick the river as the cheaper source for one pass on a normal day.
- **Teaching order:** the gauge, source comparison, acreage gate, drought cutoff, then the shared cold-season duties.
- **Safe practice:** the comparison dialog is read-only until confirm, and the first river pass is small.

## Usability risks

- **Choosing the river during a drought cutoff** - prevention: a "below cutoff" state on the gauge before commit; recovery: use the well or wait for the gauge to rise.
- **A field bigger than the right** - prevention: acreage shown beside field size in the wizard; recovery: increase acres or pick another field.
- **Reading reliability as a guarantee** - prevention: plain language ("about three years in four") beside 75%; recovery: the gauge explains today's flow.
- **Forgetting winterisation and burst repair on the river line too** - prevention: the same shared countdown and burst banner; recovery: repair from the banner.
- **The river card greyed out with an invisible reason** - prevention: a disabled river source keeps its label and says why on its face (`below cutoff today`, `annual limit used`, `burst on this line`); recovery: the dialog points to the well or `Wait for the gauge to rise`.
- **A drought-band estimate dressed as settled** - prevention: today's available share is labelled an estimate of flow while the receipt shows what was actually delivered; recovery: the receipt and journal line repeat the settled litres beside the estimate.

## Emotional experience and pacing

- **Before:** optimism about a big, cheap source.
- **During:** reading the gauge; a little caution about the drought.
- **After:** clever satisfaction from switching on the right day; honesty when the river is low.
- **Peak and ending:** moving a field to the river just before a drought bites is the peak; the winterised river line is the ending. Remove regret from an unavailable source.

## Juice and feedback moments

- **Source comparison opens** (level 1): two columns fill with tariff and reliability, and the cheaper one is named in words; reduced motion: same; sound: none.
- **River pass settles** (level 2): the gauge drops a notch and the energy receipt posts; reduced motion: instant values; sound: water, opt-in.
- **Drought band worsens** (level 1): the gauge band changes with a plain sentence; reduced motion: same; sound: none.
- **Winterisation** (level 2): the season's river lines drain; reduced motion: instant; sound: none.

## Open questions

- After one pass, does the river feel meaningfully different from the well?
- Is the drought forecast early enough to change a decision?
- How do we teach the acreage gate before the first refusal?

## Acceptance criteria

- [ ] A student can buy a river right and irrigate a field without reading JSON or a tool name.
- [ ] The river's size and reliability advantage over the well are shown before purchase.
- [ ] The drought state and its effect on today's water are visible before confirming.
- [ ] A field larger than the right's acres is refused with the acreage and the fix.
- [ ] Energy cost in cents is shown before every pass.
- [ ] The cheaper source is identified for the current day with a reason.
- [ ] A burst pipe blocks and can be repaired from the banner.
- [ ] The pass appears in the journal/inbox and can be inspected from the river screen.
- [ ] A rejected pass changes nothing.
- [ ] No raw tool name, JSON or right id appears on a player surface; the right is a labelled picker (`WR-1 - Field 3`) and ids live only in hover titles.
- [ ] The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted; a test names that the slider cannot exceed the drought-limited maximum.
- [ ] The pass ends on a receipt stage naming the source and the settled litres, kWh and cents; the receipt is a live region.
- [ ] Every greyed source states its reason in text, not only a dimmed colour; a test names that a below-cutoff river is disabled with a visible reason.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- River flow, reliability, drought cutoff and tariff are catalog and weather-engine values.
- The source-selection ordering (cost, reliability, id) is engine logic; the UI only explains the outcome.
- Setback distances and burst events are engine rules.
- Crop water-stress response is engine calibration.
