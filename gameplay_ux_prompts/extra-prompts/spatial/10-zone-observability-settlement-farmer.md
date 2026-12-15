# Zone-observability-settlement farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/10-zone-observability-settlement-farmer.md`. Focus: the Guided Farm experience of planting and harvesting a mixed multi-zone field without a zone slipping through.

## Player fantasy

Your field is a patchwork: beans here, fallow there, a zone still holding last season's crop. You give one order - "plant the empty zones" or "harvest the ready ones" - and the farm walks the patchwork with you, zone by zone, telling you what it will do, what it will skip and why. Every planted zone settles exactly once.

## Goals

- **See the patchwork**: each zone's acres, crop, stage and state are visible before the player acts.
- **Plan every zone**: the plant and harvest plans enumerate all zones with no omission and no duplicate.
- **Surface the mixed field**: a skipped or different-crop zone produces a visible notice, not a silent skip.
- **Plant once**: each intended zone is planted exactly once.
- **Advance once**: each planted zone advances once per tick, none skipped or double-stepped.
- **Harvest once**: each planted zone settles a harvest.
- **Settle idempotently**: a repeated settlement shows the existing receipt instead of counting again.
- **Leave evidence**: a season report that shows every planted zone settling exactly once.

## Where it appears

- **Guided Farm:** the field card's zone list with crop chips, the "Plant all zones" and "Harvest all zones" verbs, the fanout plan dialog, the mixed-field notice, the zone settlement receipt and the Season report's Zone lifecycle evidence card.
- **Manual:** the zone plant and harvest tools with per-zone pickers.
- **AI cockpit:** the job view shows the fanout plan, skipped zones and settlement ids.

## Core loop

1. **Notice** the field card: four zones, two planted, one fallow, one with a different crop.
2. **Choose** "Harvest all zones" or "Plant all zones".
3. **Confirm** after the plan lists each zone with its action or skip reason and the total.
4. **See** per-zone receipts and a mixed-field notice if any zone was skipped.
5. **Plan** the skipped zone: harvest it separately, or wait for its crop.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the zone plan | Field card | Field | One row per zone with action or skip reason |
| Plant all zones | Field card > Plant | Seed, crew | Planted zones with receipts |
| Harvest all zones | Field card > Harvest | Crew | Harvested zones with settlement receipts |
| Review skipped zones | Mixed-field notice | - | Each skip with its reason and next step |
| Read a settlement receipt | Zone card | Zone | Amount, quality and a settle-once id |
| Open Zone lifecycle evidence | Season report > Zone lifecycle evidence | Season | Pass, fail or unavailable per guarantee |
| Pick the seed | Fanout plan dialog | Seed | A seed picker with crop, stock and unit labels; the same seed applies to every planted zone |
| Filter the zone plan | Fanout plan | Filter | "All", "will act", "skipped" as a select with counts, so a skip cannot hide in a long list |

## Screens and panels

- **Zone list:** zone, acres, crop, stage, days in stage and state ("planted", "ready", "fallow", "different crop").
- **Fanout plan:** a row per zone - "will plant", "skip: already planted", "skip: different crop", "skip: still growing".
- **Mixed-field notice:** "2 zones were skipped: B is already planted; D has a different crop."
- **Settlement receipt:** per zone, the amount, quality and a "settled once" id.
- **Double-settle guard:** "This zone is already settled today" with a link to the existing receipt.
- **Evidence card:** plan coverage, plant, advance, harvest and settlement rows.

## Feedback and consequences

- **Before commitment:** the plan shows every zone and every skip reason, with the total acreage to be worked.
- **After commitment:** "Harvested A and C. Skipped B (already settled), D (different crop)."
- **Warnings:** "Mixed field - some zones will be skipped" appears before confirm, not after.
- **Never hide:** a skipped zone or a settlement id; both stay in the notice and the journal.
- **Deal before commitment:** the plan footer totals the zones to plant or harvest, the seed units and the crew cost, and repeats every skip reason before Confirm.
- **In-dialog receipt:** after the fanout the dialog keeps the per-zone receipts with their settle-once ids and the mixed-field notice, plus "Do the skipped zones" and "Close".

## Progression and unlocks

- **New player:** single-zone fields.
- **Mid game:** multi-zone fields and the fanout plan.
- **Later:** the mixed-field detail view and the settlement evidence card.

## Failure and recovery

- "Zone D has a different crop; it was not harvested." -> harvest it separately or replant it.
- "This zone was already settled today." -> show the existing receipt.
- "The plan missed a zone." -> file a finding and work the zone manually.
- "Per-zone crop state is unavailable." -> show unavailable, never "fallow".

## Workers and automation

A crew works zone by zone, and the crew card lists the zone assignments. Automation may run the fanout, but the plan is shown before commit and the settlement receipts are per zone, so a double count would be visible.

## Accessibility and comfort

- Zone states use an icon and a word, not color alone.
- The plan is a table with skip reasons in plain language and a summary line.
- Receipt amounts carry units and tabular figures.
- Reduced motion: no field-wide sweep; zones update individually.
- "Fanout" is explained as "do the same job in every zone" on first use.
- At 360 px the zone plan table becomes one stacked card per zone with no horizontal overflow; the plant and harvest buttons are 44 px targets.
- Axe is clean with the fanout dialog open, and each zone row's accessible name includes the zone name, the crop and the action or skip reason.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can hold zones with different crops.
- **Likely misconception:** "Harvest all harvests everything in the field." The correction is the plan: it lists the skips, and the notice repeats them.
- **First success:** planting every empty zone in one confirmation.
- **Teaching order:** zone list, fanout plan, mixed-field notice, receipt.
- **Safe practice:** a practice field; the plan preview is not a commitment.

## Usability risks

- **A zone is skipped silently** - prevention: the mixed-field notice and the plan; recovery: act on the skipped zone from the notice.
- **Settlement double-counts** - prevention: a settled badge and an idempotent receipt; recovery: show the existing receipt.
- **Trust risk: the total harvest count disagrees with the zone receipts** - prevention: totals are derived from receipts; recovery: the evidence card.
- **A different-crop zone is mistaken for ready** - prevention: the crop chip appears in the plan; recovery: filter by ready state.
- **The total harvest count includes a zone that was skipped** - prevention: the total is the sum of receipts and the skip list sits beside it; recovery: the evidence card reconciles both.
- **A settlement id reads as a raw engine id** - prevention: it appears as "settled once, receipt #... on day 88"; recovery: the id opens the existing receipt.

## Emotional experience and pacing

- **Before:** pride in a varied field.
- **During:** reviewing the plan and understanding the skips.
- **After:** satisfaction from the receipts; mild annoyance at a skip, but with a clear next step.
- **Peak and ending:** the full-field plan executing once is the peak; the ending is a settled field with no double counts. Remove the fear of missing a zone.

## Juice and feedback moments

- **Plan fans out** (level 1): zone rows tick in order; reduced motion: instant; sound: none.
- **Mixed notice** (level 2): skipped zones get an amber chip with a reason; reduced motion: static; sound: one gentle note.
- **Settlement receipt** (level 2): each zone's receipt stamps and the total adds up; reduced motion: static; sound: a paper stamp, opt-in.
- **All zones settled** (level 3): a full-field seal; reduced motion: static; sound: a warm chime.

## Open questions

- Should a mixed field be one action or require per-zone choices?
- How prominent should skip reasons be before they become noise?
- Is a settlement id useful to students, or only to support?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The fanout plan lists every zone with an action or a skip reason before commit.
- [ ] Each planted zone advances exactly once per tick; none double-steps.
- [ ] Each zone settles at most once, and a repeat shows the existing receipt.
- [ ] A skipped zone is visible in the notice and the journal.
- [ ] Zone crop state is shown per zone, not only as a field total.
- [ ] Unavailable zone state is labelled, never shown as fallow.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] The seed is chosen from a picker with crop, stock and units, and the plan filter shows counts for acted and skipped zones.
- [ ] The plan's deal (zones, seed units, crew cost, skip reasons) is visible before Confirm, and the fanout ends in per-zone receipts.
- [ ] No zone id, settlement id or tool name appears as a bare label on the field card; ids live in the receipt's detail line.
- [ ] At 360 px the plan has no horizontal overflow, the action buttons are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: harvesting a mixed field settles each ready zone once and a repeat shows the existing receipt.

## Core dependencies (out of scope)

- The zonal crop lifecycle, fanout planning and settlement are engine-owned.
- Zone geometry and per-zone completion are engine-owned.
- Zones and variable-rate application are not available under Standard, and the UI says so.
