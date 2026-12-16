# Alfalfa - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/14-alfalfa.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - alfalfa can be seeded, mown, raked, baled, stored and sold, and the Equipment desk already shows a curing windrow with moisture, quality, rain hits and a bale-window estimate, but there is no stand card with age and cuts, no cut planner, no follower preview, and the crop catalog labels the perennial stand "Annual".

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/14-alfalfa.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 239 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each cut lot is graded independently and the stand visibly regrows | gap holds | gap: AL-2 and Gate 3 (supported for bounds; partial for stand-age accounting) - the stand card renders no stand age, cut index or forage stage, so a cut cannot be shown as a regrowing cycle with an independent grade per lot, and the stand-age factor is applied twice at harvest. [assertion: Error: expect(locator).toBeVisible() failed] |
| Bale moisture is shown against the safe band before storage | gap holds | gap: the bale decision lacks its bands - the 22% severe/combustion threshold is never shown and there is no bale-specific card on the Crops desk; the catalog publishes 14-16% ideal, 15-18% safe and 22% severe while the gauge targets 18%. [assertion: Error: expect(locator).toBeVisible() failed] |
| A sample or wet lot earns less at processor, feed mill and coop alike | gap holds | gap: Gate 8 (supported) consumes the same grade and moisture truth in the engine, but the buyer gate has no alfalfa grade rows (US No. 1/No. 2/sample), moisture discount or identity-preserved programme, so no outlet comparison exists. [assertion: Error: expect(locator).toBeVisible() failed] |
| Stand age, thinning and missed cuts survive the year boundary | gap holds | gap: AL-1/AL-3 and Gate 5 (supported, the central multi-year test) - stand age is engine-persisted but no stand summary survives on screen, no thinning or missed-cut carry line exists, and the late-seeding penalty compares a run day to a Jan-based day. [assertion: Error: expect(locator).toBeVisible() failed] |
| Terminate-and-rotate is charged once and passes the rotation credit exactly once | gap holds | gap: Gate 4 (supported for the follower rotation credit; partial for stand decline) - the follower preview is absent: the rotation hint reduces the +2% quality credit to a generic legume note, the ledger is not published, and AL-4 means cutting pressure never thins the stand. [assertion: Error: expect(locator).toBeVisible() failed] |
| Bale moisture is bounded, unit-labelled, defaults to 15% and cannot pass storage above… | gap holds | gap: there is no bale-moisture input on the desk; the target is engine-owned (forage.ts), and storage is not blocked above the 22% severe band. [assertion: Error: expect(locator).toBeVisible() failed] |
| The bale dialog closes on Escape and returns focus to the bale card with the draft… | gap holds | gap: the action dialog does return focus on Escape, but there is no bale dialog or bale card with a moisture draft to keep. [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing moisture reading blocks storage and reads "unavailable", never 0 | gap holds | gap: no bale card reads moisture at all, so a missing reading can neither block storage nor say "unavailable". [assertion: Error: expect(locator).toBeVisible() failed] |
| The cut receipt shows tonnes, grade and moisture before the next cut is offered | gap holds | gap: the harvest dialog is a generic tool form - no cut receipt with tonnes, grade and moisture exists. [assertion: Error: expect(locator).toBeVisible() failed] |
| The hay store at 360 px has no horizontal overflow and no serious or critical axe… | gap holds | gap: there is no hay-store card or dialog with bale lots, heating risk and days stored to render. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: stand id, stand age, cuts this year, GDD per cut toward 1,000, soil pH, cutting work orders, hay lots with moisture, follower field and opening NAV.
- Name the trigger: seeding before Aug 10 or after Sep 10, a skipped or late cut, rain on the windrow, baling above 22%, repeated cutting pressure, or a forage buyer rejection.
- Feel the first effect: establishment factor, stand-age factor, cut quality, bale moisture, inventory and work-order state.
- Watch it compound: stand thinning, forage-quality loss, rain damage, combustion hazard and grade decay, with stand age falling toward the 0.65 floor.
- See it spread: the +2% rotation quality to the follower field, wet bales heating in shared hay storage, sample lots at every buyer.
- Find it again after the year boundary: stand age, thinning, missed cuts, rotation legacy and receivables - the central multi-year test.
- Act on the first warning: stand age, winterkill, cut window, rain forecast and bale moisture, each with the enabling tool.
- Recover at a real cost: re-seed, re-cut, re-condition bales, divert, or terminate and rotate.
- Face the buyer: alfalfa forage grades and bale moisture consumed by processor, feed mill and coop alike.
- Reconcile: seed, lime, cutting, baling, freight, sale, receivable, liability and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stand header: age, cuts of four windows, GDD per cut, pH, last cut quality, winterkill | partial | partial | no | Stand age, age factor, cuts expected, cut index and forage stage are projected `observe-views.ts:3400-3420` and unread by `field-stand-card.tsx:424-619`; the catalog card says "Annual" `crop-desk.tsx:442-445` |
| Cut planner: window open/close, expected quality and tonnage, rain forecast, crew | partial | partial | no | Windrow cut-window line `equipment-desk.tsx:2563-2575`; no GDD-to-next-cut or tonnage planner; `flowerCutting` is cut-flowers only `field-stand-card.tsx:573-593` |
| Windrow and rain card | yes | yes | no | `equipment-desk.tsx:2578-2650`: status, rain hits, rain-risk days, moisture, quality, cure advice, bale-window estimate, rake and bale buttons |
| Bale card: moisture against 14-16% target, 15-18% safe, 22% severe | partial | partial | no | Moisture gauge with the windrow safe max `equipment-desk.tsx:2606-2625`; catalog bands `grain-handling.json:204-223`; the 22% severe band and a target input are absent |
| Hay store: lots, grade, moisture, heating risk, days stored | partial | partial | no | Forage guidance at 18% `lot-quality.ts:882-921`; heating flag `lot-quality.ts:530-535`; days held `lot-quality.ts:487-497`; no bale-specific card |
| Follower preview: +2% rotation quality and rotation pressure | partial | partial | no | Rotation hint says only "legume N credit possible" `crop-plan.ts:528-530`; the timeline admits the legume ledger is not published `crop-desk.tsx:2023-2027`; credit is engine logic `crop-quality.ts:645-670` |
| Buyer gate: processor, feed mill, coop, same grade and moisture truth | partial | partial | no | `sell_forage` curated with product, quantity, crop and lot `action-catalog.ts:1315-1319`, `action-fields.ts:901-906`; generic gate `sale-estimate.ts:188-299`; identity-preserved programme `specialty-contracts.ts:973-999` is not surfaced |
| Recovery: re-seed, re-cut, re-condition, divert, terminate and rotate | partial | partial | no | Mow/rake/bale `action-catalog.ts:279-312`; terminate `action-catalog.ts:270-277`; dispose `action-catalog.ts:822-826`; no re-condition verb |
| Persistence: stand age, thinning, missed cuts, rotation legacy, receivables | partial | partial | no | Crop history timeline `crop-desk.tsx:1917-2031`; stand age is engine-persisted but no stand summary survives on screen |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; bale-window line is marked "(est.)" `equipment-desk.tsx:2620-2626` |
| Settlement: seed, lime, cutting, baling, freight, sale, receivable, NAV | partial | partial | partial | Settlement board `market-depth.tsx:468-618`; NAV in Finance `finance-desk.tsx:984` |

## Gaps

- The stand is invisible as an asset. Stand age, age factor, cuts expected, cut index and forage stage are all in the field observation (`observe-views.ts:3400-3420`), yet the stand card renders none of them (`field-stand-card.tsx:424-619`). The multi-year test the prompt calls central has no screen.
- The crop catalog mislabels the stand: `CropCard` prints "Annual" whenever `standLifeYears` is absent (`crop-desk.tsx:442-445`), and `alfalfa.json` has no `stand_life_years`, so a perennial forage reads as an annual.
- There is no cut planner: no GDD to the next cut, no expected quality or tonnage, no four-window calendar. The only cut count on screen is the flower-only `flowerCutting` block (`field-stand-card.tsx:573-593`).
- The bale decision lacks its bands. The windrow gauge targets the 18% safe max (`equipment-desk.tsx:2606-2625`), while the catalog publishes 14-16% ideal, 15-18% safe and 22% severe (`grain-handling.json:204-223`); the 22% combustion threshold is never shown, and the bale moisture target is engine-owned (`forage.ts:83-97`), not a player input.
- The hay store does not name the hazard: the passport flags heating (`lot-quality.ts:530-535`) but no card says wet bales can combust or blocks stacking above the severe band.
- The follower preview is absent. The rotation hint reduces the +2% quality credit to a generic legume note (`crop-plan.ts:528-530`), and the timeline states the legume ledger is not published (`crop-desk.tsx:2023-2027`).
- The buyer gate has no alfalfa grade rows: US No. 1/No. 2/sample, moisture discount and the identity-preserved programme (`specialty-contracts.ts:973-999`) never appear; `sell_forage` is a generic product/quantity form (`action-fields.ts:901-906`).
- There is no re-condition or divert action in the curated catalog, so a wet bale has no guided recovery path.

## Proposed UX

- **Entry:** Crops desk -> Alfalfa group -> stand card -> a stand panel with Stand, Cut and Hay store cards. The Equipment windrow card stays where it is and links back to the stand.
- **Stand card:** "Alfalfa stand · age 3 yr", a four-window cut calendar with the taken cuts filled, GDD to the next cut, the stand-age factor as a band with the 0.65 floor marked, winterkill risk, soil pH, last cut quality, and a "Terminate & rotate" action that previews the follower credit.
- **Cut planner:** one `WorkWindowStrip` per harvest month, the window open/close text, expected quality and tonnage, the rain forecast, cutter and crew availability, and a Mow action that opens the forage work order prefilled.
- **Windrow card:** keep the existing moisture, quality, rain hits and bale-window estimate; add rain damage to date and a Rake action beside Bale.
- **Bale card:** moisture against 14-16% target, the 15-18% safe band and the 22% severe line; above 22% the storage action is blocked with "wet bales heat and can combust", and Re-condition or Divert stay enabled with their costs.
- **Hay store:** lots with grade, moisture, heating risk and days stored; a re-condition action with cost and the honest note that it cannot restore lost grade.
- **Follower preview:** "+2% rotation quality to the next crop (applied at its harvest, not cash)" plus any rotation pressure passed on, labelled as a projection.
- **Buyer gate:** processor, feed mill and coop rows with grade and moisture gates in text while disabled, the moisture discount, the identity-preserved contract row with its certificate gates, and a fallback.
- **Primary flow:** seed in late summer -> take the first cut -> dry the windrow -> bale under 18% -> store without heating -> sell graded hay -> decide whether to keep or rotate the stand.
- **Empty state:** "No alfalfa yet. Seed a stand in late summer; it will pay for several years if you keep it healthy."

## Data and server needs

- Render `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex` and `forageStage` from `observe-views.ts:3400-3420` (already typed in `observe.ts:1108-1113`) in a stand card.
- Publish the cut-window calendar and GDD to the next cut per harvest month from the catalog (`alfalfa.json` harvest months) and the stand GDD.
- Add the follower rotation credit line from `refinedRotationQualityFactor` (`crop-quality.ts:645-670`) to the field-history projection (`field-history.ts:12-16` currently carries crop, year and yield only).
- Project bale moisture bands (ideal, safe, severe) and the heating/combustion hazard onto the storage lot (`protocol.ts:1441-1481`, `observation.ts:447-485`).
- Surface the alfalfa grade and the identity-preserved programme gates in the sale gate (`specialty-contracts.ts:973-999`), or return them from `sell_forage` details.
- Add a re-condition/divert path to the curated catalog if the engine supports one; otherwise keep it Manual-only and say so.
- Fix the "Annual" fallback (`crop-desk.tsx:442-445`) to say "Not published" rather than assert an annual, and add `stand_life_years` to the catalog if the stand is perennial.

## Accessibility

- Keyboard path: stand list -> stand card -> cut -> windrow -> bale -> sell.
- Moisture is always a percent with the safe band in text, never colour alone; the chip reads "Bale moisture 24 percent, severe band above 22".
- Tonnes, dollars and days use tabular figures with units; the stand-age chart has a text summary.
- The bale moisture input is a 44 px target; the stand calendar exposes "2 of 4 cuts taken" as text.
- The bale dialog closes on Escape and returns focus to the bale card with the draft intact.
- At 360 px the stand card, hay store and buyer gate fit without horizontal overflow; reduced motion for the stand-age chart; no flashing on a rain warning; axe is serious/critical clean in the hay-store dialog.

## Player mental model and learnability

- **Prerequisites:** alfalfa is a perennial cut several times a year; hay must be dry to store; a stand thins with age.
- **Likely misconception:** "a cut removes the stand." The stand card must show regrowth after a legitimate cut, so cutting reads as a cycle, not a harvest that ends the field.
- **First success:** one dry bale that sells at a good grade.
- **Teaching order:** seeding window -> first cut -> drying and rain -> bale moisture -> stand age -> rotation and termination.
- **Safe practice:** a practice stand; a cut is reversible only in preview, but the stand persists so the lesson is cheap.

## Usability risks

- **A wet bale is stored as if dry** - prevention: the bale card blocks storage above the severe band and names the heating hazard; recovery: re-condition or divert.
- **Stand decline is invisible until it is sudden** - prevention: the stand card always shows age and the age-factor band; recovery: terminate and rotate with the credit shown.
- **A rain-damaged lot is assumed to recover with drying** - prevention: the lot keeps its rain-damage grade; recovery: sell at the true grade or divert.
- **The rotation credit is read as guaranteed** - prevention: the follower preview labels it applied at the next crop, not cash; recovery: the follower's own card shows the result.
- **The bale dialog traps the player above the moisture band** - prevention: Escape closes it with a discard guard and focus returns to the bale card; recovery: the draft keeps the entered target.
- **A missing moisture reading reads as dry** - prevention: the chip shows "moisture unavailable" and blocks storage, never 0%; recovery: re-test or divert with the reason on the receipt.

## Emotional experience and pacing

- **Before:** patience and a long view - this is a multi-year relationship.
- **During:** weather-watching urgency at each cut; a quiet rhythm in the barn.
- **After:** satisfaction in a dry, high-grade bale; resignation when the stand ages out.
- **Peak and ending:** the best cut of the year is the peak; terminating the stand is the ending. Remove the feeling that the stand failed overnight.

## Juice and feedback moments

- **Cut begins** (level 2): the cutter sweeps the field and the stand card swaps to regrowth; reduced motion: static stage change; sound: a low mower hum, opt-in.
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
- [ ] Bale moisture is bounded, unit-labelled, defaulted and cannot pass storage above the severe band.
- [ ] The bale dialog closes on Escape and returns focus to the bale card with the draft intact.
- [ ] A missing moisture reading blocks storage and reads "unavailable", never 0.
- [ ] The cut receipt shows tonnes, grade and moisture before the next cut is offered.
- [ ] The hay store at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Stand-age, establishment and forage-quality models are engine calibration; the UI displays them.
- Bale moisture and heating risk are engine rules; the bale moisture target is engine-owned today (`forage.ts:83-97`).
- Buyer grades and contract terms are catalog truth; settlement is engine settlement.
- The catalog does not publish `stand_life_years` for alfalfa; adding it is catalog work.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
