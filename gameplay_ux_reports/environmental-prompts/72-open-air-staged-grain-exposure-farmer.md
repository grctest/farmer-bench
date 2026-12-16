# Open-air staged-grain exposure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/72-open-air-staged-grain-exposure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine already prices open-air exposure with the uncovered (x1.5) and vermin (x1.4) multipliers and wet-bin spoilage at Night, and the dashboard has haul, store, dry and settle flows with capacity and dockage; but staged grain has no board, no cover state, no staged-at clock, and its Night loss posts silently.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/72-open-air-staged-grain-exposure-farmer.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 265 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The staging board shows cover state, moisture and hours for every staged lot before the… | gap holds | gap: there is no staging board - the bin strip shows crop and moisture only, with no cover state or hours staged per lot; OAS-01: cover and vermin are hard-wired multipliers, not persisted stage state, and OAS-05: the staged branch always prices a full day regardless of hours staged [assertion: Error: expect(locator).toBeVisible() failed] |
| Exposure is labelled an estimate that names its multipliers, and the Night post… | gap holds | gap: no exposure estimate with named multipliers exists, and the Night post has no itemised bushel loss or grade change for staged lots - the wet-holding spoilage notice is a bare number; OAS-02: a rain night and a dry night are identical, and OAS-04: the readout's spoilage estimate disagrees with the Night writer (about 11x too high for staged lots) [assertion: Error: expect(locator).toBeVisible() failed] |
| A damp lot's wet-bin clock is visible on intake and in the bin, with the drying action… | gap holds | gap: there is no wet-bin clock on intake or in the bin, and no drying action tied to clearing it; OAS-03: the staged branch returns before the wet-bin branch, so a freshly harvested 18-20% lot in the yard is priced at about 0.21%/day instead of about 2.4%/day of wet-bin exposure [assertion: Error: expect(locator).toBeVisible() failed] |
| The Night shrink is posted once per lot and the lot is regraded, not merely described | gap holds | gap: a lot carries a holding-window badge and wet hours, but no settled Night shrink line and no post-shrink regrade is shown; the Night writer itself does mutate quantity, value and grade and posts one realized loss (stage 4), but no player surface shows it and OAS-04 says the readout does not reproduce it [assertion: Error: expect(locator).toBeVisible() failed] |
| Where cover state is not tracked by the engine, the board says so and offers hauling as… | gap holds | gap: no staging board exists, so cover state is neither tracked nor honestly declared, and no hauling action is offered as protection; OAS-01: the engine persists no cover or vermin state and offers no covering or baiting path for staged lots [assertion: Error: expect(locator).toBeVisible() failed] |
| A sale of a downgraded lot shows the grade, dockage and price in one receipt | gap holds | gap: the guided sale is an estimate ticket with no settled receipt, and no downgraded-lot grade is carried into it [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or lot id appears on the staging board; lots and bins are… | gap holds | gap: there is no staging board or picker; bin chips print raw lot and structure ids in mono; OAS-04: staged lots are omitted from the storage view entirely, so they cannot even be listed [assertion: Error: expect(locator).toBeVisible() failed] |
| Bushels are bounded by the lot and the bin with the clamp reason at the input, and… | gap holds | gap: no bushels input is offered while there are no saleable lots, so it has no bounds, no clamp reason and no unit chip; OAS-06: whole-bushel rounding zeroes the staged loss below about 239 bu, so a bounded small-lot haul has nothing observable to protect [assertion: Error: expect(locator).toBeVisible() failed] |
| The haul preview shows bin fill after, haul hours and the wet clock before Confirm, and… | gap holds | gap: no haul preview exists with bin fill after, haul hours or the wet clock, and no receipt repeats them; OAS-05: without a staged-hours clock the preview cannot price the exposure a delay adds [assertion: Error: expect(locator).toBeVisible() failed] |
| Tonight's exposure is labelled an estimate with its multipliers; the Night post is… | gap holds | gap: there is no tonight's-exposure line, no multiplier names and no separate settled Night post; cover is not modelled at all; OAS-01: the multipliers are fixed constants, and OAS-02: no weather enters the staged loss [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the board has no horizontal overflow, row actions are 44 px, and axe is clean… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-72-o-5e286--with-the-haul-dialog-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-72-o-5e286--with-the-haul-dialog-open-/error-context.md) |
| A test names the behaviour: an uncovered staged lot posts an itemised Night loss once,… | gap holds | gap: no staging or intake flow exists to post a Night loss, regrade the lot or start a wet-bin clock; the Night writer does apply 0.001 x uncovered 1.5 x vermin 1.4 and regrades the lot (stage 4), but OAS-03 leaves the wet-bin clock out of the staged branch [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `At 360 px the board has no horizontal overflow, row actions are 44 px, and axe is clean…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe violation with the haul dialog open at 360 px: `scrollable-region-focusable: Scrollable region must have keyboard access` (from `axeClean` at ../support/probes.ts:240).
<!-- test-run-evidence:end -->

## What the prompt asks for

- A staging board listing every lot on the yard with bushels, moisture, hours in the open, cover state, vermin flag and tonight's exposure estimate.
- A Night post that itemises bushels lost per lot with the multipliers that applied and the grade change - a real loss, not a warning.
- A wet-bin clock on intake and in the bin, with the spoilage rate per hour and the drying action that clears it.
- A queue decision: haul first, dry first, or leave staged, each with a comparable cost.
- Haul, dry, move, sell and Night-alert actions with lot and bin pickers, unit-chipped inputs and clamp reasons.
- Honest cover handling: where cover is not tracked, say so and never show a faux "covered" badge.
- An in-dialog receipt for haul or drying, and a preview of bin fill, haul hours and the wet clock above Confirm.
- A season summary of shrink against haul cost.
- Accessibility: stacked cards at 360 px, icon plus word for cover and vermin, tabular units, reduced motion, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Staging board with lots, hours, cover, vermin | no | no | partial | Staged grain has no structure, and the storage slice drops any lot without one (`observe-views-slices.ts:163-170`); the agent can still read all lots through `get_inventory`. |
| Night loss itemised per staged lot | partial | partial | partial | `grainNightShrinkLoss` prices staged lots (`drying.ts:666-676`, `market-system.ts:656-683`) but no notice names them; only `WET_HOLDING_LIMIT` (`market-system.ts:544-552`), `SILO_HEATING` (`705-712`) and a bare-number `WET_HOLDING_SPOILAGE` (`868-880`) exist. |
| Wet-bin clock on intake and bin | partial | partial | partial | Wet hours and limit appear in the storage hints and risk table (`storage-desk.tsx:241-317,810-875`), but no intake card shows the clock, rate or drying path. |
| Haul to a bin with capacity and hours | partial | partial | yes | The Haul & settle wizard quotes a sale (`haul-settle-wizard.tsx:1-120`; `haul-plan.ts:50-95`); `store_grain` is lot plus structure only (`action-fields.ts:373`; `action-catalog.ts:744-749`). |
| Dry a lot with capacity, fuel and moisture out | partial | partial | yes | `dry-grain` exposes only target moisture (`action-catalog.ts:830-836`; `action-fields.ts:726-732`); the engine has the dryer preview (`drying.ts:470-500`). |
| Move a lot between locations | no | partial | yes | `manage_storage` action `move` exists in the form's action list (`action-fields.ts:180-193`) with lot and structure fields (`715-733`). |
| Sell a downgraded lot with grade, dockage, price | partial | partial | yes | The haul wizard shows a ticket estimate (`haul-plan.ts:55-95`) and the lot passport flags grade risk (`lot-quality.ts:766-770`); the elevator dockage preview exists in the observation (`observe-views-slices.ts:318-370`). |
| Cover or tarp action | no | no | no | No cover state is persisted for staged lots; the multipliers are engine constants (`drying.ts:514-518`). |
| Season summary: shrink versus haul cost | no | no | no | The recap has no storage section (`season-recap.ts:347-450`). |
| No raw ids or tool names | partial | partial | no | Lot ids head the tables (`storage-desk.tsx:845-850`), the structure detail prints `Enabling tool` (`storage-desk.tsx:445`), and the journal prints `enablingTool` verbatim (`journal-panel.tsx:690-720`). |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The staging board has no data source: staged lots are filtered out of the storage slice (`observe-views-slices.ts:163-170`), so the Harvest desk cannot list what is on the yard.
- No staged-at timestamp or cover/vermin state is persisted on the lot, so "hours in the open" and the cover column cannot be shown honestly; the multipliers are constants applied inside the Night pass (`drying.ts:514-518,666-676`).
- The Night shrink for staged grain is silent: it changes quantity and posts a storage debit, but no per-lot notice names the bushels, the multipliers or the grade change; the one wet-holding notice is a bare number (`market-system.ts:868-880`).
- The storage desk shows structures and binned lots only; a damp staged lot neither appears nor warns before it is binned.
- Haul is a sale wizard, not a staging haul: there is no lot/bin picker with free bushels, no haul-hours estimate and no wet-clock preview (`haul-settle-wizard.tsx:40-120`).
- Drying exposes one target-moisture field, so capacity, fuel, hours and moisture out are invisible before the batch (`action-fields.ts:726-732`).
- Cover is a genuine engine gap; the UI must say `cover not tracked` rather than infer "covered" from the absence of a flag.
- No season reconciliation of Night shrink against haul and drying cost.

## Proposed UX

- **Staging board** on the Harvest desk, one row per yard lot: `Lot A · Corn · 900 bu · 15.8% · 2 days in the open · cover not tracked · vermin seen` with `Tonight (est.): -3.5 bu · uncovered x1.5 · vermin x1.4` and a rain marker on the row when rain is forecast; the estimate is an outline number, the settled post replaces it at Night.
- **Night alert** in the inbox, one line per lot: `Lot A: 900 bu staged uncovered lost 3.5 bu to exposure. Grade No. 2 -> No. 3.` linking back to the lot.
- **Bin intake card** on the Storage desk: `Bin 2 · 1,200 bu free`, `Wet-bin clock 18 h · spoilage 0.1%/h`, `Dry this lot: 6 h, 42 gal fuel -> 14.2%`, and the dryer queue.
- **Haul dialog**: lot picker (crop, bu, moisture, hours staged), bin picker that keeps full bins listed and disabled with `240 bu free - this lot needs 900`, a bushels stepper clamped by both with the clamp reason at the input, and a preview block `900 bu · 1.6 h haul · Bin 2 to 87% · wet-bin clock starts on arrival` above Confirm.
- **Receipt in the dialog**: lot, bin, bushels moved, bin fill after, haul hours, wet clock started or cleared, then `Haul another lot`.
- **Dry batch block**: batch size bounded by dryer capacity, fuel, hours, moisture in -> out, where the lot goes after.
- **Sale preview** for a staged or downgraded lot: grade, moisture dockage, price per bu and net, with the hold option beside it.
- **Season summary**: `Night shrink 120 bu ($1,440)` beside `Hauling + drying $980` with the sentence `Hauling one day earlier would have saved about 60 bu`.
- **Empty state**: `Nothing is staged. Grain appears here when a haul is waiting or a bin is full.`

## Data and server needs

- Staged lots in the storage slice, with a staged-at day and a persisted cover state (`observe-views-slices.ts:163-170`; `storage-state.ts:40-120` has no staged timestamp).
- A cover/tarp tool and the cover multiplier read from lot state instead of a constant (`drying.ts:509-518`).
- A per-lot Night notice for open-air and wet-bin loss with bushels, multipliers and grade change (`market-system.ts:656-683,868-880`).
- Bin free capacity and the wet-bin spoilage rate in the client form context (`tools/registry/storage.ts:1698-1740`).
- Dryer capacity, fuel rate and the moisture in/out preview in the dry form (`drying.ts:470-500`).
- Season counters for shrink bushels and haul/drying cost.

## Accessibility

- Keyboard: staging row -> Haul -> lot -> bin -> bushels stepper -> Review -> Confirm; Escape closes and focus returns to the same row; the table is arrow-key navigable.
- Cover and vermin are icon plus word, never colour alone; moisture bands are labelled.
- Units: bu, %, hours, $; tabular figures throughout the board.
- 360 px: the table collapses to stacked lot cards (crop and bushels; moisture, hours, cover, vermin; tonight's estimate) with no horizontal overflow; row actions are 44 px.
- Reduced motion: Night loss numbers snap; the board never reorders animatedly.
- Plain language once for "wet-bin spoilage", "shrink" and "staged".

## Player mental model and learnability

- **Prerequisites:** harvested grain can spoil, and bins are limited.
- **Likely misconception:** "Grain is safe once it is out of the field." Staged grain is exposed to rain and vermin and damp grain spoils in the bin; the board shows the hours and the clocks.
- **First success:** hauling a staged lot before the rain and seeing zero loss on the Night post.
- **Teaching order:** stage -> hours -> exposure -> Night loss -> wet clock -> drying -> bin space.
- **Safe practice:** practice mode with a small lot and a light rain night; the loss is bounded and the sale shows the grade.

## Usability risks

- **The staged lot is forgotten behind a busy field** - prevention: a persistent board with hours and a rain marker; recovery: the Night alert names the lot and the loss.
- **The multiplier icons are read as a forecast** - prevention: label the row an estimate and name the multipliers in words; recovery: the Night alert posts the settled loss.
- **Trust risk: "no cover flag" is read as covered** - prevention: say `cover not tracked` and never render a cover badge; recovery: hauling is offered as the protective action.
- **A full bin is disabled with no reason** - prevention: keep it listed with free bushels and the shortfall; recovery: the journal records the refusal.
- **A damp lot is binned and forgotten** - prevention: the wet clock sits on the intake card and the bin card with the drying option; recovery: the Night itemisation.

## Emotional experience and pacing

- **Before:** harvest momentum and a nagging worry about the pile on the yard.
- **During:** brisk triage - which lot first, which bin, dry or haul.
- **After:** the calm of a covered harvest, or an honest, itemised sting when the weather won.
- **Peak and ending:** the peak is beating the rain with a clean haul; the ending is the sale receipt that closes the season's shrink. Remove panic sirens and hidden decay.

## Juice and feedback moments

- **Haul completes before the rain** (level 2): the staging row empties into the bin card and the rain marker rolls past; reduced motion: rows snap; sound: a short truck rumble, opt-in.
- **Night loss posts** (level 2): the lot's bushel count drops to the settled value with a reason tag; reduced motion: final number; sound: one muted low tone, opt-in.
- **Lot leaves the yard** (level 1): the row fades with its final grade stamp; reduced motion: instant removal; sound: none.

## Open questions

- Is the staging board better as a table or as a yard map with piles?
- How many hours staged before players feel it - should the clock be louder?
- Should cover be a tarp action, a shed, or both, once the engine tracks it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The staging board shows cover state, moisture and hours for every staged lot before the Night pass.
- [ ] Exposure is labelled an estimate that names its multipliers, and the Night post itemises the settled bushels and grade change.
- [ ] A damp lot's wet-bin clock is visible on intake and in the bin, with the drying action that clears it.
- [ ] The Night shrink is posted once per lot and the lot is regraded, not merely described.
- [ ] Where cover is not tracked, the board says so and offers hauling instead of a faux cover badge.
- [ ] A sale of a downgraded lot shows grade, dockage and price in one receipt.
- [ ] No raw tool name, JSON or lot id appears as the player's handle; lots and bins are pickers.
- [ ] Bushels are bounded by the lot and the bin with the clamp reason at the input, and every number is unit-labelled.
- [ ] The haul preview shows bin fill after, haul hours and the wet clock before Confirm, and the receipt repeats them.
- [ ] At 360 px the board has no horizontal overflow, row actions are 44 px, and axe is clean with the haul dialog open.
- [ ] A test names the behaviour: an uncovered staged lot posts an itemised Night loss once, the lot is regraded, and a damp lot starts its wet-bin clock on intake.

## Core dependencies (out of scope)

- The uncovered and vermin multipliers, the wet-bin spoilage rate per hour and the Night shrink formula are engine calibration (`drying.ts:509-604`); the UI displays them.
- Staged-lot cover state and a covering tool do not exist yet; the UX can show them only after the engine persists them.
- A staged-at timestamp and Night settlement regrading are engine authority.
- Where the multipliers are not applied at runtime, the UI must show an honest estimate that says which factors the engine actually priced.
