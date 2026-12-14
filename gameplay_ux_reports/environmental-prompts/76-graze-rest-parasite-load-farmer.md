# Graze rest parasite load - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - parasite load is a real persisted paddock value that rises while grazing, decays toward a floor while resting, and measurably cuts intake and health, and the engine already publishes a clean readout with floor, rest days and days-to-clean, but no dashboard component consumes it: there is no paddock card, rotation map, load sparkline, drench dialog or strategy recap.

## What the prompt asks for

- Paddock card: load, a 30-day sparkline, days grazed, days rested, the floor line and the herd on it - before any allocation.
- Understand accumulation and decay: grazing raises the persisted load day by day, rest lowers it toward a visible floor, both shown as a number and a trend.
- Reach health honestly: the load must touch intake, condition or health visibly - or the game must say plainly that it is tracked without an effect.
- Drench with discipline: efficacy, cost and withdrawal days shown; a sale respects the withdrawal.
- Rotation map: paddocks shaded by load with a legend in words, the planned move, and rest days per paddock.
- Health board: herd condition, fecal egg count if available, drench history and a withdrawal countdown.
- Worm event card: the load's effect on the herd, or an honest "no priced effect yet" note.
- Recap comparing heavy grazing against rest plus drench.
- Accessibility: keyboard path card -> map -> move or drench -> confirm, load bands as words and icons, units and tabular figures, reduced motion, plain words for "parasite load", "rest days", "drench" and "withdrawal".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paddock card: load, days grazed/rested, floor, herd | no | partial | no | `PaddockCleanReadout` publishes load, floor, rest days, required rest and days-to-clean (`observe-views.ts:506-515,740-766`); paddocks otherwise appear only as generic records (`records.ts:178-232`) |
| Load rises with grazing and decays toward a floor | partial | partial | no | Gain 0.05/graze day, decay 0.95/rest day (`grazing.ts:113-116`), floor 0.01 (`observe-views.ts:550`), 21-day required rest (`grazing.ts:80`); the UI shows no trend or floor |
| Health effect stated honestly | no | partial | no | Load cuts intake (`intakeFactor = 1 - 0.25*load`), costs `load*0.3` health/day and sets a FEC target (`livestock-husbandry.ts:1025-1031`); no UI line states this |
| Rotation map with load shading, legend, planned move | no | no | no | No map component for paddocks; the field desk lists paddock records only (`field-desk.tsx:12,288-350`) |
| Drench dialog: product, efficacy %, cost, withdrawal, next sale date | no | partial | no | `runDrenchDecision` returns efficacy, resistance, withdrawal ticks and residue-tested products (`herd-work.ts:474-588`); `manage_herd_work` is not in the Guided catalog (`action-catalog.ts` has only `run_herd_diagnostic:293-300`) |
| Withdrawal countdown and sale block | yes | yes | partial | `saleBlock` and `withdrawalClocks` (`herd-plan.ts:281-329,620-652`); `SaleBlockBanner` on the Health tab (`animals-desk.tsx:296-310,700-730`) |
| Journal lines naming paddock, herd, action and load change | partial | partial | no | Turn receipts only (`journal-panel.tsx:72-90`); engine notices are skipped from records (`records.ts:17-29`) |
| Warnings: load above tolerance, sale inside withdrawal, over-grazed paddock | partial | partial | no | `move_herd` refuses broken fences and full housing (`housing.ts:1108-1117`); `rotate_pasture` gates the 21-day rest (`:1132-1144`); suggestions flag withdrawal (`suggestions.ts:222-229`) |
| Recap comparing heavy grazing with rest plus drench | no | no | no | `SeasonRecap` has no parasite section (`season-recap.ts:17-39`) |
| Accessibility: band words/icons, units, table for sparkline, reduced motion, plain words | no | no | no | No sparkline exists; glossary covers withdrawal (`glossary.ts:153`) but not load or drench |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- `desks.infrastructure.derived.graze` is already in the payload (`observe-views.ts:826-828`) but no `components/game/` component reads it; `water-desk.tsx:350` reads only `winterisation`.
- No paddock card, sparkline, floor line or load band anywhere; the rotation map does not exist.
- The herd cards show no parasite load, intake factor or health cost, so the load's consequence is invisible even though `livestock-tick.ts:840` consumes it.
- The health board has no fecal egg count: `parasiteProgramme.fecEpg` is not published in the herd observation, only read inside the drench tool (`herd-work.ts:41-50`).
- `manage_herd_work` (drench) and `move_herd`/`rotate_pasture`/`graze_paddock` are absent from the Guided catalog; only `create_housing` and `run_herd_diagnostic` appear (`action-catalog.ts:293-300,395-410`).
- No drench receipt in the journal beyond the generic turn receipt, and no recap comparison.

## Proposed UX

- **Paddock card (Animals tab, grazing section):** load as a number plus band word ("0.42 - building"), a 30-day sparkline with the floor line drawn and labelled, days grazed and days rested as separate counters with distinct icons, and the herd chip currently on it.
- **Rotation map:** a simple grid of paddocks shaded by band with a word legend, a planned-move arrow, and each paddock's rest-day countdown.
- **Health board:** condition, FEC when published, drench history and a withdrawal countdown with the product named.
- **Drench dialog:** product, efficacy as a percent, cost, withdrawal days, the next sale date it clears, a resistance warning and the refugia note.
- **Worm event card:** "Load 0.42: intake -11%, health -0.13/day" or, if the engine ever stops consuming it, "tracked, no priced effect yet" - never implied harm.
- **Move dialog:** preview the destination load after N days of grazing and the rest needed to reach the floor, with the fence and rest gates shown before commit.
- **Empty state:** "No paddocks grazed yet. Load appears once the herd starts grazing."
- Primary flow: herd -> paddock card -> read load and floor -> move or rest with a preview -> drench if needed -> read the withdrawal countdown -> next day read the settled load.

## Data and server needs

- Consume `derived.graze` from the infrastructure desk (`observe-views.ts:826-828`, passed as a bounded slice at `observation.ts:627`, typed `unknown` at `protocol.ts:937`); no new route is needed for the readout.
- Add paddock load, rest days, floor and days-to-clean to a typed paddock view or the field record projection so the card and map share one source.
- Publish `parasiteProgramme.fecEpg` and its age in the herd observation if the health board is to show it (`livestock-husbandry.ts:999-1032`).
- Add Guided catalog entries for `move_herd`, `rotate_pasture`, `graze_paddock` and a drench flow (`manage_herd_work action=drench`) with preview data (`herd-work.ts:572-586`).
- Add a paddock history series for the sparkline and the recap comparison.
- Extend turn receipts with drench product, efficacy and withdrawal ticks; the tool already returns them (`herd-work.ts:578-583`).

## Accessibility

- Keyboard path: paddock card -> rotation map -> move or drench -> confirm; focus returns to the card.
- Load bands use words and icons ("high", "resting", "at floor"), never colour alone.
- Load, days and withdrawal days use tabular figures with units; the sparkline has a table equivalent.
- Reduced motion: the sparkline snaps to its latest point; pasture sway is decorative and off by default.
- Plain words: "parasite load", "rest days", "drench" and "withdrawal" explained once, with glossary entries added.

## Player mental model and learnability

- **Prerequisites:** animals pick up worms grazing, resting pasture helps, and treated animals cannot be sold for a while.
- **Likely misconception:** a high load is always immediately harmful, or resting forever keeps helping - the floor line and the honest effect line correct both.
- **First success:** resting a paddock and watching its load fall to the floor, then moving the herd onto it.
- **Teaching order:** load -> graze days -> rest days -> floor -> drench -> withdrawal, learned through one rotation.
- **Safe practice:** practice mode with two paddocks; moves are reversible and a drench is previewed with its withdrawal before it is applied.

## Usability risks

- **A sale is attempted inside withdrawal** - prevention: the sale action is blocked with the days remaining and the product named (`herd-plan.ts:620-652`); recovery: the countdown links to the health board.
- **The load is assumed to hurt the herd when it does not** - prevention: the card states the current effect honestly, including "no priced effect yet"; recovery: the detail explains what consumes the load.
- **Days grazed and days rested are confused** - prevention: two counters with different icons; recovery: the sparkline shows the direction of the load.
- **Trust risk: the floor is assumed to be zero** - prevention: the floor line is drawn and labelled 0.01; recovery: the recap shows rest days against load.

## Emotional experience and pacing

- **Before:** stewardship - a herd to keep healthy and pasture to manage.
- **During:** a planning rhythm of moves and rests, punctuated by a drench decision.
- **After:** satisfaction when a rested paddock is clean, and sober respect for withdrawal before a sale.
- **Peak and ending:** the peak is a completed rotation with a healthy herd; the ending is the recap. Remove false alarm - no horror-shock when the load is only a number.

## Juice and feedback moments

- **Load climbs** (level 1): the sparkline extends and the band word updates; reduced motion: value changes in place; sound: none.
- **Paddock reaches the floor** (level 2): the load line settles on the floor marker and the badge reads "rested"; reduced motion: final value; sound: none.
- **Herd moves to a rested paddock** (level 2): the map tile swaps its herd marker and the load readout resets to graze mode; reduced motion: static tile; sound: soft hooves, opt-in.
- **Drench clears** (level 3, milestone): the withdrawal countdown finishes and the sale unblocks once; reduced motion: static countdown; sound: one quiet chime, opt-in.

## Open questions

- How many paddocks before the rotation map becomes unreadable?
- Should the load floor be a hard constant or vary with weather and season?
- Is the drench decision better taught through a health scare or through the economics of withdrawal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The paddock card shows load, days grazed and days rested before allocation.
- [ ] Grazing raises the load and rest lowers it toward a visible floor.
- [ ] The card states honestly whether the load currently affects herd health.
- [ ] A drench shows efficacy, cost and withdrawal, and a sale inside withdrawal is blocked with the countdown.
- [ ] The recap compares heavy grazing with rest plus drench.
- [ ] The sparkline has a table equivalent and a labelled floor line.

## Core dependencies (out of scope)

- Per-graze-day gain, per-rest-day decay, the floor, drench efficacy and withdrawal are engine calibration; the UI displays them.
- The nightly herd pass owns condition and health outcomes; the UI reports them and never invents a health effect.
- Sale gating during withdrawal is engine authority; the UI shows the block and countdown.
- A fixed-seed graze/rest counterfactual is benchmark tooling; the UI can only report one that actually ran.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `desks.infrastructure.derived.graze` is already in the payload (`observe-views.ts:826-828`) but no `components/game/` component reads it; `water-desk.tsx:350` reads only `winterisation`.
  - No paddock card, sparkline, floor line or load band anywhere; the rotation map does not exist.
  - The herd cards show no parasite load, intake factor or health cost, so the load's consequence is invisible even though `livestock-tick.ts:840` consumes it.
  - The health board has no fecal egg count: `parasiteProgramme.fecEpg` is not published in the herd observation, only read inside the drench tool (`herd-work.ts:41-50`).
  - `manage_herd_work` (drench) and `move_herd`/`rotate_pasture`/`graze_paddock` are absent from the Guided catalog; only `create_housing` and `run_herd_diagnostic` appear (`action-catalog.ts:293-300,395-410`).
  - No drench receipt in the journal beyond the generic turn receipt, and no recap comparison.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
