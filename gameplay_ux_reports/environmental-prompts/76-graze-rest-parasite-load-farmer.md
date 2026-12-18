# Graze-rest parasite load - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported as a rotation readout, not as a load decision. The rotation board shows rest progress `Rest 8/14 d`, a parasite band and `days to clean` (`src/_astro/src/components/game/animals-desk.tsx:2444-2456`), and herd sale blocks with a countdown exist (`src/_astro/src/game/herd-plan.ts:752-804`; `animals-desk.tsx:3107-3113`). But the numeric parasite load and its floor are dropped from the projection (`src/_elysia/app/src/sessions/observation.ts:1824-1830`), there is no sparkline, no load-shaded map, no honest "no priced effect yet" line, no drench dialog with efficacy/cost/withdrawal/first-sale date and no strategy recap (`src/_astro/src/game/season-recap.ts:40-41,965`). The player can see that a paddock is resting, not what the load is or what the drench will cost.

## What the prompt asks for

- A paddock card with numeric parasite load, days grazed, days rested and a visible floor line, with a 30-day trend.
- Load rising while the herd grazes and decaying toward a floor while rested, both visible.
- An honest statement of the load's health effect, including `no priced effect yet` when that is the truth.
- A rotation map shaded by load with a word legend, the planned move and rest days per paddock.
- A drench dialog with product, efficacy %, cost, withdrawal days and the first sale date it clears.
- A sale blocked inside withdrawal with the days remaining and the product named.
- A worm event card that states the load's effect or plainly says the load is tracked without a priced effect.
- A season recap comparing heavy grazing with rest plus drench.
- Every move, rest and drench ending on a receipt with settled load, cost and withdrawal end day, with `Do another` keeping the herd or paddock selected.
- Pickers for herd, paddock and product with readable labels, a bounded rest-day stepper (1–60) defaulted to the days to the floor, and a missing fecal test distinct from a tested zero.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paddock load, graze days, rest days, floor | partial | no | partial | Rest progress and parasite band with `days to clean` (`animals-desk.tsx:2444-2456`); `parasiteLoad` is sent by the server (`observation.ts:1824-1830`) but the UI ignores it |
| Load sparkline / trend | no | no | no | No sparkline component reads load; the board draws a rest `Progress` bar only (`animals-desk.tsx:2444-2448`) |
| Rotation map shaded by load | no | no | no | Board is a list sorted by rest days (`animals-desk.tsx:2358,2422-2492`), with id-based tiles (`2428,2441`) and no legend |
| Accumulation + decay to a visible floor | no | no | no | `parasiteLoadFloor`/`basis` are dropped by the projection (`observation.ts:1826-1830`); no trend surface exists |
| Health effect stated honestly | no | no | no | A residual note exists (`animals-desk.tsx:2472-2477`); the defined `no priced effect` copy (`src/_astro/src/game/language.ts:843-844`) has no consumer |
| Drench dialog: efficacy, cost, withdrawal, first sale | no | partial | no | `herd-work-drench` is generic (`action-catalog.ts:1067-1074`); fields are product/session only; no first-sale date |
| Sale blocked inside withdrawal + countdown | partial | n/a | partial | `saleBlock` (`herd-plan.ts:752-780,786-804`) and banner (`animals-desk.tsx:3107-3113`, `1998-2002`); withdrawal ticks (`observation.ts:3366`) |
| Worm event card | no | no | no | Copy defined at `language.ts:843`, never rendered |
| Recap heavy-graze vs rest+drench | no | no | no | No parasite section (`season-recap.ts:965`) and no counterfactual (`40-41`) |
| Receipts with `Do another` | no | no | no | Generic receipt stage (`src/_astro/src/game/wizard.ts:4,27`) has no `Do another` label |
| Herd/paddock/product pickers | partial | no | no | Paddock prefill by id (`animals-desk.tsx:2295-2303`), ids in monospace (`2428,2441`); herd choices exist (`entity-choices.ts:33`) |
| Disabled drench + visible reason | partial | no | no | Generic disabled buttons with a `title` reason (`animals-desk.tsx:2322-2327`), not withdrawal/cash-specific |
| Missing fecal test distinct from zero | no | no | no | No fecal display; only a diagnostic enum (`action-fields.ts:203`) and glossary hints (`glossary.ts:1014`) |
| Health board drench history / withdrawal | partial | no | partial | `TreatmentClockList` (`animals-desk.tsx:963-975`), drench resistance note (`158-161`), treatment ticks (`observation.ts:2640-2653`) |
| Empty state | partial | n/a | n/a | `No paddocks yet` (`animals-desk.tsx:2371-2372`), not the prompt's teaching copy |

## Gaps

- **The numeric load and floor are dropped.** `observation.ts:1826-1830` copies `parasiteLoad`, `parasiteBand` and `daysToClean` but not `parasiteLoadFloor` or `basis`, which the engine publishes; the client `RotationBoard` (`animals-desk.tsx:2349`) has no load or floor reader.
- **No trend or map.** The board (`animals-desk.tsx:2358,2422-2492`) sorts by rest days and shows id-based tiles; it cannot show a sparkline, a load-shaded map or a word legend.
- **No honest health-effect line.** The engine's consequence notice carries only a small mortality share and no priced health effect; the UI never says `no priced effect yet`, and the copy at `language.ts:843-844` is unused.
- **No drench decision surface.** `herd-work-drench` (`action-catalog.ts:1067-1074`) has no efficacy, cost, withdrawal or first-sale preview, and no receipt with `Do another`.
- **Withdrawal is generic.** `saleBlock` (`herd-plan.ts:752-780`) is shared herd sale gating, not a drench-specific countdown linked to the product and its receipt.
- **Fecal testing is invisible.** No test result or last-test day is projected (`observation.ts:1793-1839`), so `not tested` cannot be distinguished from a tested zero.
- **No recap.** The animals recap has only head/product units (`season-recap.ts:965`) and the no-counterfactual rule (`40-41`).
- **Ids reach the player.** Paddock ids are printed (`animals-desk.tsx:2428,2441`) and used as prefills (`2295-2303`).

## Proposed UX

- **Paddock card** on the Animals desk: load as a number with a band word and a 30-day sparkline, days grazed and days rested as two separately iconed counters, and a floor line drawn and labelled (`floor 0.01 — more rest will not lower it`). The card states the current health effect honestly, including `no priced effect yet` where that is the truth.
- **Rotation map** beside it: paddock tiles shaded by load with a legend in words (`high / resting / at floor`), the planned move and the rest days each paddock has had; no id-based tiles.
- **Drench dialog** in the shared `step | preview | receipt` shell (`action-dialog.tsx:115,474-506`): herd and product pickers with efficacy and withdrawal on each option, cash before → after, efficacy %, cost, withdrawal days and the first sale date it clears. A herd already inside withdrawal or a product the farm cannot afford stays listed, disabled, with `9 days of withdrawal remain` or `costs $180, cash is $90` on its face (`action-dialog.tsx:846` is the existing gate pattern).
- **Worm event card** on the card or in the inbox: names the paddock, the load, the days grazed and the herd effect, or plainly says the load is tracked without a priced effect yet — never a horror-shock warning for a number.
- **Health board**: fecal egg count with `not tested` distinct from a tested 0 and the last test day, drench history and a withdrawal countdown in words.
- **Receipt** after a move, rest or drench: settled load, cost posted (or `no cash moved`), withdrawal end day and the herd/paddock state after, with `Do another` keeping the same selection.
- **Season recap** comparing heavy grazing with rest plus drench from published settled values only; otherwise `Not published` (`season-recap.ts:40-41`).
- **Per-mode:** Guided Farm gets the card, map, drench dialog and receipts; Manual keeps the generic forms with the same bounds and a read-only load readout; the AI cockpit lists load, rest days, treatments and calls accepted/rejected with reason, with no animation on a register entry.

## Data and server needs

- Publish `parasiteLoadFloor` and the load basis in the paddock view (`observation.ts:1826-1830`); the client currently reads only band and days-to-clean (`animals-desk.tsx:2444-2456`).
- Publish days grazed and a bounded load history (30 daily points) so the sparkline and the accumulation/decay story can be drawn; publish a map-shading band with a word legend.
- Publish the health consequence explicitly, including a `pricedEffect: false` flag, so the UI can say `no priced effect yet` rather than implying harm.
- Publish drench efficacy %, cost, withdrawal days and the first sale date it clears, plus fecal test state (`not tested` vs `0`) and last-test day (`observation.ts:1793-1839`).
- Add a `Do another` receipt stage to the move/rest/drench flows and keep the generic sale-block reasons in the journal (`observation.ts:5240-5264`).
- Add a parasite strategy row to the recap (`season-recap.ts:965`) with the no-counterfactual rule intact (`40-41`).
- Replace printed paddock ids with readable entity labels (`entity-choices.ts:33`).
- Privacy: herd health and treatment data are farm records; no operator keys or model prompts on the board.

## Accessibility

- Keyboard path: paddock card → rotation map → Move or Drench → Review → Confirm, with focus returning to the card; product rows and herd markers are 44 px touch targets.
- Load bands use words and icons (`high / resting / at floor`), not colour only; withdrawal is a live status in words, not a colour countdown.
- Load units, days and withdrawal days use tabular figures; estimates are marked and fecal `not tested` is written, not blank.
- Reduced motion: the load sparkline snaps to its latest point and decorative pasture sway can be off; existing rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for parasite load, rest days, drench and withdrawal via the glossary (`src/_astro/src/game/glossary.ts:265,1004-1024`).
- At 360 px the paddock card, rotation map and drench dialog reflow to one column with no horizontal scroll; axe serious/critical clean on the Animals desk with the drench dialog open, and the visible button text is the accessible name.

## Player mental model and learnability

- **Prerequisites:** animals pick up worms grazing, resting pasture helps, and treated animals cannot be sold for a while.
- **Likely misconception:** a high load is always immediately harmful, or resting forever keeps helping. The floor line and the honest health note correct both.
- **First success:** resting a paddock and watching its load fall to the floor, then moving the herd onto it.
- **Teaching order:** load → graze days → rest days → floor → drench → withdrawal, by doing through one rotation.
- **Safe practice:** practice mode with two paddocks; moves are reversible and a drench is previewed with its withdrawal before it is applied.

## Usability risks

- **A sale is attempted inside withdrawal** — prevention: block it with the days remaining and the product named; recovery: the countdown links to the health board.
- **The load is assumed to hurt the herd when it does not** — prevention: state the current health effect honestly, including `no priced effect yet`; recovery: the detail explains what consumes the load.
- **Days grazed and days rested are confused** — prevention: two separate counters with different icons; recovery: the sparkline shows the load direction.
- **The floor is assumed to be zero** — prevention: draw and label the floor line; recovery: the recap shows rest days against load.
- **A drench option is disabled with no visible reason** — prevention: keep it listed with `9 days of withdrawal remain` or `costs $180, cash is $90`, and default to an affordable option; recovery: the health board shows the countdown and cash beside it.
- **A missing fecal egg count reads as zero** — prevention: `not tested` with the last test day; recovery: the drench decision can still be made from observed condition.

## Emotional experience and pacing

- **Before:** stewardship — a herd to keep healthy and pasture to manage.
- **During:** a planning rhythm of moves and rests, punctuated by a drench decision at level 1.
- **After:** satisfaction when a rested paddock is clean, and sober respect for withdrawal before a sale.
- **Peak and ending:** the peak is a rotation completed with the herd healthy; the ending is the recap. Remove false alarm — no horror-shock when the load is only a number.

## Juice and feedback moments

- **Load climbs** (level 1): the sparkline extends and the band word updates; reduced motion: value changes in place; sound: none.
- **Paddock reaches the floor** (level 2): the load line settles on the floor marker and the badge reads `rested`; reduced motion: final value; sound: none.
- **Herd moves to a rested paddock** (level 2): the map tile swaps its herd marker and the readout resets to graze mode; reduced motion: static tile; sound: soft hooves, opt-in.
- **Drench clears** (level 3): the withdrawal countdown finishes and the sale unblocks, once; reduced motion: static countdown; sound: a single quiet chime, opt-in.

## Open questions

- How many paddocks before the rotation map becomes unreadable at 360 px?
- Should the load floor be a hard constant or vary with weather and season, and how is that stated in words?
- Is the drench decision better taught through a health scare or through the economics of withdrawal?
- If the engine prices no health effect today, should the worm card still be called an event or a note?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The paddock card shows load, days grazed and days rested before allocation.
- [ ] Grazing raises the load and rest lowers it toward a visible floor, where those values are published.
- [ ] The card states honestly whether the load currently affects herd health.
- [ ] A drench shows efficacy, cost and withdrawal, and a sale inside withdrawal is blocked with the countdown.
- [ ] Every move, rest and drench ends in a receipt with settled load, any cost posted and withdrawal end day; `Do another` keeps the selection.
- [ ] The drench dialog shows cash before/after, efficacy and first sale date, with the deal readable before Confirm.
- [ ] Herd, paddock and product are readable pickers, no raw id is typed, and rest days are a bounded unit-labelled stepper defaulted to the days to the floor.
- [ ] A herd under withdrawal is a disabled option with its days remaining written out.
- [ ] The Animals desk at 360 px has no overflow, the drench dialog is axe serious/critical clean, and Escape returns focus to the paddock card.
- [ ] A test names the behaviour: rest lowers the load toward the published floor, a drench posts its withdrawal, and a sale inside withdrawal is blocked.

## Core dependencies (out of scope)

- Per-graze-day gain, per-rest-day decay, the floor, drench efficacy and withdrawal are engine calibration; the UI displays them and never recomputes them.
- The nightly herd pass owns condition and health outcomes; the UI reports them and never invents a health effect for the load.
- Sale gating during withdrawal is engine authority; the UI shows the block and the countdown.
- Publishing the numeric load, its floor, a trend and a fecal result are engine/server needs; until then the card keeps honest unavailable states rather than guessing.
