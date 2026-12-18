# Sorghum - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/06-sorghum.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - weakly. The dashboard can show a sorghum stand and its water status: `StandCard` publishes emergence, crust loss and a replant verdict (`src/_astro/src/components/game/field-stand-card.tsx:440-541`) with soil water, WFPS and trafficability rows (`:322-396`), and `irrigation-pass-wizard.tsx` offers a bounded water pass (`src/_astro/src/components/game/irrigation-pass-wizard.tsx`). But there is no drought-hedge comparison, no 38 °C heat card, no frost-tail calendar and no header-scope check; `harvest` exposes only a generic machine id (`src/_astro/src/game/action-catalog.ts:264-272`). The price reference is not stamped anywhere in the UI, so a sorghum lot could be read as corn. The educational core - that a flatter water curve is still a loss - is absent.

## What the prompt asks for

- Baseline: field id, stand GDD/stage, plant date, site heat/drought exposure, soil and weed state, header scope and opening NAV.
- Trigger: a Jul 5 planting that cannot mature before frost, drought on the explicit 0.65 curve, heat above 38 °C, a wet October harvest, no harvest or a damp bin.
- Immediate damage: stand/frost loss, stress or infection pressure, compaction or a lot graded on sorghum's moisture profile.
- Delayed degradation: late-planting and frost loss, drought response, shatter/lodging, grain-moisture dock and night spoilage under visible bounds.
- Spread: neighbouring fields, following rotation crop, shared machines including the corn header, bins and buyers.
- Persistence: failed stands, seedbank, pathogen pressure, lot condition and debts survive the year boundary.
- Observation: late window, frost tail, drought stress, drydown forecast or wet bin with the resolving action.
- Recovery: price replant, spray, drying and aeration once, residual damage kept.
- Refusal: trace the lot at 450¢/bu - not corn's 460¢/bu - with wet, frost-damaged and sample-grade lots at the same truth.
- Settlement: reconcile seed, N, fuel, drying, inventory, cash and NAV exactly once.
- Irrigation is a bounded acre-inch stepper defaulted from the soil-water shortfall, with fuel cost updating live; the corn header is shown disabled with its mismatch reason.
- Projected maturity against the frost tail is an estimate; a missing weather value reads "forecast unavailable", not 0 °C above ceiling.

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, stand, soil water, heat | partial | partial | no | GDD cell `src/_astro/src/components/game/field-desk.tsx:225-233`; `StandCard` `src/_astro/src/components/game/field-stand-card.tsx:440-541` |
| Drought-hedge comparison (0.65 vs 1.3 curve) | no | no | no | soil-water/WFPS rows `field-stand-card.tsx:335-365`; no curve projection in `crop-desk.tsx` |
| Heat card: 38 °C ceiling and forecast | no | partial | no | microclimate has frost/drydown/hail only `field-desk.tsx:1289-1293`; weather strip `src/_astro/src/components/game/weather-strip.tsx` |
| Frost-tail calendar with projected maturity | no | no | no | frost pocket offset `field-desk.tsx:1098`, `:1290`; no maturity-vs-tail control |
| Irrigation bounded in acre-inches with fuel cost | partial | partial | no | `irrigation-pass-wizard.tsx`; `irrigate` extras mm/machine/operator `src/_astro/src/game/action-catalog.ts:254-262` |
| Header scope check / corn header mismatch | no | no | no | `harvest` extras machine/operator `action-catalog.ts:264-272`; headerpicker absent |
| Stand / crust / replant verdict | yes | partial | no | `StandCard` `field-stand-card.tsx:440-541`, population gauge `:504-540` |
| Harvest lot with moisture, grade, 110 bu/ac ceiling | partial | partial | no | readiness moisture `src/_astro/src/components/game/crop-desk.tsx:2086-2123`; `lot-quality.ts:57-182` |
| Sorghum price stamped at 450¢/bu | no | no | no | `buyerComparison` `src/_astro/src/game/lot-quality.ts:345`; no per-crop price stamp in `market-desk.tsx` |
| Dry / aerate / store / sell verbs | partial | yes | no | `action-catalog.ts:834`, `:748`, `:713`, `:692` |
| Mycotoxin / sample-grade / wet-holding refusal | partial | partial | no | `lot-quality.ts:151-184`; `storage-desk.tsx:297-313` |
| Work orders / crew / header task failure | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`; `hire-contractor` `action-catalog.ts:755-762` |
| Estimate vs settled on maturity and comparison | partial | partial | no | forecast line `field-stand-card.tsx:286-295`; no maturity estimate |
| Year-boundary carry-over of stand/seedbank/grade | no | no | partial | current History `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |

## Gaps

- No drought-hedge card. Soil water and WFPS are displayed (`field-stand-card.tsx:335-365`) but there is no side-by-side sorghum/corn loss under the same dry week; the flatter curve and a non-zero loss cannot be taught.
- No heat ceiling surface. Microclimate publishes frost, drydown and hail (`field-desk.tsx:1289-1293`), not a 38 °C threshold or a "loss begins above it" note.
- No frost-tail calendar. Frost pocket exists (`field-desk.tsx:1098`) but projected maturity from plant date is never shown against Sep 15-Oct 31.
- Header scope is not checked. `harvest` carries only `machine_id` and `operator` (`action-catalog.ts:264-272`), so a corn header mismatch cannot be caught before commit or named on a task failure.
- No price stamp. `buyerComparison` uses a standing multiplier and band (`lot-quality.ts:345-361`), not a crop-specific 450¢/bu reference, so sorghum can be mistaken for corn at the sale gate.
- Irrigation units disagree with the prompt: `irrigate` asks for `mm` (`action-catalog.ts:261`), not the bounded acre-inch stepper with live fuel cost; the wizard may bound water but not the crop-specific default.
- Raw ids print as labels (`lot.lotId` `storage-desk.tsx:190`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`); buttons are 28 px (`button.tsx:25`).

## Proposed UX

**Mode presentation.** Guided Farm shows the drought-hedge comparison and frost calendar at level 2, with crop names in text and a level-3 grain ticket stamped at 450¢/bu; the heat map freezes under reduced motion. Manual exposes plant, irrigate, spray, harvest and dry as level-1 schemas (`src/_astro/src/game/action-catalog.ts:159`, `:254`, `:235`, `:264`, `:834`), with the corn header disabled and its reason inline rather than animated. The AI cockpit reports field jobs, drought/delta values and rejected codes through status and log lines (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Crops desk → sorghum field page; header shows stage, GDD to 1,300, stand near 0.85, soil moisture, heat exposure and N/weed pressure with units.
- **Drought-hedge card (new):** the same dry week priced through sorghum's 0.65 curve and corn's 1.3, with both bars carrying the crop name in text and the expected yield gap labelled an estimate. Show a non-zero loss to break the "cannot fail in dry weather" misconception.
- **Heat card (new):** 38 °C ceiling, forecast high with "forecast unavailable" when missing, and a note that loss begins above the ceiling. No 0 °C placeholder.
- **Frost-tail calendar (new):** Sep 15-Oct 31 window with projected maturity from plant date, labelled estimate and recalculated after each drydown; a frost event names the actual date it hit.
- **Irrigation (reuse `irrigation-pass-wizard`, action dialog):** bounded acre-inches stepping from the soil-water shortfall, capped per round, with fuel cost updating live and a receipt showing water applied.
- **Harvest (reuse `harvest` verb with a header picker):** a header picker listing owned headers with the sorghum-compatible one enabled and the corn header disabled with its mismatch reason under the control (`action-inputs.tsx:221-223`); the dialog keeps a receipt with lot, bushels, moisture, grade and header used plus "Do another".
- **Grain bin and sale (reuse `StorageDesk`, `SaleGateBanner`, `buyerComparison`):** moisture, mould, heat and days held; the sale receipt stamps 450¢/bu and itemises moisture and frost discounts; wet, frost-damaged and sample-grade lots are refused at every outlet.
- **Records and plan queue:** stage plant → spray → harvest → dry; plan pauses at frost warning with a reason in `WorkOrdersDesk`. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-field projection of: GDD target, plant date and projected maturity, heat forecast and ceiling, drought factor/curve, frost-tail window, soil-water shortfall, header scope, and per-lot moisture, grade, dockage and crop price reference.
- Publish the header picker and mismatch reason through the tools endpoint (`sessions.ts:163`) and the action schema; the client cannot invent a header rule.
- Publish a crop-specific price reference on the sale response so the receipt can stamp 450¢/bu; `buyerComparison` (`lot-quality.ts:345`) currently scales by standing only.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → sorghum field → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Heat, frost and header status are icon + text; comparison bars carry the crop name in text, not colour alone.
- Numbers in bu/ac, °C, acre-in, %, ¢/bu and bushels in tabular figures; the Ky curve is described as "flatter"/"steeper", not a bare number.
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); header picker and irrigation stepper need 44 px.
- At 360 px comparison card and calendar reflow to one column with no horizontal overflow.
- Reduced motion: heat-map animation freezes; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with plant and harvest dialogs open; disabled corn header keeps its reason as text under the control (`action-inputs.tsx:221-223`).

## Player mental model and learnability

- **Prerequisites:** sorghum tolerates heat and drought better than corn but is not invincible; late planting faces frost.
- **Likely misconception:** "sorghum cannot fail in dry weather." The comparison card must show the flatter loss, not zero, and the heat card the ceiling.
- **First success:** harvesting a decent lot on a site where corn would have stressed.
- **Teaching order:** plant window → drought curve → heat ceiling → frost tail → header → moisture/storage → sale.
- **Safe practice:** Practice mode with sorghum and corn on adjacent fields under one weather seed.

## Usability risks

- **The drought hedge is read as invincibility** - prevention: card shows both curves and non-zero loss; recovery: post-season comparison names the actual gap.
- **A corn header is used without warning** - prevention: harvest card checks header scope before commit; recovery: task failure names the right header.
- **Sorghum is priced as corn** - prevention: every ticket stamps 450¢/bu; recovery: sale gate shows the crop reference.
- **The frost tail is invisible in a hot September** - prevention: calendar always shows projected maturity; recovery: drydown recalculates it.
- **Trust risk: a missing forecast reads as zero heat stress** - prevention: "forecast unavailable" rather than 0 °C above ceiling; recovery: journal records last known reading.
- **Projected maturity read as a settled date** - prevention: label it estimate; recovery: frost event names the actual date.

## Emotional experience and pacing

- **Before:** contrarian confidence - the hot field is the opportunity.
- **During:** watching rain matter less and frost matter more; level 1 at decision points.
- **After:** pride if the hedge held; a sharp lesson if frost arrived first.
- **Peak and ending:** side-by-side yield comparison with corn is the peak; October frost check is the ending. Remove hubris, keep the hedge.

## Juice and feedback moments

- **Drought comparison settles** (level 2): sorghum and corn bars land at settled values; reduced motion: final bars; sound: none.
- **Frost-tail warning** (level 2): calendar tail turns amber with maturity date pinned; reduced motion: static amber tail; sound: one low note, opt-in.
- **Grain ticket at 450** (level 3): ticket settles with sorghum price stamped; reduced motion: final ticket; sound: dry rattle, opt-in.

## Open questions

- Is the drought comparison best as side-by-side fields or a post-season card?
- How can the 0.65 curve be taught without turning the screen into a graph?
- Should a frost-lost stand still be cut for forage, and does the engine support it?
- Would an acre-inch stepper confuse students used to mm in the irrigation wizard?

## Acceptance criteria

- [ ] A student can plant, irrigate, harvest with the right header and sell without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Drought-hedge card shows 0.65 against 1.3 in words and numbers.
- [ ] Heat card shows 38 °C ceiling and that loss starts above it.
- [ ] A late planting shows projected maturity against the frost tail.
- [ ] Header mismatch caught before harvest.
- [ ] Sorghum lots settle at 450¢/bu, never corn's price.
- [ ] Irrigation bounded, acre-inch labelled, defaulted from shortfall, fuel cost shown.
- [ ] Corn header appears disabled with a visible reason, never silently accepted.
- [ ] Sale receipt stamps 450¢/bu and itemises moisture and frost discounts.
- [ ] At 360 px comparison card and calendar do not overflow; axe serious/critical clean.

## Core dependencies (out of scope)

- Explicit water-stress curve, heat ceiling and frost maturity are engine calibration; the UI displays them and never derives the gap.
- Header scope, grain-handling profile, grade discounts and the 450¢/bu reference are catalog/engine truth.
- A header picker and mismatch reason must be published; without them the UI cannot catch a wrong header.
- Settlement and NAV are engine settlement; year-boundary carry-over depends on engine persistence, with unpublishable values staying unavailable.
