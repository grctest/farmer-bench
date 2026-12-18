# Soil-class ceiling, stones and stale lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/08-soil-class-ceiling-stones-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and strongest on lime. The Lime card is a real decision surface: it reads pH, target band, status (`acidic`/`in-band`/`at-ceiling`), `tonsPerAcre`, `expectedPhDelta`, a `limeStale` flag and `limeStatus`, renders a plain verdict ("Acidic - lime will help", "In band - lime is unlikely to pay", "At ceiling - cannot lime", "Lime stale") and a Spread lime button that is disabled with a written reason (`src/_astro/src/components/game/lime-card.tsx:51-89,130-150,207-345`). A soil class is published and shown in the Land desk table with a "not reported" fallback (`src/_astro/src/game/land-plan.ts:14,155-163`; `src/_astro/src/components/game/land-desk.tsx:428-431`), compaction appears as a field chip (`src/_astro/src/game/crop-plan.ts:151-160`), and stone risk exists as a load-against-tolerance meter with bruise risk in the field-pass planner (`src/_astro/src/components/game/field-pass-planner.tsx:19-102`). What is absent is the ceiling itself — no yield cap band, no ceiling-adjusted crop-plan yield, no harvest grade card with stone dockage, no lime age in seasons, and no recap separating inherent ceiling from management. The student can see isolated inputs but cannot learn that more inputs cannot erase a poor class.

## What the prompt asks for

- Each field's soil class and its implied yield ceiling in plain language, as a band.
- The crop plan's expected yield reflecting the class cap, with the gap explained.
- Working wet ground raising compaction, with the yield drag shown before the pass.
- Stone risk per field and harvest dockage attributed to stones.
- Lime age in seasons, stale status, pH response and a work order to fix it.
- A harvest grade card with grade, test weight, dockage percent and stones line.
- A recap separating ceiling effect from management effect.
- Costed, previewed and receipted lime and work-order actions, including a disabled lime with a reason.
- Honest unavailable states for class, grade and test-weight band.
- Accessibility: percent band, dockage to one decimal, lime age in seasons, 360 px stacked cards, 44 px buttons, axe clean.
- Manual soil/lime forms and an AI cockpit view of soil and harvest calls.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable via a generic card/chip; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil class per field | partial | partial | partial | `src/_astro/src/game/land-plan.ts:14,155-163`; `src/_astro/src/components/game/land-desk.tsx:428-431` shows class or "not reported". |
| Yield ceiling band | no | no | no | No ceiling field is read by any frontend view; `input-plan.ts:325-329` reads a pH/lime "Ceiling" note, not a yield cap. |
| Ceiling-adjusted crop-plan yield | no | no | no | Crop desk yield tables exist (`src/_astro/src/components/game/crop-desk.tsx:599-691`) but no class-adjusted column or gap explanation. |
| Compaction readout | partial | partial | partial | `src/_astro/src/game/crop-plan.ts:151-160` renders a percent chip with a `>= 0.5` client warning tone; no meter, last pass or yield drag. |
| Stone risk | partial | partial | partial | `src/_astro/src/components/game/field-pass-planner.tsx:55-102` shows `stone load / tolerance`, a `pick`/`skip`/`no survey` verdict and `bruiseRiskAfterPickPct`; no per-field dockage at harvest. |
| Lime age in seasons / stale | partial | partial | partial | `limeStale` boolean and `limeStatus` string (`src/_astro/src/components/game/lime-card.tsx:67-86,288-294`); no age count in seasons. |
| pH response and expected delta | partial | partial | partial | `expectedPh`, `expectedPhDelta`, band and target (`lime-card.tsx:58-66,76-84`); verdict explains "lime moves pH toward…" in crop desk copy (`src/_astro/src/components/game/crop-desk.tsx:957-966`). |
| Disabled lime with reason | yes | partial | partial | `lime-card.tsx:276-317` disables with "Add the lime kit to a spreader first", "No lime rate is recommended for this field" or `limeAction.reason`. |
| Harvest grade / test weight / dockage | partial | partial | partial | `lot-quality.ts:119-147,300-331` shows test weight in lb/bu and total dockage; `crop-plan.ts:671-760` reads a test-weight band; no grade card with a stones line. |
| Wet-pass warning before work order | no | no | no | Compaction chip is informational only (`crop-plan.ts:151-160`); no work-order preview warns of uplift or drag. |
| Recap ceiling vs management | no | no | no | `src/_astro/src/game/season-recap.ts:503-544` reports amendment factors and says the share of yield change is not published; no class split. |
| Unavailable class/grade/band | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`); Land desk uses "not reported" and lime card uses "not published" but grade-band absence has no explicit state. |
| Named fields and units | no | partial | partial | Stone/planner rows use monospace ids (`src/_astro/src/components/game/field-pass-planner.tsx:65`); dockage uses percent and test weight lb/bu (`src/_astro/src/game/lot-quality.ts:119-147`). |
| 360 px / 44 px / axe | partial | n/a | n/a | Tables are wide (`land-desk.tsx:420-440`); buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **The ceiling is invisible.** No yield-cap value, band or class multiplier is projected. The only "ceiling" text in the frontend is a pH/lime note (`src/_astro/src/game/input-plan.ts:325-329`) and the lime verdict "At ceiling - cannot lime" (`src/_astro/src/components/game/lime-card.tsx:141`) — neither is a yield ceiling.
- **Compaction is a client-coloured chip.** `crop-plan.ts:151-160` uses a `>= 0.5` warning cutoff with no engine band, last pass or yield drag, so the drag cannot be shown before a pass.
- **Stones are machine-side, not harvest-side.** `field-pass-planner.tsx:55-102` exposes load/tolerance and bruise risk; `lot-quality.ts:144-147` shows total dockage without a stones line, so the two cannot be reconciled.
- **Lime age is a boolean.** `limeStale === true` (`src/_astro/src/components/game/lime-card.tsx:85`) loses the "age in seasons" and the "next useful in N seasons" state the prompt requires.
- **No harvest grade card.** `lot-quality.ts` supplies grade/dockage facts to a list, but there is no card that assembles grade, test-weight band, dockage percent and a stones line per field.
- **No recap split.** `season-recap.ts:503-544` explicitly disclaims publishing the share of yield change caused by factors, so ceiling vs management cannot be compared.
- **Raw ids and tool names.** Stone rows use ids (`field-pass-planner.tsx:65`); enabling-tool strings appear verbatim elsewhere (`src/_astro/src/components/game/disaster-desk.tsx:240,280`), setting a pattern to avoid here.

## Proposed UX

- **Soil quality section on the Field desk, no new desk.** Merge the Land desk class (`land-desk.tsx:428-431`), the compaction chip (`crop-plan.ts:151-160`), the stone meter (`field-pass-planner.tsx:55-102`) and the Lime card (`lime-card.tsx:207-345`) into one per-field block. Class card: `Class III · yield ceiling 86% of potential (band 82-90%)` with one sentence; never a single false-precise number. If the engine does not publish a ceiling, say "yield ceiling not published" rather than inventing one.
- **Crop plan table gets a ceiling column.** Add `expected yield` and `ceiling-adjusted yield` with the gap explained in one line, fed by an engine projection; label the ceiling as inherent and the rest as management.
- **Compaction meter with a pre-pass warning.** Replace the chip with a gauge that rises on a wet pass, names the last pass and attaches the yield drag. Work-order preview adds `Ground wet: compaction +2 expected · drag on yield` before Confirm, and the receipt repeats it.
- **Stone row tied to harvest.** Keep the load/tolerance meter, and add a harvest grade card with `Grade · test weight (lb/bu) · dockage 2.4% · stones: bruise dockage 1.1%`, each labelled and attributable.
- **Lime card age and freshness.** Replace the boolean with `Lime age 3 seasons · stale` and `lime now` verb; when fresh, show `lime fresh - next useful in 2 seasons` in place of a disabled button (the current disabled-with-reason pattern at `lime-card.tsx:301-310` is the model). Rate is a bounded stepper in t/ac with a default from the recommendation, and the receipt shows cost and pH before→expected after with an *estimate* tag.
- **Recap `Soil` panel.** Two labelled effects — inherent ceiling and management — with the class and its history beside them.
- **Empty state:** `No soil report yet. Request one from the Field desk.` with the action inline.
- **Primary flow:** Field desk → Soil quality → read class/ceiling → plan crop → notice wet-pass warning → lime if stale → harvest grade card → recap split.
- **Reused building blocks and mode treatment:** the Land desk class row, the existing Lime card and its disabled-with-reason button, `MetricGauge`/`<meter>` for compaction and stone load, the crop plan table for ceiling-adjusted yield, `NotPublished` for an absent test-weight band, the action dialog with schema-driven field/machine pickers for lime and work orders, the plan queue and crew panel for the pass, the journal/inbox for the posted line, Records for the soil report and the season recap for the ceiling-versus-management split. Guided Farm gets the soil-quality section at level 2; Manual exposes soil-report and lime work-order forms at level 1; the AI cockpit shows soil and harvest calls with class/grade values and rejected codes in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag stale lime but never apply it.

## Data and server needs

- Publish a class yield ceiling as a band with unit percent and a `published` flag; wire it into the crop plan (`src/_elysia/app/src/sessions/observation.ts:17-77` assembles the observation).
- Publish compaction value with its engine band, last raising pass and yield drag; stop using the client `>= 0.5` cutoff (`src/_astro/src/game/crop-plan.ts:151-160`).
- Link stone survey/tolerance to the harvest lot so dockage can be attributed to stones (`src/_astro/src/components/game/field-pass-planner.tsx:55-102`; `src/_astro/src/game/lot-quality.ts:144-147`).
- Publish lime age in seasons and `nextUsefulInSeasons`, keeping the existing stale/status fields (`src/_astro/src/components/game/lime-card.tsx:51-89`).
- Add a ceiling-vs-management split to the recap (`src/_astro/src/game/season-recap.ts:503-544`) using published factors rather than a client share.
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`) and publish field/machine display names so raw ids never surface.

## Accessibility

- Keyboard path: Field desk → Soil quality → class card → lime or crop plan → confirm; dialog focus and restore are in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Class, compaction and lime status use text + icon, not colour alone; the ceiling band reads "yield ceiling 86 percent of potential"; stale chip says "lime stale" in text (`lime-card.tsx:288-290` already does).
- Dockage percent to one decimal, test weight names its unit, lime age in seasons, tabular figures.
- Reduced motion: compaction gauge snaps; the harvest grade card has no confetti (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: ceiling band, dockage and lime age one per line; crop plan becomes stacked field cards; 44 px lime buttons — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the lime order open; scan disabled buttons, the new gauge and table headers.
- Add glossary entries for Soil class, Yield ceiling, Compaction, Stone risk and Stale lime — none exist today (`src/_astro/src/game/glossary.ts:44-79,498-545`).

## Player mental model and learnability

- **Prerequisites:** soils differ in quality and machines can press soil.
- **Likely misconception:** more inputs erase a poor soil class. The class card shows the ceiling and the recap splits inherent from management effects.
- **First success:** placing a demanding crop on the high-class field and seeing the ceiling-adjusted yield hold up.
- **Teaching order:** class → ceiling → compaction → stones → lime → harvest grade → recap.
- **Safe practice:** Practice mode; lime previewed and a wet pass rescheduled before it runs.

## Usability risks

- **Ceiling blamed on management** - prevention: recap separates the two with labels; recovery: soil report shows class and history. Today no split exists.
- **Compaction invisible until yield drops** - prevention: meter rises on the pass and warning precedes it; recovery: field history names the wet pass. Today only a chip exists (`crop-plan.ts:151-160`).
- **Lime applied too late** - prevention: stale chip and pH arrow; recovery: response returns after a fresh application.
- **Trust risk: grade/dockage look arbitrary** - prevention: harvest card itemizes stones, moisture and test weight with engine labels (`lot-quality.ts:119-147` provides the facts); recovery: the receipt and journal keep them.
- **Missing test-weight band read as zero** - prevention: "test weight band not published for this crop" beside the grade; recovery: show what was recorded.
- **Disabled lime with no reason** - prevention: keep the verb with the reason written out — the current card already does this (`lime-card.tsx:301-310`); recovery: keep age and pH arrow visible.

## Emotional experience and pacing

- **Before:** respect for the ground — this field has limits.
- **During:** judgement choosing crop and work window.
- **After:** satisfaction when a plan matches the class, or fair frustration when a wet pass cost yield.
- **Peak and ending:** the harvest grade card showing a clean sample from a well-matched plan; the ending is the recap split. Remove the feeling that soil quality is random: every effect is named.

## Juice and feedback moments

- **Lime response returns** (level 2): pH arrow turns up and chip flips to fresh; reduced motion: final arrow/chip; sound: soft spreader pass, opt-in.
- **Compaction rises** (level 2): meter climbs to its settled value and the wet-pass badge appears; reduced motion: final meter; sound: one low thud, opt-in.
- **Harvest grade posts** (level 3, earned): grade stamp lands and dockage counts down from test weight to net; reduced motion: final stamp; sound: short grain pour, opt-in.
- Soil-reading surfaces stay at level 1 (`src/_astro/src/game/juice.ts:4-16`); no motion over the crop plan table.

## Open questions

- Should the class ceiling be a percent, a band, or a comparison with the best field on the farm?
- Does stone risk belong on the soil card or on the machine before a harvest pass?
- How many seasons of lime history should the player see?
- Can a ceiling band be shown honestly before the engine publishes one?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Class and implied ceiling are visible before a crop is planned.
- [ ] Crop plan expected yield reflects the class ceiling.
- [ ] A wet pass visibly raises compaction and the drag is attributed.
- [ ] Stone dockage appears in the harvest grade card and journal.
- [ ] Stale lime is tracked with age and effect, and a lime order restores response.
- [ ] Unpublished class/grade/band shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears; fields and machines are named.
- [ ] Ceiling is a labelled percent band, dockage a one-decimal percent, lime age in seasons.
- [ ] Lime order shows product, rate, cost and expected pH before Confirm and ends in a receipt.
- [ ] At 360 px cards stack with no overflow, buttons are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: stale lime loses pH response, a fresh application restores it and the recap splits ceiling from management.

## Core dependencies (out of scope)

- Soil class yield multipliers, compaction uplift, stone damage/dockage and lime stale status are engine systems; the UI displays them.
- Harvest grade, test weight and dockage settlement remain engine authority.
- Crop yield settlement remains engine authority.
- The client `>= 0.5` compaction tone (`src/_astro/src/game/crop-plan.ts:151-160`) is presentation only and must not become a published threshold.
