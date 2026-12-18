# Cover mix - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/15-cover-mix.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with one real strength and a large hole. The current dashboard does show a cover-mix service credit (`coverMixCredit` rendered on the field-pass planner) and a companion ribbon that surfaces intercrop/graze actions, and it honestly hides the raw seedbank behind an advisory band. But there is no cover card with biomass, GDD, a termination deadline or seed-set risk, no bounded day-picker termination, no follower preview, and the no-sale rule exists only as error copy when a sale is attempted. The notable new finding is that `terminate_crop`, not `terminate_intercrop`, is the curated verb — so the one action that decides the whole crop's value is a generic field action.

## What the prompt asks for

- Baseline: field id, intercrop id, the 70/16/7 lb/ac rye/clover/radish populations, biomass and GDD toward 750 at 0/25 °C, seedbed state, follower field, service-credit watermark and opening NAV.
- Trigger: seeding before Sep 1 or after Oct 5, never terminating, terminating after seed set, grazing before biomass exists, removing residue or trying to sell the mix.
- First effect: intercrop state, biomass, residue, weed seedbank, soil nitrogen and work order.
- Compound: lost nitrogen credit, rye seed set, weed pressure, a delayed follower planting and lost service credit.
- Spread: weed escape through the seedbank into the follower field, lost nitrogen/quality into the next crop and shared labour/equipment contention.
- Persistence: an unterminated stand, seedbank, residue, lost credit and watermarks after the year boundary.
- First-warning surfaces: biomass, termination deadline, seed-set risk and frost with the enabling tool before the window closes.
- Recovery at a real cost: late termination, mowing, grazing, residue management or re-seed.
- No-sale rule: no price, no lot, no donation cash — only the service credit, nitrogen credit, +2% quality and -0.05 weed pressure, posted once.
- A bounded day-picker termination defaulted to today and clamped to the open window, with credit and seed-set risk recomputed as the day moves; herd and species chosen by name, not id.
- Watermarked once-per-field-year credit, an estimate label until posting, a receipt stage, and a 360 px stacked card with 44 px targets.

## Current UX support

Legend: yes = named surface; partial = generic gauge/action/copy; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover card: species mix, biomass, GDD out of 750, deadline, frost, seed-set | no | partial | no | Generic stage/GDD chips `src/_astro/src/game/crop-plan.ts:117,168-172`; no cover card |
| Companion/intercrop surface on the field | partial | partial | no | `companionFields` and `CompanionRibbon` `src/_astro/src/components/game/field-desk.tsx:446-477` |
| Service credit projected with a field-year watermark | partial | partial | no | `coverMixCredit` `src/_astro/src/game/field-ops-plan.ts:183-213`; rendered as a line `src/_astro/src/components/game/field-pass-planner.tsx:186-188,223`; no watermark |
| Termination with a bounded day picker and live credit/seed-set effect | no | partial | no | Curated `terminate` uses `terminate_crop` `src/_astro/src/game/action-catalog.ts:274-278`; no cover day picker |
| Seed-set risk and termination deadline visible before the window closes | no | no | no | No deadline field; window primitive unused outside Perennials `src/_astro/src/components/game/perennial-desk.tsx:480` |
| Weed seedbank and trend | partial | partial | no | Seedbank shown only as a stage band/advisory `src/_astro/src/game/crop-plan.ts:334`, `src/_astro/src/game/pest-plan.ts:1499,1522`, `src/_astro/src/components/game/pest-desk.tsx:1298-1299` |
| Follower preview: +38 lb/ac N, +2% quality, -0.05 weed | no | no | no | No follower effect projection in the frontend |
| Grazing gated by herd and biomass, named herd not id | partial | partial | no | Ribbon matches `graze_cover` `field-desk.tsx:470`; no biomass gate or picker |
| No-sale rule with no price or Sell button | no | partial | no | Only refusal copy exists `src/_astro/src/game/language.ts:770,778`; a sale can still be attempted |
| Recovery: late termination, mow, re-seed | partial | yes | no | Generic `terminate_crop` `action-catalog.ts:274`; `mow-forage` `:283` handles a cover mix |
| Estimate label until posting and a receipt stage | partial | partial | no | Service credit has no estimate label; settled receipt `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| Year-boundary persistence of seedbank and unterminated stand | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no carry line |
| Settlement: seed, labour, credit and NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; no credit posting line |

## Gaps

- There is no cover card. Biomass, GDD toward 750, seeded day, termination deadline, frost risk and seed-set flag have no surface; only generic chips (`crop-plan.ts:117,168-172`) and the companion ribbon (`field-desk.tsx:461-477`).
- Termination is a generic field action (`action-catalog.ts:274-278` uses `terminate_crop`), not a cover-specific day-picker. The credit and seed-set consequence cannot be recomputed as the day moves, which is the prompt's core interaction.
- The service credit is shown but not framed: `coverMixCredit` (`field-ops-plan.ts:191-213`) produces a cents value rendered as a flat line (`field-pass-planner.tsx:186-188`) with no "projected — posts at termination" label, no dotted underline and no once-per-field-year watermark.
- The no-sale rule is only a refusal string (`language.ts:770,778`); there is no no-sale panel, so a student must trigger an error to learn the crop has no buyer.
- The seedbank is honestly hidden (`crop-plan.ts:334`, `pest-plan.ts:1522`), but that also means the prompt's rising-seedbank consequence and the -0.05 follower effect have no visible home.
- No follower preview exists; the +38 lb/ac N, +2% quality and -0.05 weed pressure are nowhere in the frontend.
- Grazing is matched by regex (`field-desk.tsx:470`) with no biomass gate, named herd picker or denial reason.
- Termination and interseeding tool names would leak on a player surface if opened through the generic tool fallback: the action catalog covers `terminate_crop` but not `terminate_intercrop`/`plant_intercrop` (`action-catalog.ts:2693-2695` marks uncovered tools).
- A `kg`- or `lb`-denominated companion byproduct can be misrouted by `saleFamily` (`grain-sale-wizard.tsx:21-40`) despite the no-sale intent.

## Proposed UX

- **Entry:** Fields desk cover card via `CompanionRibbon` (`field-desk.tsx:461`) and the field-pass planner's credit line (`field-pass-planner.tsx:186`); keep the no-sale rule on the card rather than in an error.
- **Cover header:** species mix (rye/clover/radish by name), biomass in lb/ac against the grazing gate, GDD out of 750, seeded day, a `WorkWindowStrip` for the termination deadline (`work-window-strip.tsx:15`) with text-first copy, frost risk and a seed-set flag.
- **Service card:** the existing `serviceCreditCents` (`field-ops-plan.ts:202`) labelled "projected — posts at termination" with a dotted underline until the watermark stamps, and a "once per field-year" note.
- **Terminate dialog:** a bounded day picker defaulted to today and clamped to the open window; as the day moves, recompute the projected credit and seed-set risk beside it; confirm shows seed and labour cost, cash before → after, and the follower effect at risk. Keep tool names in the title only.
- **Follower preview:** +38 lb/ac N, +2% quality and -0.05 weed pressure as a stacked list with units, each marked at-risk or earned.
- **No-sale panel:** "This crop is not sold. Its value is the soil service credit and the next crop." — no price, no Sell button; the follower preview shows where the value lands.
- **Graze control:** keep its place when disabled with "needs a herd and biomass" and the gate value beside it; offer Mow instead. Herds are named with head count, never ids.
- **Receipt:** credit earned or reduced, seed-set yes/no, seedbank delta and follower effects with "Do another" (`action-dialog.tsx:1043,1129`).
- **Empty state:** "No cover yet. Interseed between Sep 1 and Oct 5; terminate before the rye sets seed."

## Data and server needs

- Publish a cover view with biomass, GDD, seeded day, termination deadline, seed-set flag and frost risk on the field observation; none exists today.
- Publish the follower effects (+N, +quality, -weed pressure) and mark which are at risk.
- Add a field-year watermark/posted flag to `coverMixCredit` (`field-ops-plan.ts:191-213`) so the UI can distinguish projected from posted.
- Curate `terminate_intercrop`, `plant_intercrop` and `graze_cover_crop` as named actions with bounded day/herd inputs so no tool name leaks through the generic fallback (`action-catalog.ts:2693-2695`).
- Publish a seedbank trend band with its seed-set contribution; keep the raw value hidden as the engine intends (`pest-plan.ts:1522`).
- Redaction/privacy: none of these are operator secrets; the service credit is the player's own posting.

## Accessibility

- Keyboard path: field list → cover card → action → confirm, with the day picker following the service card in focus order.
- Biomass, GDD, pounds of nitrogen, seedbank and credit carry units and tabular figures; seed-set risk is icon plus text, never colour alone (`global.css:216`).
- Accessible names match visible words: "Cover mix — terminate" and a seed-set flag whose name carries its text, not just an icon.
- At 360 px the cover card stacks header, service card and follower preview in one column with no horizontal overflow; the biomass bar and deadline chip stay 44 px tall.
- Reduced motion freezes the biomass bar with no flashing on a frost warning; sound is opt-in (`ui-state.ts:85`); axe is serious/critical clean with the termination dialog open.

## Player mental model and learnability

- **Prerequisites:** a cover crop feeds the soil and suppresses weeds; it must be terminated before it competes with the next crop.
- **Likely misconception:** "a cover crop is a free field." The card must show seed, labour and termination cost, and that an unterminated cover delays the cash crop.
- **First success:** terminating at the right biomass and seeing the follower preview gain nitrogen and a quality credit.
- **Teaching order:** interseed → biomass → terminate → seedbank → follower effects → grazing.
- **Safe practice:** a practice field; the seedbank consequence is shown in preview before timing is confirmed.

## Usability risks

- **The player hunts for a Sell button** - prevention: the no-sale panel explains the service credit and removes any price display; recovery: the follower preview shows where value actually lands.
- **Seed set is discovered too late** - prevention: the termination deadline and heading indicator are always visible; recovery: terminate late with the seedbank cost shown.
- **Grazing is expected to pay cash** - prevention: the graze action shows the biomass gate and credit effect, not a price; recovery: the denial names the requirement.
- **The projected credit reads as settled** - prevention: mark it "projected — posts at termination" until the watermark stamps; recovery: the receipt repeats the posted figure.
- **Graze is disabled with no visible reason** - prevention: keep the control in place with "needs a herd and biomass" in text; recovery: the denial names the missing herd or shortfall and offers Mow.

## Emotional experience and pacing

- **Before:** a stewardship mood — doing right by the land.
- **During:** quiet attention to biomass and the calendar.
- **After:** satisfaction at a clean termination and a richer follower field; regret at a seed-set mistake.
- **Peak and ending:** the termination pass is the peak; the follower preview is the ending. Remove the feeling that the work was pointless because nothing was sold.

## Juice and feedback moments

- **Canopy closes over the rows** (level 2): the cover card greens up as biomass crosses the threshold; reduced motion: static biomass bar; sound: none.
- **Termination pass** (level 2): residue settles and the seedbank chip updates; reduced motion: static state; sound: a soft rustle, opt-in (`ui-state.ts:85`).
- **Service credit posts** (level 3, earned): the credit lands on the season summary with nitrogen and quality lines; reduced motion: final summary; sound: one warm chime, opt-in. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Should the seedbank be a number, or only a weed-pressure band on the follower field, given the raw value is deliberately hidden today?
- Is grazing a legitimate strategy or a trap that always loses credit, and how is that taught without a price?
- How strong should the delayed-planting penalty feel before it becomes frustrating rather than instructive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] No screen offers a sale price or Sell action for cover mix.
- [ ] The termination deadline and seed-set risk are visible before the window closes.
- [ ] The follower preview shows the N, quality and weed effects at stake.
- [ ] The service credit posts once per field-year and never as buyer cash.
- [ ] An unterminated stand and the seedbank survive the year boundary.
- [ ] The termination day is bounded to the window, unit-labelled and defaulted to today; biomass, GDD and credit show units and a basis.
- [ ] The projected credit is labelled an estimate until it posts, and the receipt shows the posted value and seedbank delta.
- [ ] At 360 px the cover card and follower preview have no horizontal overflow, and axe is clean with the termination dialog open.

## Core dependencies (out of scope)

- Biomass, seedbank and service-credit models are engine calibration (`src/farmbench/engine/intercropping.ts`); the UI only displays published values.
- The grazing biomass gate and termination rules are engine truth.
- The no-sale guard for a null-price crop is catalog and engine truth (`src/farmbench/engine/market-sale-paths.ts`); the UI never invents a buyer.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
