# Alfalfa - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/14-alfalfa.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and split. The current dashboard has a genuine forage flow — curated mow/rake/bale/sell actions, a windrow card with the engine's moisture band and rain risk, a bale lot with combustion risk, and plain copy warning that wet bales can self-heat and combust. What it does not have is the perennial stand the prompt is about: stand age, winterkill, the 0.65 floor, the +2% follower credit and the multi-year carry are absent. The notable new finding is that the server already publishes a rich windrow view (`safeMoistureMinPct`, `rainRiskDays`, `cureAdvice`) while the equipment desk renders only moisture and curing days — the stand-level story is missing at both ends.

## What the prompt asks for

- Stand baseline: stand id, age, cuts this year, GDD per cut toward 1,000 at 5/30 °C, soil pH, cutting work orders, hay lots with moisture, follower field and opening NAV.
- Trigger: seeding before Aug 10 or after Sep 10, a skipped or late cut, rain on the windrow, baling above 22%, repeated cutting pressure or a forage buyer rejection.
- First effect: establishment factor, stand-age factor, cut quality, bale moisture, inventory and work-order state.
- Compound: stand thinning, forage-quality loss, rain damage, combustion hazard and grade decay toward the 0.65 stand-age floor.
- Spread: the +2% rotation quality to the follower field, wet bales heating in shared hay storage and sample lots at every buyer.
- Persistence after the year boundary: stand age, thinning, missed cuts, rotation legacy and receivables — the central multi-year test.
- First-warning surfaces: stand age, winterkill, cut window, rain forecast and bale moisture, each with the enabling tool.
- Recovery at a real cost: re-seed, re-cut, re-condition bales, divert or terminate and rotate, with residual damage kept.
- Buyer parity: alfalfa forage grades and bale moisture consumed alike by processor, feed mill and coop.
- Bounded, unit-labelled controls: bale moisture default 15% capped at the 22% severe band, cut date window picker with the rain forecast beside it.
- An accessible hay store: no 360 px overflow, 44 px bale controls, "moisture unavailable" rather than 0%, and Escape with focus return and draft intact.

## Current UX support

Legend: yes = named surface; partial = generic gauge/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stand header: id, age, cuts this year, GDD per cut, soil pH | no | partial | no | No stand-age surface; generic stage/GDD `src/_astro/src/game/crop-plan.ts:117,168-172` |
| Cutting planner with window and rain forecast | partial | partial | no | Forage windrow fields `src/_elysia/app/src/sessions/observation.ts:4324-4342`; desk shows moisture/curing `src/_astro/src/components/game/equipment-desk.tsx:2768-2788` |
| Curated mow / rake / bale / sell actions | yes | yes | no | `src/_astro/src/game/action-catalog.ts:283,295,306,1319`; fields `src/_astro/src/game/action-fields.ts:328,433` |
| Bale moisture against the 14–16% target and 22% severe band | partial | partial | no | Forage guidance `src/_astro/src/game/lot-quality.ts:893-924`; windrow band projected `observation.ts:4335-4337` but not fully rendered |
| Wet-bale heating / combustion warning | yes | partial | no | `lot-quality.ts:903,908`; `src/_astro/src/game/language.ts:603,1024`; combustion risk `observation.ts:4311` |
| Hay store: lots, grade, moisture, heating, days stored | partial | partial | no | Forage lots `src/_astro/src/components/game/equipment-desk.tsx:2853-2865`; lot keys `observation.ts:4301-4313` |
| Re-condition / divert / sell recovery | partial | yes | no | `sell_forage` `action-catalog.ts:1319`; `collect_waste` `:830`; no re-condition verb |
| Stand age, winterkill and 0.65 floor | no | no | no | No stand-age field anywhere in frontend or projection; alfalfa appears only as a legume token `src/_astro/src/game/crop-plan.ts:473` |
| +2% rotation credit to the follower field | no | no | no | `rotationHint` generic `src/_astro/src/game/crop-plan.ts:516`; legume set `:473` has no follower credit line |
| Rain-damage grade retained after drying | partial | partial | no | `rainHits` projected `observation.ts:4330`; grade decay engine-side |
| Year-boundary stand persistence | no | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no stand-age carry |
| Sale gate: processor / feed mill / coop moisture gates | partial | partial | no | `sell_forage` curated `action-catalog.ts:1319`; engine owns grade |
| Estimates labelled vs settled grade | partial | partial | no | Cure advice is engine copy `observation.ts:4338`; settled receipt `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| Settlement: seed, lime, cut, bale, freight, cash, NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |

## Gaps

- There is no stand object in the UI. Stand age, cuts-this-year, GDD per cut, soil pH, winterkill and the 0.65 floor have no card and no projected field — alfalfa exists only as a forage crop token (`crop-plan.ts:473`) and a curated work order (`action-catalog.ts:283-314`). The multi-year test the prompt calls central cannot be represented.
- The +2% follower credit is absent: `rotationHint` (`crop-plan.ts:516`) names only a generic previous crop, and nothing computes a legume credit line in the frontend.
- The windrow card under-renders the projection. The server publishes `safeMoistureMinPct`/`safeMoistureMaxPct`, `moistureBandReason`, `cureAdvice`, `daysToBaleWindow` and `rainRiskDays` (`observation.ts:4334-4341`), but the equipment desk shows only `moisturePct` and `daysCuring` (`equipment-desk.tsx:2768-2788`). The rain risk the prompt wants beside the cut date is therefore invisible.
- Bale moisture has no bounded input with default 15 and the 22% severe cap; `bale-forage` is a fixed-arg action (`action-catalog.ts:306-314`) and `action-fields.ts` has no bale-moisture control, only generic forage fields (`:328`).
- Missing moisture is omitted rather than stated: the hay lot list renders moisture only when present (`storage-desk.tsx:532-534`, `equipment-desk.tsx:2853-2865`), so a blank can read as dry.
- Re-conditioning is not a verb; the recovery path is sell or dispose, which cannot show "partial recovery with residual damage".
- The dialog's Escape/draft-guard behaviour exists generically (`action-dialog.tsx:264`) but is not tied to a bale card with a retained target, so the prompt's specific recovery guarantee is unproven.
- `saleFamily` routes by unit (`grain-sale-wizard.tsx:21-40`) and a `kg` forage lot can be mislabelled; the forage sale is separate (`settlement-preview.ts:436`).

## Proposed UX

- **Entry:** Crops desk → Alfalfa stand card, plus Equipment desk forage windrows and hay lots; reuse the existing desks (`office-dialog.tsx:86,122`) and curated forage actions (`action-catalog.ts:283-314`) rather than adding a desk.
- **Stand card:** stand id, age, cuts this year out of four windows, GDD per cut, soil pH, last cut quality and winterkill risk. Show the stand-age factor as a band with its 0.65 floor and the follower-field credit of +2% as an applied-at-next-crop note, not cash.
- **Cut planner:** window open/close, expected quality and tonnage, rain forecast from `rainRiskDays` (`observation.ts:4340`), crew and cutter availability; a `WorkWindowStrip` (`work-window-strip.tsx:15`) with text-first copy.
- **Windrow card:** render the full published band — safe moisture min/max, reason, cure advice and days to bale window (`observation.ts:4334-4341`) — not just moisture and curing days. A rain-hit chip names the grade effect.
- **Bale dialog:** bale moisture bounded 10–22%, default 15, with the 14–16% target and 15–18% safe band in text; round cost, cash before → after and the combustion warning before confirm. Escape closes with a discard guard and returns focus with the draft intact (`action-dialog.tsx:264`).
- **Hay store:** lots, grade, moisture, heating/combustion risk, days stored and a "moisture unavailable — blocks storage" state, never 0%.
- **Recovery:** re-condition, divert and terminate-and-rotate each charged once, with residual rain damage kept on the lot and the follower credit posted once.
- **Buyer gate:** processor, feed mill and coop rows with the same grade and moisture truth; a disabled row names the failing gate in text.
- **Empty state:** "No alfalfa yet. Seed a stand in late summer; it will pay for several years if you keep it healthy."

## Data and server needs

- Publish a stand view with age, cuts, GDD per cut, soil pH, establishment/stand-age factors and winterkill risk; none exists today.
- Publish the follower-field +2% quality credit and where it applies, so the preview can label it as applied next crop.
- Render the already-published windrow fields (`observation.ts:4324-4342`) on the equipment desk, especially the safe band, cure advice and rain-risk days.
- Add a bounded bale-moisture argument to the curated `bale-forage` definition (`action-catalog.ts:306-314`, `action-fields.ts:328`) and a re-condition verb.
- Publish an explicit `moisture: unavailable` state on the forage lot so storage can be blocked with a reason.
- Fix `saleFamily` to route forage before a `kg` unit (`grain-sale-wizard.tsx:21-40`).
- Redaction/privacy: buyer quotes are the player's own; no shared hay-storage data from other farms is exposed.

## Accessibility

- Keyboard path: stand list → stand card → cut → bale → sell; the moisture input and bale controls are 44 px targets.
- Moisture is always percent with the safe band in text, never colour alone (`global.css:216`).
- Tonnes, dollars and days use tabular figures with units; the moisture chip's accessible name includes the severe band ("Bale moisture 24 percent, severe band above 22").
- A missing reading reads "moisture unavailable" in the accessible name, not a blank.
- At 360 px the stand card, hay store and buyer gate have no horizontal overflow.
- Reduced motion freezes the stand-age chart with no flashing on a rain warning; sound is opt-in (`ui-state.ts:85`); axe is serious/critical clean in the hay-store dialog, with Escape returning focus and keeping the draft.

## Player mental model and learnability

- **Prerequisites:** alfalfa is a perennial cut several times a year; hay must be dry to store; a stand thins with age.
- **Likely misconception:** "a cut removes the stand." The stand card must show regrowth after a legitimate cut so cutting reads as a cycle, not a harvest that ends the field.
- **First success:** one dry bale that sells at a good grade.
- **Teaching order:** seeding window → first cut → drying and rain → bale moisture → stand age → rotation and termination.
- **Safe practice:** a practice stand; a cut is reversible only in preview, but the stand persists so the lesson is cheap.

## Usability risks

- **A wet bale is stored as if dry** - prevention: block storage above the severe band and name the heating hazard; recovery: re-condition or divert.
- **Stand decline is invisible until it is sudden** - prevention: always show age and the stand-age factor band; recovery: terminate and rotate with the credit shown.
- **A rain-damaged lot is assumed to recover with drying** - prevention: the lot keeps its rain-damage grade; recovery: sell at the true grade or divert.
- **The rotation credit is read as guaranteed cash** - prevention: label it as applied at the next crop, not cash; recovery: the follower's own card shows the result.
- **The bale dialog traps the player above the moisture band** - prevention: Escape closes with a discard guard and focus returns to the bale card; recovery: the draft keeps the entered target.

## Emotional experience and pacing

- **Before:** patience and a long view — this is a multi-year relationship.
- **During:** weather-watching urgency at each cut; quiet rhythm in the barn.
- **After:** satisfaction in a dry, high-grade bale; resignation when the stand ages out.
- **Peak and ending:** the best cut of the year is the peak; terminating the stand is the ending. Remove the feeling that the stand failed overnight — decline is a visible band.

## Juice and feedback moments

- **Cut begins** (level 2): the cutter sweeps the field and the stand card swaps to regrowth; reduced motion: static stage change; sound: a low mower hum, opt-in (`ui-state.ts:85`).
- **Bale moisture reads dry** (level 1): the chip lands in the safe band; reduced motion: static chip; sound: none.
- **Wet-bale warning** (level 2): the hay-store card warms and names the hazard; reduced motion: static amber card; sound: one low note, opt-in. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- How visible should stand age be — a number, a band, or only the agronomist's advice, given there is no stand card today?
- Should a wet bale ever actually combust, or is the warning (`language.ts:1024`) enough for students?
- How many cuts should a stand survive before the player is nudged to rotate, and what teaches that without a year-boundary card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each cut lot is graded independently and the stand visibly regrows.
- [ ] Bale moisture is shown against the safe band before storage.
- [ ] A sample or wet lot earns less at processor, feed mill and coop alike.
- [ ] Stand age, thinning and missed cuts survive the year boundary.
- [ ] Terminate-and-rotate is charged once and passes the rotation credit exactly once.
- [ ] Bale moisture is bounded, unit-labelled, defaults to 15% and cannot pass storage above the severe band.
- [ ] The bale dialog closes on Escape and returns focus with the draft intact.
- [ ] A missing moisture reading blocks storage and reads "unavailable", never 0.
- [ ] The hay store at 360 px has no horizontal overflow and no serious/critical axe violations.

## Core dependencies (out of scope)

- Stand-age, establishment, winterkill and forage-quality models are engine calibration; the UI only displays published values.
- Bale moisture, combustion risk and the 0.65 floor are engine rules (`src/farmbench/engine/forage.ts`; `src/farmbench/engine/crop-quality.ts`).
- Buyer grades, contract terms and settlement are catalog and engine truth; the UI reconciles the ticket, never recomputes it.
- Any value the engine does not publish (notably stand age and the follower credit) keeps an honest unavailable state rather than a UI estimate.
