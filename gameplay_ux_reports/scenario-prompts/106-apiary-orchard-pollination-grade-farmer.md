# Apiary-to-orchard pollination grade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennial desk renders bearing status, bloom windows, fruit lots and grades, and the Neighbours desk previews apiary contracts, but there is no seam board joining the two, no hive-credited count on a block, no reserved/free hive list and no priced bloom-spray dialog.

## What the prompt asks for

- Read the seam on one board: bloom window, hives on the block, required hives, colony strength, spray plans and expected grade.
- Contract the hives with the bloom window, hive count, booking fee and reserved colonies visible.
- Place real colonies: the hives credited to the orchard are actual living hives, not a typed number.
- Protect the bloom: avoid or price a bloom spray beside rented hives, and see the consequence for standing, fee and colony health.
- Settle once: the fruit lot grades and sells at the engine value, the apiary fee pays once, and both enterprises appear in NAV without double credit.
- Plan the years: a bearing age is shown with the year the block will bear and what to do until then.
- An Orchard card, an Apiary card and a Pollination seam board on the map; a block card with variety, age, bearing status and bloom; a hive list with reserved and free colonies.
- Warnings for bloom opening, too few hives, weak colony, spray during bloom, frost at bloom and bearing year not reached.
- Chore and automation support for hive moves and spray passes, and a plan queue per block.
- Full keyboard path, non-color bloom/grade, units, chart summaries, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seam board per block: bloom, hives present/required, strength, spray window, bearing, grade band | partial | partial | no | Block bearing and bloom only in `perennial-desk.tsx:111-153,528-549`; apiary data in a separate desk (`neighbours-desk.tsx:285-291,630-679`) |
| Contract offer with bloom window, hive count, fee, reserved colonies | partial | partial | no | Contract rows in `neighbours-desk.tsx:644-675`; `manage_bees` contract actions (`apiary.ts:20-27,42-54`); no offer/accept flow in the UI |
| Place real colonies credited to a block | partial | yes | no | `manage_bees` is specialist-only; the apiary observation has colonies, placement and contract fields (`observe-views.ts:3722-3854`) but no block-credited count is rendered |
| Price a bloom spray for standing, fee and colony health | partial | partial | no | A generic warning exists in pest triage (`pest-triage-wizard.tsx:185-200`); engine fallout at `apiary-quality.ts:997-1018`; no price or standing/fee preview |
| Settle once: fruit grade, apiary fee, both NAV | partial | partial | no | Fruit lots with grade in `perennial-desk.tsx:466-500`; fee engine `apiary-booking-fee.ts`; no settlement ticket and NAV is one HUD line (`view-model.ts:284-290`) |
| Plan the years: bearing year and care until then | partial | partial | no | `blockPlan` derives bearing from years-to-bearing or age (`perennial-plan.ts:243-257`); "Not bearing yet" panel (`perennial-desk.tsx:502-526`) |
| Hive list: reserved and free, strength, queen, one block only | no | partial | no | Colonies exist as herd/records; no reserved/free list; `apiarySeams` are engine state only |
| Grade panel with each input and settled/estimated label | partial | partial | no | Fruit lot grade badge only (`perennial-desk.tsx:475-476`); no input breakdown |
| Settlement ticket: fruit lines plus one apiary fee | no | partial | no | Action dialog preview ticket (`action-dialog.tsx:264-300`); no combined orchard/apiary ticket |
| Warnings: bloom, too few hives, weak colony, spray, frost, bearing year | partial | partial | no | Window alerts (`perennial-plan.ts:44-51,395-...`, rendered `perennial-desk.tsx:441-464`); pest bloom/hive warning; `suggestions.ts` has no orchard/hive branch |
| Accessibility of the seam | partial | partial | no | Perennial windows are an ordered list with an aria-label (`perennial-desk.tsx:528-549`); no board exists |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- There is no Apiary desk. `DeskViews.apiary` is `unknown` (`protocol.ts:936`) and `office-dialog.tsx:191-215` has no apiary entry; the only consumer is the Neighbours desk "Apiary channel" (`neighbours-desk.tsx:630-679`), which says "Preview only; accept contracts through the action desk" (`:676-678`) even though no action desk exists.
- `manage_bees` is not in `action-catalog.ts`, so contracts, placement, feeding and treatment are specialist rows (`action-catalog.ts:1250-1264`) with raw inputs.
- The apiary observation already publishes `healthPct`, `population`, `queenStatus`, `inBloom`, `nectarWindow`, `bloomCalendar`, `forageIndex`, `miteDynamics`, `bloomOverlapDays`, `deliveryBasis` and `settlementRisk` (`observe-views.ts:3738-3852`); almost none is rendered.
- No block-credited hive count, no pollination factor per block and no reserved/free hive list. The block card shows bearing, bloom and lots (`perennial-desk.tsx:502-549`) but never which hives serve it.
- No grade panel: the fruit lot badge (`perennial-desk.tsx:475-476`) does not show pollination, weather, spray or variety inputs, so a lower grade has no explanation.
- The bloom-spray warning is a generic sentence in the pest triage wizard (`pest-triage-wizard.tsx:185-200`); it does not name the hives, the standing hit or the fee effect, and the spray action itself (`action-catalog.ts:106-114`) shows no apiary consequence.
- No settlement ticket pairing fruit lines and the single apiary fee; no once-only marker and no NAV attribution for the two enterprises.
- `glossary.ts` has no bloom overlap, bearing age, pollination factor or spray breach terms; `suggestions.ts` and `tutorial.ts` have no orchard-bloom objective or hint.

## Proposed UX

- **Seam board** (a new Apiary/Orchard desk or the top of the Perennial desk): one row per block with bloom stage chip, hives present versus required, colony strength summary, spray window, bearing status and expected grade band. A block row expands into its hive list.
- **Hive list:** reserved and free colonies with strength, queen status and the block they serve; a hive is on one block at most. Reserved hives are visibly unavailable for honey or another block.
- **Contract drawer:** bloom window, hive count, fee per hive, booking-fee share, delivery terms and the colonies that would be reserved; Accept is a previewed, confirmed action.
- **Spray dialog:** product, rate, timing, bloom stage and hives on the block; the preview prices the standing hit, the fee docket and colony health before confirm, and says "no grade effect" when the engine applies none.
- **Grade panel:** the lot grade with each input (pollination, weather, spray, variety) labelled settled or estimated; a changed input points to the event that moved it.
- **Settlement ticket:** fruit lot lines and one apiary fee line, each with source and a once-only marker.
- **Bearing planner:** the bearing year, years remaining and the care actions that still matter, already seeded by `perennial-plan.ts:243-257` and the "Not bearing yet" panel.

Primary flow: map -> Pollination seam -> block row -> bloom window -> contract -> place hives -> inspect -> spray decision -> harvest -> settle both enterprises -> read the grade inputs.

## Data and server needs

- A typed `PollinationDeskView` (or extend `PerennialDeskView`) with per-block: `bloomStartDay`, `bloomEndDay`, `hivesRequired`, `hivesCredited`, `livingColonies`, `pollinationFactor`, `bearing`, `yearsToBearing`, `expectedGradeBand`, `sprayWindow`.
- A typed hive list: `colonyId`, `strengthPct`, `queenStatus`, `reservedForContract`, `blockId`, `healthPct`.
- Contract rows: `contractId`, `blockId`, `bloomWindow`, `hivesRequired`, `feeCentsPerHive`, `bookingFeeCents`, `reservedColonyIds`, `status`, `settlementRisk`, `bloomOverlapDays`, `deliveryBasis` - the last three already exist in the apiary projection (`observe-views.ts:3842-3852`).
- Grade inputs with `settled` or `estimated` and the engine value per input; a spray record with the standing, fee and colony deltas the engine applied.
- Settlement lines for the fruit lot and the apiary fee, each marked posted once, with NAV attribution.
- `manage_bees` contract/place actions mapped into `action-catalog.ts`, with `PreviewResult.details` for accept, place and spray.
- Keep redaction: colony counts, fees and grades survive; hidden seeds do not.

## Accessibility

- Keyboard path: map -> seam board -> block -> dialog -> confirm; focus trapped and restored (`action-dialog.tsx:64`).
- No color-only bloom or grade: each state has an icon and a word.
- Units everywhere: "4 hives", "2.5 hives/acre", "grade 1", "$/hive", "acres".
- The bloom timeline and grade breakdown have text summaries and table toggles, like the phenology strip (`perennial-desk.tsx:528-549`).
- Reduced motion removes map fly-to and hive-pin animation; numbers are final.
- 8th-grade copy; bloom overlap, bearing age, pollination factor and spray breach explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** fruit trees bloom before they fruit; pollinators must be present at bloom; a perennial block takes years to bear; a spray can hurt bees.
- **Likely misconception:** hives anywhere on the farm count, and a planted orchard fruits this year. The block card must say "bearing in year N", and the seam board must show only hives credited to this block.
- **First success:** placing hives on a blooming block and seeing the pollination factor applied.
- **Teaching order:** plant and read bearing -> keep colonies -> place at bloom -> read grade -> spray timing -> settle both enterprises.
- **Safe practice:** practice mode with a young block and free hives; a spray can be previewed with its consequences before confirmation.

## Usability risks

- **A non-bearing block looks like a failed harvest** - prevention: the block card states the bearing year and the years remaining; recovery: the plan queue lists the care actions for the non-bearing years.
- **A typed hive count is trusted over real colonies** - prevention: the seam board shows credited living hives and the shortfall; recovery: the hive list links to each colony.
- **A spray breach is assumed to have docked the grade** - prevention: the grade panel shows which inputs actually moved and labels a breach with no grade effect as "no grade effect"; recovery: the spray record shows the standing and fee effects that did apply.
- **Trust risk: the apiary fee appears twice** - prevention: the ticket marks the one posted fee with its contract and date; recovery: contract history shows the single settlement line.

## Emotional experience and pacing

- **Before:** the patience of a perennial block and the anticipation of the first bloom.
- **During:** a narrow, busy window - move hives, watch weather, decide on a spray - with real stakes.
- **After:** satisfaction when the grade holds and the fee posts; a lesson when a bloom spray costs standing.
- **Peak and ending:** the first bearing-year harvest is the peak; the year-end settlement of both enterprises is the ending. Remove confusion - every grade change points to its input.

## Juice and feedback moments

- **Bloom opens** (level 2): the block row fills with bloom color and the hive pins pulse once; reduced motion: static bloom badge; sound: a soft insect hum, opt-in.
- **Hives placed** (level 2): pins land on the block and the credited count settles; reduced motion: count only; sound: a low truck hum, opt-in.
- **Grade settles** (level 3, milestone): the grade panel resolves each input and the ticket counts to the net; reduced motion: final numbers; sound: one warm chime, opt-in.
- **Bloom-spray breach** (level 2): a calm amber card with the hives, the standing and the fee effect; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How long should a perennial block take to bear in game time - the real 3-5 years, a compressed version, or a "provisional" early crop?
- Should the player see the pollination factor per block, or only the final grade?
- Is the apiary fee a flat contract payment or a share of the fruit value?
- How should a bloom-spray breach feel - a warning, a fine, a lost contract, or all three?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A block shows its bearing year and whether it can fruit this season.
- [ ] The seam board shows hives required, hives credited and living colonies.
- [ ] A bloom spray shows its apiary consequences before confirmation.
- [ ] The grade panel names each input and whether it is estimated or settled.
- [ ] The settlement ticket pays the apiary fee once and shows both enterprises in NAV.
- [ ] A caller cannot inflate the hive count beyond the real colonies.

## Core dependencies (out of scope)

- Bloom timing, bearing age, pollination factor and sensitivity, and the apiary fee are engine calibration (`apiary-quality.ts`, `apiary-booking-fee.ts`); the UI displays their outputs.
- Fruit grades, prices and orchard care rules are catalog/engine truth.
- The contract reservation, spray-breach effects and NAV attribution are engine rules (`apiary-gates.ts`); the UI surfaces the settled outcome.
- If the engine does not produce a grade effect for a breach, the UI says so rather than inventing a penalty.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): herd-work slice; ~75 code sentences.
- **Still open:**
  - There is no Apiary desk. `DeskViews.apiary` is `unknown` (`protocol.ts:936`) and `office-dialog.tsx:191-215` has no apiary entry; the only consumer is the Neighbours desk "Apiary channel" (`neighbours-desk.tsx:630-679`), which says "Preview only; accept contracts through the action desk" (`:676-678`) even though no action desk exists.
  - `manage_bees` is not in `action-catalog.ts`, so contracts, placement, feeding and treatment are specialist rows (`action-catalog.ts:1250-1264`) with raw inputs.
  - The apiary observation already publishes `healthPct`, `population`, `queenStatus`, `inBloom`, `nectarWindow`, `bloomCalendar`, `forageIndex`, `miteDynamics`, `bloomOverlapDays`, `deliveryBasis` and `settlementRisk` (`observe-views.ts:3738-3852`); almost none is rendered.
  - No block-credited hive count, no pollination factor per block and no reserved/free hive list. The block card shows bearing, bloom and lots (`perennial-desk.tsx:502-549`) but never which hives serve it.
  - No grade panel: the fruit lot badge (`perennial-desk.tsx:475-476`) does not show pollination, weather, spray or variety inputs, so a lower grade has no explanation.
  - The bloom-spray warning is a generic sentence in the pest triage wizard (`pest-triage-wizard.tsx:185-200`); it does not name the hives, the standing hit or the fee effect, and the spray action itself (`action-catalog.ts:106-114`) shows no apiary consequence. - likely addressed - verify
  - No settlement ticket pairing fruit lines and the single apiary fee; no once-only marker and no NAV attribution for the two enterprises.
  - `glossary.ts` has no bloom overlap, bearing age, pollination factor or spray breach terms; `suggestions.ts` and `tutorial.ts` have no orchard-bloom objective or hint.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
