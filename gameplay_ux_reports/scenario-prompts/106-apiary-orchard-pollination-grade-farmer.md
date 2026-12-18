# Apiary-to-orchard pollination-grade farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Both halves exist and are individually strong: the Perennial desk computes bearing status from `yearsToBearing` and disables Harvest with the honest reason "first fruit in year 4 or later; this run may end before it" (`src/_astro/src/game/perennial-plan.ts:308-339`, `src/_astro/src/components/game/perennial-desk.tsx:627-633`), publishes a phenology strip of bloom/harvest windows (`:642-665`) and grades fruit lots (`:445-452`); the Apiary desk publishes hives, bloom overlap and delivery/settlement risk (`src/_astro/src/components/game/apiary-desk.tsx:98-198,438-567`). A shared `SaleGateBanner` checks withdrawal, standstill, certificate and traceability in engine order (`src/_astro/src/components/game/sale-gate-banner.tsx:48-141`). What is missing is the *seam*: no board that puts block, hives, required hives, colony strength, spray plan and expected grade on one row; no spray dialog that prices the bloom breach through standing/fee/health; no grade panel attributing each input; no once-only apiary fee ticket; and no claim that hives credited to a block are living colonies rather than a typed count.

## What the prompt asks for

- Read one seam: bloom window, hives on block, required hives, colony strength, spray plans and expected grade.
- Contract hives, seeing bloom window, hive count, booking fee and which colonies are reserved.
- Place real colonies, confirming credited hives are living, not a number typed in a form.
- Avoid or price a bloom spray beside rented hives, seeing the consequence for standing, fee and colony health.
- Settle once: fruit lot grades and sells at engine value, apiary fee pays once, both enterprises in NAV without double credit.
- See bearing age: the block card states the year it will bear and what to do until then.
- An Orchard and Apiary card on the map plus a Pollination seam board, block card, hive list, suggestion cards, journal and inbox.
- Spray dialog shows bloom stage, hives on block and expected standing/fee/health effects, each labelled estimate or settled.
- Grade panel names each input (pollination, weather, spray, variety) and settled vs estimated; settlement ticket shows both enterprises and a once-only fee.
- Full keyboard path, no colour-only bloom/grade, units (hives, hives/acre, grade, $/hive, acres), 360 px stack, axe-clean.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard/Apiary cards on farmstead map | partial | n/a | no | Apiary tile `farm-board.tsx:360-404`; no orchard/perennial tile (`:480-585`) |
| Perennial desk with block board and bearing status | yes | n/a | no | `perennial-desk.tsx:197-689`; bearing line `perennial-plan.ts:308-339`; Harvest disabled reason `:627-633` |
| Phenology strip (bloom + harvest windows) | yes | partial | no | `perennial-desk.tsx:642-665`; bloom stage from `phenology()` `:218` |
| Seam board: block × hives × spray × grade on one row | no | no | no | No seam component; `perennial-desk.tsx:530-640` block hub omits hives and spray |
| Hive list with reserved/free and credited-to-block | partial | partial | no | `apiary-desk.tsx:200-260` (`HiveCard`) with placement/in-bloom; `apiary-plan.ts:41-81` has no credited-block or reservation field |
| Contract with bloom window, hive count, booking fee | no | partial | no | `apiary-desk.tsx:711-727` contract id/label only; no fee or window in the desk |
| Place hives on a block with picker, not typed count | partial | partial | no | `apiary-desk.tsx:807-815` place/move quick actions filtered by tool; no block picker or credit confirmation |
| Spray dialog with bloom-stage risk and consequences | no | no | no | No spray dialog in `perennial-desk.tsx:667-687` quick actions; `glossary.ts:660-667` spray-buffer only |
| Grade panel naming pollination/weather/spray inputs | no | no | no | `perennial-desk.tsx:503-505` grade appears as a Badge; `perennial-plan.ts:445-452` grade only; no input attribution |
| Sale gate checks withdrawal/standstill/certificate | yes | yes | no | `sale-gate-banner.tsx:48-141`; `herd-plan.ts:807-901`; certificate `not-published` `:892-898` |
| Settlement ticket with apiary fee once and both NAV buckets | no | no | no | `market-depth.tsx:764-844` itemised sale receipts; no apiary fee line or NAV attribution |
| Pollination factor / bloom effect on grower field | no | no | no | `apiary-plan.ts:555-559` says no modelled supply pressure; `perennial-plan.ts` has no pollination factor readout |
| Suggestions for bloom/hives-needed | partial | n/a | no | `suggestions.ts:341-356` "Renotify the apiary"; no orchard-bloom suggestion |
| Glossary for bearing age, pollination factor, spray breach | no | no | no | `glossary.ts:80-86` establishment, `:660-667` spray-buffer, `:684-715` seed isolation; no bearing-age or pollination-factor entry |
| AI seam view of calls, hive deltas, grade inputs | no | no | partial | AI cockpit raw job/log stream (`job-list.tsx:26-71`) |

## Gaps

- `src/_astro/src/components/game/perennial-desk.tsx:530-640` — the Block hub shows plan lines, warnings and Prune/Thin/Harvest buttons but no hives credited, spray plan or expected grade band; the seam the prompt is about does not exist as a view.
- `src/_astro/src/game/apiary-plan.ts:41-81` — `ApiaryHive` has `placement`, `inBloom`, `bloomOverlapDays`, `deliveryBasis` and `settlementRisk` but no `creditedBlockId` or reservation; "hives anywhere count" cannot be disproved visually.
- `src/_astro/src/components/game/apiary-desk.tsx:671-674` — contracts are regex-matched from record id/kind and printed as id + label (`:718-726`); bloom window, hive count and booking fee are never opened.
- `src/_astro/src/components/game/perennial-desk.tsx:667-687` — quick actions are catalog-filtered verbs with `title=reason`; there is no spray dialog that shows bloom stage, hives on block and expected standing/fee/health effects before commit.
- `src/_astro/src/game/perennial-plan.ts:445-452` — grade is read from a field but no input attribution (pollination, weather, spray, variety) is projected, so the grade panel cannot say which input moved.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — receipts are generic; no once-only apiary fee line with contract and date, and no NAV attribution for two enterprises.
- `src/_astro/src/game/apiary-plan.ts:555-559` — `apiaryChannel` explicitly publishes "No modelled supply pressure: the NPC arena shares elevator and contractor capacity only"; a neighbour-driven pollination effect cannot be shown.
- `src/_astro/src/game/suggestions.ts:103-459` — no "Orchard A blooms in 6 days — 4 hives needed" card.
- `src/_astro/src/game/glossary.ts` — no bearing age, pollination factor, bloom overlap or spray-breach entries.
- `src/_astro/src/components/game/farm-board.tsx:480-585` — no orchard tile; the Perennial desk is reached via Office → Perennials (`office-dialog.tsx:115-119`).

## Proposed UX

- **Orchard tile:** add a farmstead card with block count, next bloom and bearing status, clicking to the Perennial desk; reuse the `ApiaryCard` grammar at `farm-board.tsx:360-404`.
- **Seam board (new card at top of Perennial desk):** one row per block with bloom stage, hives present, hives required, colony strength, spray window, bearing status and an expected grade band labelled "expected". The data comes from `phenology()` (`perennial-desk.tsx:218`), `apiaryHives` and `fieldBloomRows` — no new engine call, only a projection.
- **Block card:** keep the honest bearing line (`perennial-desk.tsx:627-633`) and add "years to bearing" plus the care actions for non-bearing years on the plan queue. Show "hives credited to this block" as a number of living colonies with links to each hive; a typed count is never accepted.
- **Spray dialog:** product/rate picker with a bound and unit, timing select of bloom stages, and the hives on the block listed beside it. Review shows expected standing, fee docket and colony-health effects, each labelled estimate or settled, and a "no grade effect" line where the engine publishes none. Confirm is "Confirm spray".
- **Grade panel:** a table of inputs — pollination, weather, spray, variety — with each marked settled or estimated and a sentence naming which input moved the grade.
- **Settlement ticket:** fruit lot lines with grade and an apiary fee line marked once with its contract and date; NAV attribution for each enterprise shown beneath; "View the block" / "View the apiary" links.
- **Plan queue:** stage "move hives → inspect at bloom → spray after bloom → harvest → settle" in `PlanTray` (`plan-tray.tsx:15-125`).
- **Empty state:** "No orchard block yet. Plant a perennial block and keep a few colonies; the seam board appears when the first bloom is near."
- **Glossary + suggestions:** add bearing age, pollination factor, bloom overlap and spray breach entries; add an "Orchard A blooms in 6 days — 4 hives needed" suggestion.

## Data and server needs

- Project a seam row per block: bloom stage/window, hives credited (with living-colony ids), hives required, colony strength, spray window, bearing status and expected grade band; mark absent values "not published".
- Add `creditedBlockId` and reservation fields to the apiary projection (`apiary-plan.ts:41-81`) so a hive can only be counted on one block.
- Publish grade inputs with settled/estimate markers and a "which input moved" note; `perennial-plan.ts:445-452` currently reads only the grade string.
- Publish the apiary fee as a once-only settlement line with contract id, date and NAV attribution for both enterprises.
- Publish spray-breach effects (standing, fee docket, colony health) as structured results; if the engine produces no grade effect, send an explicit "no grade effect" rather than leaving the UI to invent one.
- Add guided pickers for block, hive site and spray timing through `toolLabel` (`tool-labels.ts:51-67`); no raw colony or block id typed by the player.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); days, hives, grades and cents survive.
- No new desk is required — Perennial desk, Apiary desk and the shared action dialog are the surfaces.

## Accessibility

- Keyboard path: map → Orchard tile → Perennial desk → seam row → block → spray dialog → Confirm; dialogs use `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- The apiary tablist lacks arrow keys (`apiary-desk.tsx:904-927`); any seam tablist must implement arrow/Home/End like `animals-desk.tsx:1961-1979`.
- No colour-only bloom or grade: each state gets icon and word; `Chip` tone-only at `apiary-desk.tsx:60-76` must gain text.
- Units everywhere: "4 hives", "2.5 hives/acre", "grade 1", "$/hive", "acres"; `perennial-desk.tsx:328-338` uses tabular figures.
- Bloom timeline and grade breakdown need text summaries and table toggles; the phenology strip at `:646-663` is a starting point.
- Reduced motion removes map fly-to and hive-pin animation; numbers final (`juice.ts:4-16`).
- 360 px: seam board becomes stacked block rows, hive pins get a text list, spray dialog is one column, targets ≥44 px.
- Axe-clean with seam board and spray dialog open; buttons named for their action ("Confirm spray", not "OK").
- Names match visible content: "Hive 7 — strong — Orchard A", not `colonyId`; raw ids stay in the inspector only.

## Player mental model and learnability

- **Prerequisites:** fruit trees bloom before fruiting; pollinators must be present at bloom; a perennial block takes years to bear; a spray can hurt bees.
- **Likely misconception:** hives anywhere on the farm count, and a planted orchard fruits this year. The block card already states the bearing year (`perennial-desk.tsx:627-633`); the seam board must show only hives credited to this block.
- **First success:** placing hives on a blooming block and seeing the pollination factor applied — today the closest cue is `bloomOverlapDays` (`apiary-desk.tsx:188-193`).
- **Teaching order:** plant and read bearing → keep colonies → place at bloom → read grade → spray timing → settle both enterprises.
- **Safe practice:** practice mode with a young block and free hives; spray previewed with consequences before Confirm (`action-dialog.tsx:194-198`).

## Usability risks

- **Non-bearing block looks like a failed harvest** - prevention: bearing year and years remaining on the card (already at `:627-633`); recovery: plan queue lists care actions for non-bearing years.
- **Typed hive count trusted over real colonies** - prevention: seam board shows credited living hives and shortfall; recovery: hive list links each colony.
- **Spray breach assumed to have docked the grade** - prevention: grade panel shows which inputs actually moved and labels a no-effect breach "no grade effect"; recovery: spray record shows standing/fee effects that did apply.
- **Trust risk — apiary fee appears twice** - prevention: ticket marks the one posted fee with contract and date; recovery: contract history shows a single settlement line.
- **Expected grade band read as settled** - prevention: band labelled "expected"; settled grade only on ticket; recovery: grade panel lists each input and which moved.
- **Place hives disabled with no visible reason** - prevention: "no free colonies — 4 reserved to Orchard B"; recovery: hive list shows each colony and its block so one can be freed.
- **Bearing-year field blank** - prevention: "bearing in year N — no fruit this season" instead of an empty cell; recovery: block plan lists care actions.

## Emotional experience and pacing

- **Before:** patience of a perennial block and anticipation of the first bloom.
- **During:** a narrow, busy window — move hives, watch weather, decide on a spray — with real stakes.
- **After:** satisfaction when the grade holds and the fee posts; a lesson when a bloom spray costs standing.
- **Peak and ending:** first bearing-year harvest (juice 3); year-end settlement of both enterprises is the ending (juice 0).
- **Feeling to remove:** confusion. Every grade change points to its input.

## Juice and feedback moments

- **Bloom opens** (level 2): block row fills with bloom colour and hive pins pulse once; reduced motion: static bloom badge; sound: soft insect hum, opt-in.
- **Hives placed** (level 2): pins land on block and credited count settles; reduced motion: count only; sound: low truck hum, opt-in.
- **Grade settles** (level 3): grade panel resolves each input and ticket counts to net; reduced motion: final numbers; sound: warm chime, opt-in.
- **Bloom-spray breach** (level 2): calm amber card with hives, standing and fee effect; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces (spray Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- How long should a perennial block take to bear in game time, and does the current "first fruit in year 4 or later" line teach it well enough?
- Should the player see the pollination factor per block, or only the final grade? No factor is published today (`perennial-plan.ts:445-452`).
- Is the apiary fee a flat contract payment or a share of fruit value? The current wire has no apiary fee at all.
- How should a bloom-spray breach feel — warning, fine, lost contract, or all three?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A block shows its bearing year and whether it can fruit this season.
- [ ] The seam board shows hives required, hives credited and living colonies.
- [ ] A bloom spray shows its apiary consequences before confirmation.
- [ ] The grade panel names each input and whether it is estimated or settled.
- [ ] Settlement ticket pays the apiary fee once and shows both enterprises in NAV.
- [ ] A caller cannot inflate hive count beyond real colonies.
- [ ] No tool name, JSON or colony id on seam board or spray dialog; "Hive 7 — strong — Orchard A".
- [ ] Every number bounded and unit-labelled: hives within living colonies, hives/acre, spray rate, $/hive, acres.
- [ ] Deal visible before commitment: spray effects plus settlement preview for both enterprises.
- [ ] Fee-once and grade-input markers present; axe clean; 360 px no horizontal overflow.
- [ ] A test names fee-once and hive-credit behaviour.

## Core dependencies (out of scope)

- Bloom timing, bearing age, pollination factor/sensitivity and apiary fee are engine calibration; the UI displays outputs (`perennial-plan.ts:308-339`).
- Fruit grades, prices and orchard care rules are catalog/engine truth.
- Contract reservation, spray-breach effects and NAV attribution are engine rules; the UI surfaces the settled outcome.
- If the engine does not produce a grade effect for a breach, the UI says "no grade effect" rather than inventing a penalty.
- The apiary projection currently has no credited-block or reservation fields (`apiary-plan.ts:41-81`); a truthful "real colonies only" credit requires that server projection.
- The NPC arena publishes no pollination pressure (`apiary-plan.ts:555-559`); a neighbour-driven bloom effect would need engine work.
