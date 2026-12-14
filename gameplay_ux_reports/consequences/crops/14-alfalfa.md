# Alfalfa - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/14-alfalfa.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - alfalfa can be seeded, cut, baled, stored and sold through the generic Crop desk, forage tooling and equipment desk, and the engine already models establishment, stand age with a 0.65 floor, per-cut forage quality, wet-bale heating and the +2% rotation credit to a follower, but the dashboard has no stand card with age and cuts, no cut planner or rain-on-windrow card, no bale-moisture decision at baling, no follower preview, and it labels the perennial stand "Annual" in the crop catalog.

## What the prompt asks for

- The baseline: stand id, stand age, cuts this year, GDD per cut toward 1,000 at the 5/30 °C base, soil pH, cutting work orders, hay lots with moisture, follower field and opening NAV.
- A named trigger: seeding before Aug 10 or after Sep 10, a skipped or late cut, rain on the windrow, baling above 22%, repeated cutting pressure, or a forage buyer rejection.
- The first effect: establishment factor, stand-age factor, cut quality, bale moisture, inventory and work-order state.
- Compounding: stand thinning, forage-quality loss, rain damage, combustion hazard and grade decay, with stand age falling toward the 0.65 floor.
- Spread: the +2% rotation quality to the follower field, wet bales heating in shared hay storage, sample lots at every buyer.
- Persistence after the year boundary: stand age, thinning, missed cuts, rotation legacy and receivables - the central multi-year test.
- A first warning for stand age, winterkill, cut window, rain forecast and bale moisture, each with the enabling tool.
- Recovery at a real cost: re-seed, re-cut, re-condition bales, divert, or terminate and rotate.
- Buyer truth: alfalfa forage grades and bale moisture consumed by processor, feed mill and coop alike.
- Reconciliation of seed, lime, cutting, baling, freight, sale, receivable, liability and NAV exactly once.
- Warnings for the closing seeding window, winterkill, the cut window, rain on the windrow, a bale above 22%, hay-store heating and a pending refusal; never hide stand decline, a sample lot, a heating hazard, or that re-conditioning cannot restore full value.
- Moisture always as percent with the safe band in text; tonnes, dollars and days tabular.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stand header: age, cuts, GDD per cut, pH, last cut quality, winterkill risk | partial | partial | partial | Field cards show stage, GDD% and soil water (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`), and the Crop inputs card has a pH gauge (`crop-desk.tsx:387-400`). The engine projects `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex` and `forageStage` (`src/farmbench/engine/observe.ts:1013-1026`) but no frontend module reads them. |
| Cut planner: window, expected quality and tonnage, rain forecast, crew and cutter | partial | partial | no | `harvest_field` is the only cut entry (`src/_astro/src/game/action-catalog.ts:139-146`); the weather card shows the forecast separately (`src/_astro/src/components/game/field-stand-card.tsx:133-154`). No window, tonnage or cutter availability is shown. |
| Windrow and rain card | no | no | no | No windrow state or rain-damage line exists in the client; the engine keeps rain damage in the cut quality (`src/farmbench/engine/crop-quality.ts:598-620`). |
| Bale card: moisture against 14-16% target, 15-18% safe band, severe near 22% | partial | partial | no | Baled forage lots show moisture, quality, heating and combustion risk (`src/_astro/src/components/game/equipment-desk.tsx:1488-1520`; `src/_elysia/app/src/protocol.ts:1138-1153`), and storage guidance uses an 18% forage safe band (`src/_astro/src/game/lot-quality.ts:757-796`). The 22% severe baling gate (`src/farmbench/engine/forage.ts:157-159`) is not named at baling. |
| Hay store: lots, grade, moisture, heating risk, days stored | partial | partial | no | Equipment desk lists forage lots with moisture, quality, heating, combustion and unsaleable badges (`equipment-desk.tsx:1488-1520`); `ForageLotView` has no days-stored field (`protocol.ts:1138-1153`). |
| Follower preview: the +2% rotation quality | partial | partial | no | The engine grants a 1.02 quality factor to a successor after soybean, alfalfa or cover mix (`crop-quality.ts:633-637`, `:665-669`). The field card only prints "legume N credit possible" (`crop-plan.ts:216-247`) - a different credit, with no follower preview. |
| Buyer gate: processor, feed mill, coop, with grade and moisture consumed alike | partial | partial | no | `sell_forage` is in the catalog (`action-catalog.ts:880-887`), but no quote, grade or per-buyer comparison is shown for forage. |
| Re-condition bales at a cost, without restoring grade | no | yes | no | The engine's `manage_forage` tool handles mow/rake/bale/test/cover (`src/farmbench/tools/registry-work-order-forage.ts:38-60`), and Manual's tool browser reaches it; the frontend catalog has no forage-management entry (`action-catalog.ts:44-947`). |
| Multi-year stand persistence across the year boundary | partial | partial | no | Engine stand age and life are projected (`observe.ts:1013-1026`) and the three-year alfalfa rotation interval is enforced (`crop-quality.ts:1644-1653`), but the UI shows none of it; the crop card even prints "Annual" because the catalog JSON has no `stand_life_years` (`crop-desk.tsx:244-247`; `src/farmbench/catalog/data/crops/alfalfa.json`). |
| Terminate and rotate with the credit passed once | partial | partial | no | `terminate_crop` is in the catalog (`action-catalog.ts:149-155`); the rotation credit is not shown or confirmed.
| Warnings: seeding window, winterkill, cut window, rain, bale >22%, heating, refusal | partial | partial | no | Alerts appear as loss text (`crop-plan.ts:365-389`); bale booking alerts exist in the engine (`src/farmbench/engine/observe-alerts.ts:2706-2724`). No stand or bale warning card. |
| Estimates labelled apart from settled values | partial | partial | no | The stand forecast is labelled "(estimate …)" (`field-stand-card.tsx:145-153`); forage quality and moisture carry no estimate marker. |
| Alfalfa empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the alfalfa copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- The stand is engine-only: `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex` and `forageStage` (`observe.ts:1013-1026`) have no client consumer, so the multi-year test the prompt calls central is invisible.
- The catalog card says "Annual" for a perennial: `CropCard` prints `Annual` when `standLifeYears` is missing (`crop-desk.tsx:244-247`), and alfalfa's catalog JSON has no such field - a direct contradiction of the perennial stand.
- No cut planner or windrow card: the cut window (months 5, 6, 8, 9 in the catalog), rain damage (`crop-quality.ts:598-620`) and cutter availability are not surfaced.
- Bale moisture has no decision point: the 22% severe gate (`forage.ts:157-159`) is not shown at baling, and `manage_forage` is absent from the Guided catalog (`action-catalog.ts:44-947`), so a wet bale cannot be re-conditioned or diverted from the Guided Farm.
- The hay store lacks days stored and the combustion percentage: `ForageLotView` has heating and combustion risk but no days (`protocol.ts:1138-1153`).
- The follower credit is not previewed: the +2% factor (`crop-quality.ts:665-669`) never appears, and the existing "legume N credit possible" note (`crop-plan.ts:238-246`) names a different credit.
- No per-buyer forage grade comparison, and no buyer refusal state that keeps the lot selected.
- Alfalfa is not part of the Perennial desk: its block patterns include `perennial|stand` (`perennial-plan.ts:53-54`) but the desk's rows come only from `context.fields`' `perennialBlock` or crop ids matched by `BLOCKISH` (`perennial-desk.tsx:77-105`, `:20-22`), which does not include alfalfa.
- No stand-age, winterkill, bale-heating or forage terms in the glossary (`glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).

## Proposed UX

- **Alfalfa stand card** on the Crop desk: stand id, age and the 0.65 floor as a band, cuts this year out of four windows, GDD this cut against 1,000 at the 5/30 base, pH, last cut quality, winterkill risk and the remaining stand years.
- **Cut planner:** the current window with open/close days, expected quality and tonnage, rain forecast on the windrow, cutter and crew availability, and one "Cut now" action; a late cut shows the quality penalty before confirming.
- **Windrow card:** drying progress, rain caught, rain-damage grade effect and a Rake/Ted action with cost.
- **Bale card:** moisture against the 14-16% target, the 15-18% safe band and the 22% severe line; above the severe line the primary action becomes Re-condition or Divert, and storage is blocked.
- **Hay store:** lots with grade, moisture, heating risk, combustion risk, days stored and a Re-condition action with cost; a heating lot shows the shared-store warning.
- **Follower preview:** "Next crop on this field: +2% rotation quality from alfalfa" labelled as applied at the next crop, not cash.
- **Terminate and rotate dialog:** the credit and the three-year interval shown before confirming, with a one-line summary card after.
- **Primary flow:** Crops desk → alfalfa stand card → cut planner → bale card → hay store → sale → journal.

## Data and server needs

- Type `TurnContext.fields` (`protocol.ts:1199`) with standAgeYears, standAgeFactor, expectedCutsPerYear, standLifeYears, cutIndex, forageStage, winterkill risk and pH.
- Add `daysStored` and the grade to `ForageLotView` (`protocol.ts:1138-1153`).
- Expose the follower rotation credit as a structured preview from `refinedRotationQualityFactor` (`crop-quality.ts:639-675`).
- Add `manage_forage` to the frontend catalog (`src/farmbench/tools/registry-work-order-forage.ts:38-60`).
- Surface the cut window from the catalog harvest months (`src/farmbench/catalog/data/crops/alfalfa.json`) on the stand card.
- Add a forage sale comparison to the sales desk projection (`src/_astro/src/game/desk-views.ts:5-12`).

## Accessibility

- Keyboard path: farm map field group (`farm-board.tsx:181-234`) → alfalfa stand card → cut planner → bale card → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Moisture is always percent with the safe band in text, never colour alone.
- Tonnes, dollars and days use tabular figures with units.
- Reduced motion for the stand-age chart; no flashing on a rain warning.
- Plain copy for winterkill, windrow and heating risk, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** alfalfa is a perennial cut several times a year; hay must be dry to store; a stand thins with age.
- **Likely misconception:** "a cut removes the stand." The stand card must show regrowth after a legitimate cut, so the player sees cutting as a cycle, not a harvest that ends the field.
- **First success:** one dry bale that sells at a good grade.
- **Teaching order:** seeding window → first cut → drying and rain → bale moisture → stand age → rotation and termination.
- **Safe practice:** Practice stand; a cut is reversible only in preview, but the stand persists so the lesson is cheap.

## Usability risks

- **A wet bale is stored as if dry** - prevention: the bale card blocks storage above the severe band and names the heating hazard; recovery: re-condition or divert.
- **Stand decline is invisible until it is sudden** - prevention: the stand card always shows age and the stand-age factor band; recovery: terminate and rotate with the credit shown.
- **A rain-damaged lot is assumed to recover with drying** - prevention: the lot keeps its rain-damage grade; recovery: sell at the true grade or divert.
- **The rotation credit is read as guaranteed** - prevention: the follower preview labels it as applied at the next crop, not cash; recovery: the follower's own card shows the result.

## Emotional experience and pacing

- **Before:** patience and a long view - this is a multi-year relationship.
- **During:** weather-watching urgency at each cut; quiet rhythm in the barn.
- **After:** satisfaction in a dry, high-grade bale; resignation when the stand ages out.
- **Peak and ending:** the best cut of the year is the peak; terminating the stand is the ending. Remove the feeling that the stand failed overnight.

## Juice and feedback moments

- **Cut begins** (level 2): the cutter sweeps the field and the stand card swaps to regrowth; reduced motion: static stage change; sound: a low mower hum, opt-in.
- **Bale moisture reads dry** (level 1): the moisture chip lands in the safe band; reduced motion: static chip; sound: none.
- **Wet-bale warning** (level 2): the hay-store card warms and names the hazard; reduced motion: static amber card; sound: one low note, opt-in.
- **Stand terminated and rotated** (level 3): the follower field receives the +2% credit on a summary card; reduced motion: static summary; sound: quiet, no fanfare.

## Open questions

- How visible should stand age be - a number, a band, or only the agronomist's advice?
- Should a wet bale ever actually combust, or is the hazard warning enough for students?
- How many cuts should a stand survive before the player is nudged to rotate?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each cut lot is graded independently and the stand visibly regrows.
- [ ] Bale moisture is shown against the safe band before storage.
- [ ] A sample or wet lot earns less at processor, feed mill and coop alike.
- [ ] Stand age, thinning and missed cuts survive the year boundary.
- [ ] Terminate-and-rotate is charged once and passes the rotation credit exactly once.

## Core dependencies (out of scope)

- Stand-age, establishment and forage-quality models are engine calibration (`src/farmbench/engine/crop-quality.ts:571-620`); the UI displays them.
- Bale moisture and heating risk are engine rules (`src/farmbench/engine/forage.ts:157-159`, `:798`).
- Buyer grades and contract terms are catalog truth; settlement is engine settlement.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The stand is engine-only: `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex` and `forageStage` (`observe.ts:1013-1026`) have no client consumer, so the multi-year test the prompt calls central is invisible.
  - The catalog card says "Annual" for a perennial: `CropCard` prints `Annual` when `standLifeYears` is missing (`crop-desk.tsx:244-247`), and alfalfa's catalog JSON has no such field - a direct contradiction of the perennial stand.
  - No cut planner or windrow card: the cut window (months 5, 6, 8, 9 in the catalog), rain damage (`crop-quality.ts:598-620`) and cutter availability are not surfaced.
  - Bale moisture has no decision point: the 22% severe gate (`forage.ts:157-159`) is not shown at baling, and `manage_forage` is absent from the Guided catalog (`action-catalog.ts:44-947`), so a wet bale cannot be re-conditioned or diverted from the Guided Farm.
  - The hay store lacks days stored and the combustion percentage: `ForageLotView` has heating and combustion risk but no days (`protocol.ts:1138-1153`).
  - The follower credit is not previewed: the +2% factor (`crop-quality.ts:665-669`) never appears, and the existing "legume N credit possible" note (`crop-plan.ts:238-246`) names a different credit.
  - No per-buyer forage grade comparison, and no buyer refusal state that keeps the lot selected.
  - Alfalfa is not part of the Perennial desk: its block patterns include `perennial|stand` (`perennial-plan.ts:53-54`) but the desk's rows come only from `context.fields`' `perennialBlock` or crop ids matched by `BLOCKISH` (`perennial-desk.tsx:77-105`, `:20-22`), which does not include alfalfa.
  - No stand-age, winterkill, bale-heating or forage terms in the glossary (`glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
