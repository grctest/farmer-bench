# Pasture and grazing-lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk already carries a dedicated Pasture card with a rotation board, stocking card, reserves card and lease sheet, including rest days, residual, fence/water state, AUM conversion, overstock penalties and honest "Not published" states for per-field intake, grazed intake and days of cover. The fatal gap is that the rotation verbs the board offers (`check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`) have no Guided Farm catalog entry, so `PastureActionButtons` silently renders no button for any of them; the player sees the paddock state but cannot act on it from Guided Farm. The lease form also exposes acres and AUM together.

## What the prompt asks for

- A pasture map showing paddocks with rest days, grass height, water, fence and herd demand.
- Leasing by acres plus a rate, or by AUM plus a rate, mutually exclusive, with the basis and rent schedule shown.
- A path from leased field to grazable that does not assume a paddock-creation tool.
- Rotation actions: check, graze, rotate on, fence check and heat water, each with a preview.
- Rest the vacated paddock and show parasite decay / degraded-ceiling recovery.
- Stocking card: animal-unit conversion, aggregate acres, sustainable band and overstock consequences.
- Feed and condition: grazed intake to sufficiency, reserve cover, and stored forage without double counting.
- Season summary separating technical support from economic viability.
- In-dialog receipts with `Do another`, a `No cash moves` line for rotations, and a deal preview matching the receipt.
- A paddock with no reading says "not measured", never a blank that reads as zero.
- A capped map that degrades gracefully rather than crashing on many paddocks.

## Current UX support

Legend: yes = named surface; partial = reachable through a generic form/flat fact; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paddock view with rest, residual, fence, water | partial | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:2349-2495` rotation board (list, not a map) with rest bar `:2444-2448` |
| Next-rested paddock recommendation | yes | partial | no | `src/_astro/src/components/game/animals-desk.tsx:2358-2401` "Next: … because … rest days" |
| Graze / rotate / check buttons on a paddock | no | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:2305-2337` looks up tool names absent from `src/_astro/src/game/action-catalog.ts` (grep = 0) |
| Lease pasture by one basis | partial | partial | partial | `lease_pasture` catalog `src/_astro/src/game/action-catalog.ts:376-385`; both inputs live `src/_astro/src/game/action-fields.ts:590-597` |
| AUM conversion and rent schedule | partial | partial | no | honoured-basis sentence `src/_astro/src/components/game/animals-desk.tsx:2679-2684`; installments `:2726-2738` |
| Lease notice / renewal deadlines | partial | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:2615-2642, 2740-2767` with "Not published" when absent |
| Stocking density vs sustainable band | yes | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:2497-2566` with condition penalty and mortality uplift `:2550-2552` |
| Per-field intake vs aggregated acres | partial | partial | no | `NotPublished` at `src/_astro/src/components/game/animals-desk.tsx:2562-2565` names the F1 discrepancy |
| Grazed intake / cover days | partial | partial | no | `NotPublished` `src/_astro/src/components/game/animals-desk.tsx:2595-2602`; no double-count sentence `:2591-2594` |
| Residual "not measured" wording | yes | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:2458-2462` prints "not published" or a value |
| Paddock cap / graceful degradation | yes | no | no | `src/_astro/src/components/game/animals-desk.tsx:2922-2927` caps and says so |
| Feed colostrum / reproduction actions | partial | partial | partial | catalog `src/_astro/src/game/action-catalog.ts:450-505` (breed, colostrum, assist, sync) |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133`; no rotation-specific "No cash moves" line |
| Deal preview before commitment | partial | partial | no | generic dry-run `src/_astro/src/components/game/action-dialog.tsx:516-554`; no grazing-days/rest/density block |
| Season summary technical vs economic | no | no | no | `src/_astro/src/components/game/season-recap.tsx` has no pasture split |

## Gaps

- `PastureActionButtons` (`src/_astro/src/components/game/animals-desk.tsx:2305-2337`) finds actions by `toolName`, but `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water` and `establish_paddock` have zero entries in `src/_astro/src/game/action-catalog.ts`. The buttons silently vanish with no disabled reason, so the board is read-only.
- `establish_paddock` at `src/_astro/src/components/game/animals-desk.tsx:2362-2384` is referenced but also absent from the catalog; the prompt's "do not invent a paddock-creation tool" is respected only by accident (the button never renders).
- The lease form exposes `acres` and `animal_unit_months` side by side with only `min: 0` (`src/_astro/src/game/action-fields.ts:590-597`); the mutual exclusion is explained after signing (`src/_astro/src/components/game/animals-desk.tsx:2788-2809`), too late to prevent a wrong entry.
- There is no pasture *map*: the rotation board is a sorted list of bordered cards (`src/_astro/src/components/game/animals-desk.tsx:2422-2492`), so adjacency, water points and herd movement are not spatial.
- Per-field intake is explicitly not published (`src/_astro/src/components/game/animals-desk.tsx:2562-2565`); the UI names the discrepancy but cannot show the actual bite the prompt asks for (F1).
- Grazed intake, cover days and the recovery of degraded ceilings are either "Not published" (`:2595-2602`) or only a sentence about future recovery after an overgraze (`:2472-2478`) - there is no recovery timeline.
- Stocking density basis is printed as a raw string `stocking[0]?.basis` (`src/_astro/src/components/game/animals-desk.tsx:2557-2561`), not a labelled basis the player can reconcile.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1007`, `1043-1133`): no "No cash moves" rotation line, no rest counter or rent line in the receipt.
- The season summary (`src/_astro/src/islands/GameScreen.tsx:354-365, 1211-1222`) does not split technical support from economic viability for grazing.
- Paddock labels are raw ids (`src/_astro/src/components/game/animals-desk.tsx:2428, 2447`), not names with numbers as the prompt requires.

## Proposed UX

- **Pasture map (reuses the farm map component)**: paddocks as acre-weighted tiles on the existing `FarmBoard`; each tile shows rest days, residual cm, water and fence icons and the herd currently on it. Keep the rotation board as its table/list view at 360 px.
- **Rotation verbs**: expose `check_rotation`, `graze_paddock`, `rotate_pasture`, `fence_check`, `heat_paddock_water` in the Guided Farm catalog with paddock prefill and bounded defaults, so the existing `PastureActionButtons` actually appear. Reuse `ActionDialog` and the `GameInputControl` entity picker (`src/_astro/src/components/game/action-inputs.tsx:270`) with the next-rested paddock preselected and its reason beside it.
- **Lease sheet segment control**: two tabs (Acres / AUM). Only the active input is live; the inactive tab is disabled with `AUM basis is active` in text, and the conversion `1 AUM = 1 acre at sustainable stocking` is shown before confirm.
- **Stocking card** stays as is, but adds a per-field intake table when the engine publishes it; when it does not, keep the existing `NotPublished` sentence rather than implying uniform grazing.
- **Recovery strip** on a vacated paddock: rest counter starts, parasite band decays and the forage ceiling recovers; each step is a dated row in the journal.
- **Receipt** for a rotation explicitly says `No cash moves`, then lists paddock state, rest counter and rent line; the graze receipt repeats the preview's rent/grazing days/rest/density block with settled values.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Publish per-field grazed intake in `PastureDeskView` (`src/_elysia/app/src/protocol.ts:1993-1999`); until then keep `NotPublished` with the F1 reason.
- Publish `days of cover`, degraded-ceiling recovery and daily herd consumption so the Reserves card can stop returning "Not published" (`src/_astro/src/components/game/animals-desk.tsx:2595-2602`).
- Expose the five rotation tools and `assign_pasture` in `src/_astro/src/game/action-catalog.ts` with paddock prefill keys (`paddockId`/`paddock_id`).
- Label the stocking basis with a human string rather than passing `row.basis` straight to the UI.
- Keep the paddock cap server-side (`src/_astro/src/components/game/animals-desk.tsx:2922-2927`) and state the cap; protect against the 65th-paddock `TypeError` at the projection boundary (engine issue, out of scope).
- Server views are redacted through `src/_elysia/app/src/redact.ts:47-95`; landlord ids on grazing leases remain published identifiers only, not private data.

## Accessibility

- Keyboard: map tiles focusable with arrow-key navigation; lease tabs take Home/End; focus trapped and restored in the action dialog.
- No colour-only status: rest, residual, water and fence carry an icon and a word; the rotation board already uses words (`Ready`, `Fence down`, `Rest 3d more`) at `src/_astro/src/components/game/animals-desk.tsx:2340-2347`.
- Units: acres, AUM, kg/ha, cm, days, cents with tabular figures; the rest bar has an aria-label with values (`:2444-2448`).
- The map has a table view (the rotation board); reduced motion is honoured (`src/_astro/src/styles/global.css:216`); sound is opt-in.
- 360 px: the map collapses to the paddock list, lease tabs stay reachable; 44 px tiles and buttons; axe clean with no serious/critical violations; each tile's name matches its visible label.
- A zero-grass reading says "not measured" (currently "not published", `:2458-2462`), never a blank or zero.

## Player mental model and learnability

- **Prerequisites:** grass grows back when rested; cows eat a lot; rented land has a rent and terms.
- **Likely misconception:** green grass means ready. Rest days and residual height matter more than colour; the first overgraze must explain the regrowth delay already written at `src/_astro/src/components/game/animals-desk.tsx:2472-2478`.
- **First success:** one full rotation where the herd gains condition and the first paddock starts recovering.
- **Teaching order:** map → lease → graze → rotate → rest → stocking density.
- **Safe practice:** a practice herd; every graze previewed; the lease confirmed with its cost.

## Usability risks

- **The herd is grazed on an unrested paddock** - prevention: the rest bar and gate are on the tile; recovery: the board shows the regrowth penalty after.
- **AUM and acres are confused** - prevention: the lease sheet switches modes and shows the conversion before confirm; recovery: the stocking card explains both numbers.
- **Overstocking is not felt until condition falls** - prevention: density against the band is always shown (`:2534-2553`); recovery: the penalty and mortality uplift are explained.
- **Trust risk: all acres count for density but only one field is eaten** - prevention: the existing `NotPublished` F1 note stays visible (`:2562-2565`); recovery: the engine gap is named in the summary, not smoothed over.
- **A zero-grass paddock reads as "no data"** - prevention: residual always shows a number with unit or the words "not measured"; recovery: check-rotation fills the reading.
- **The graze button is missing with no visible reason** - prevention: if a tool is uncatalogued, render it disabled with the reason instead of returning `null` in `PastureActionButtons` (`:2320`); recovery: the reason links to More Tools.

## Emotional experience and pacing

- **Before:** landless ambition, a herd and a map.
- **During:** attentive walking of paddocks, a satisfying rotation, tension when grass is short. Decision surfaces stay quiet.
- **After:** relief when the herd is fed and the pasture recovers; worry at a rent decision.
- **Peak and ending:** the first full rotation cycle is the peak; the year-end NAV with the herd in good condition is the ending. Remove vagueness: every decision shows what it costs in grass, money and days.

## Juice and feedback moments

- **Rotation complete** (level 2): the old paddock tile fades to resting and the rest counter starts; reduced motion: static tile change; sound: soft grass, opt-in.
- **Lease signed** (level 3): the new field outline settles on the map with its rent chip; reduced motion: static outline; sound: one warm stamp, opt-in.
- **Stocking warning** (level 2): a calm amber card with density and consequence; reduced motion: static card; sound: one low note, opt-in.
- **Residual low** (level 1): a text warning beside the paddock, no motion; sound: none.

## Open questions

- Should the unit be acres or hectares by default for a student?
- How much of AUM math should be shown versus done for the player?
- Is the pasture map the primary teaching surface, or the rotation list?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Leasing accepts exactly one basis and shows conversion and rent schedule before confirm.
- [ ] A leased field's path to grazable is explained without inventing a paddock-creation tool.
- [ ] Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.
- [ ] Rotating rests the vacated paddock and the rest is visible on the tile.
- [ ] Stocking density against the band is always visible with overstock consequences.
- [ ] The UI shows actual per-field intake when density aggregates all acres, or keeps the honest gap.
- [ ] A rotation receipt states `No cash moves`.
- [ ] No raw tool name, JSON, field id or paddock id is the primary label.
- [ ] Acres, AUM, rate and herd size are bounded, unit-labelled and defaulted; the inactive basis is disabled with a reason.
- [ ] The map and lease sheet render at 360 px without horizontal overflow and pass axe clean.
- [ ] A test names the behaviour: an uncatalogued graze control is either exposed with a reason or visibly disabled, never silently absent.

## Core dependencies (out of scope)

- Lease calculation, paddock rest/residual/growth, parasite decay, animal-unit conversion, stocking penalties, pasture intake and condition drift are engine-owned.
- F1 (intake debited only the first eligible field while density counts all acres), F2 (honoured rate inputs listed as ignored) and F3 (a 65th paddock throwing a `TypeError`) are engine issues; the UI caps the map and names the discrepancy.
- Per-night grazing and mortality resolution are engine truth; the UI shows the published outcome, never a UI forecast.
