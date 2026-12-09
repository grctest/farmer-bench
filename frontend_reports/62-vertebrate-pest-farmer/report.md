# The vertebrate-pest farmer

## Verdict
Playable with manual fallback: the wildlife tools are listed in More Tools and are fully usable from Manual (field picker plus `control_id` text input), but the generic Guided dialogs for scouting and installation open with no inputs, there is no wildlife board, and core M-62-1 still hides pressure while scouting activates damage. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
1. Scout a field for deer, geese, crows, voles and rabbits and read the noisy pressure estimate.
2. Compare exclusion, netting, repellent and rodent controls for species targets, crop coverage, cost and efficacy.
3. Install the matched control before stage-weighted damage compounds.
4. Watch efficacy decay and expiry, re-scout and re-install; respond to crop-damage complaints and keep neighbour standing.
5. Harvest protected fields, compare against unprotected ones, and repeat across the season.

## Required actions
- Orientation: `get_wildlife_status`, `get_field_status`, `get_observation`.
- Scouting: `scout_wildlife` (pays the standard scouting fee and activates the wildlife seam).
- Controls: `install_wildlife_control` (`fieldId`, `controlId`, optional `advisoryOnly`).
- Standing and recovery: `respond_to_complaint`, `get_community`, `get_reputation`.
- Settlement: `harvest_field`, `sell_product`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Scout wildlife | Listed in More tools; dialog has no inputs | Yes, field picker | Job only | No Guided field selector; result is raw Inbox text |
| Install control | Listed in More tools; dialog has no inputs | Yes: field picker plus `control_id` free text | Job only | No control catalog picker, species targets, cost or efficacy preview |
| Wildlife status | Listed in More tools (read) | Yes (read-only) | Job only | No status card; pressure, controls and expiry are Inbox text |
| Field status | Yes (`Check a field`) | Yes | Job only | No wildlife damage factor shown |
| Complaints / standing | Missing | Partial: `respond_to_complaint` requires a neighbour id, which now renders free text or a picker | Job only | No complaint workflow in Guided |
| Harvest / sell | Yes | Yes | Job only | No protected-vs-unprotected comparison |
| Records / ids | Records dialog lists published ids | Records dialog | n/a | Control catalog ids are not farm records |
| Time advance | Yes | Yes | n/a | No phase prompt tied to control expiry |

## Critical gaps
1. **No wildlife board.** Per-species pressure, installed controls, efficacy decay, expiry dates and the damage factor have no dedicated surface; only `get_field_status` or Inbox text is available.
2. **Guided wildlife dialogs have no controls.** `scout_wildlife` and `install_wildlife_control` have no `REQUIRED_TOOL_ARGS` groups (`src/farmbench/tools/registry.ts:446-560`), so `deriveInputs` returns nothing (`src/_astro/src/game/action-catalog.ts:544-561`); More Tools is only an index (`tool-index-dialog.tsx:26-40`).
3. **`control_id` has no catalog picker.** Entity options come from turn-context entities and farm records (`src/_astro/src/game/entity-options.ts:41-99`), not `WILDLIFE_CONTROLS`; Manual falls back to a text input (`schema-form.tsx:732-754`).
4. **No scouting-fee or damage warning.** The tool description says scouting activates the wildlife damage model for the field (`src/farmbench/tools/registry/wildlife.ts:31-36`), but the dialog does not surface the fee or that consequence before confirming.
5. **AI remains a generic job launcher.** The cockpit can run a model over all tools but cannot be pointed at this persona or steered mid-run (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Wildlife** card: per-species observed pressure, controls with efficacy/expiry, damage factor, and last-scout freshness.
2. Add Guided chores **Scout wildlife** and **Install wildlife control** with field target, control picker, species-target preview and cost/payback indication.
3. Feed the control picker from `WILDLIFE_CONTROLS` published by `get_wildlife_status`, or at minimum keep the hinted free-text id input.
4. Surface the scouting fee and the "scouting activates damage" warning before confirming.
5. Link high-pressure alerts and neighbour complaints to the relevant action with prefilled field/neighbour.
6. Let specialist dialogs expand optional fields so More Tools can drive filter-style reads.

## Priority
P1: control selector plus Guided actions (blocks the persona). P2: wildlife status card and scouting warning. P2: complaint/standing link. P3: AI persona brief.

## Acceptance script
1. Start a farm from the Guided or Manual form with a fixed seed (seed and horizon inputs now exist).
2. Open More tools and search `scout_wildlife`; confirm the dialog has no field control (current) or the new field selector after the fix.
3. In Manual, select `scout_wildlife`; confirm the field picker renders.
4. Open More tools and search `install_wildlife_control`; confirm the control id cannot be entered in Guided (current).
5. In Manual, select `install_wildlife_control`; confirm `control_id` renders as a text input and the field picker is present.
6. Open Records and confirm which wildlife/control ids the farm publishes.
7. Confirm no Wildlife card or scouting-fee warning exists anywhere in the UI (current).

## Core dependencies (out of scope)
- M-62-1 (Medium): a paid scouting observation activates seeded wildlife damage with no control installed, and the hidden pressure driving the loss is still not exposed.
- `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` exist in core; no new core tool is needed.

## Post-pass update
- **What changed since the first pass:** Shop, Records and the More Tools index are now reachable from the Guided header (`GameScreen.tsx:606-629`, `:810-835`), and More Tools lists every available tool via the specialist fallback (`action-catalog.ts:624-640`). Manual no longer hides entity fields: `schema-form.tsx:676-730` renders a picker when records exist and `:732-754` renders a hinted text input otherwise. Seed/blind-seed/horizon inputs were added to both session forms (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: Guided wildlife dialogs collect no arguments; no `WILDLIFE_CONTROLS` picker; no wildlife board; no scouting-fee/damage warning.
  - Core dependencies: M-62-1 hidden pressure and scouting-activated damage.
