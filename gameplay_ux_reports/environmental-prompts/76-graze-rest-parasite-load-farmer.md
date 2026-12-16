# Graze rest parasite load - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - paddock parasite load is a real persisted value that rises while grazing, decays toward a floor while resting, and measurably cuts intake and health, and the Pasture board already shows the band, days-to-clean, rest progress and rotation verdict; but the numeric load, the floor, days grazed, a trend, the health effect, a drench preview and a strategy recap have no player-facing surface.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/76-graze-rest-parasite-load-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 248 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The paddock card shows load, days grazed and days rested before allocation | gap holds | gap: the pasture board shows a parasite band word and days to clean with rest days, but no numeric load and no days grazed - the load number is published and never rendered; GRL-03: no graze-day counter exists on the paddock state, and GRL-02: the gain is computed from planned days, not realized intake or head [assertion: Error: expect(locator).toBeVisible() failed] |
| Grazing raises the load and rest lowers it toward a visible floor | gap holds | gap: no load trend or floor line is drawn - the board shows only a band word and a days-to-clean figure, and the 0.01 floor is never written; GRL-01: the nightly rest pass never applies the decay, so the promised floor is unreachable and daysToClean is wrong after the first week [assertion: Error: expect(locator).toBeVisible() failed] |
| The card states honestly whether the load currently affects herd health | gap holds | gap: there is no worm event card and no statement of whether the load has a priced health effect - the intake factor and health penalty are engine-only; the load does reach intake, health, mortality and value (stage 4), but GRL-05 misroutes the realized-loss notice to a predation tool [assertion: Error: expect(locator).toBeVisible() failed] |
| A drench shows efficacy, cost and withdrawal, and a sale inside withdrawal is blocked… | gap holds | gap: withdrawal is surfaced as a clock and a sale gate, but a drench shows no efficacy and no product-level withdrawal preview, and the blocked sale does not name the product with days remaining; GRL-04: the FEC draw is independent of the paddock load, and GRL-06: a drench does not reduce pasture load [assertion: Error: expect(locator).toBeVisible() failed] |
| The recap compares heavy grazing with rest plus drench | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-76-g-c9f01-zing-with-rest-plus-drench-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-76-g-c9f01-zing-with-rest-plus-drench-/error-context.md) |
| Every move, rest and drench ends in a receipt with the settled load, any cost posted… | gap holds | gap: no move, rest or drench receipt shows a settled load and withdrawal end day, and nothing keeps the herd or paddock selected for another pass [assertion: Error: expect(locator).toBeVisible() failed] |
| The drench dialog shows cash before and after, efficacy and the first sale date it… | gap holds | gap: no drench dialog exists on the desk with cash before/after, efficacy or a first-sale-date preview - the Guided form asks for a session id and product only; GRL-04: efficacy is driven by a FEC draw that never reads the load [assertion: Error: expect(locator).toBeVisible() failed] |
| Herd, paddock and product are pickers with readable labels, no raw id is typed, and… | gap holds | gap: the pasture board prints raw paddock and herd ids and has a rest readout, not a bounded rest-days stepper defaulted to the days to the floor; no product picker exists; GRL-03: the days-to-floor default cannot be honest while graze days are unrecorded [assertion: Error: expect(locator).toBeVisible() failed] |
| A herd under withdrawal is a disabled option with its days remaining written out, never… | gap holds | gap: there is no drench herd picker, so a herd in withdrawal cannot appear as a disabled option with its days written out; GRL-04: the drench decision is not tied to the load that harms the herd [assertion: Error: expect(locator).toBeVisible() failed] |
| The Animals desk at 360 px has no horizontal overflow, the drench dialog is axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-76-g-390e6-k-card-with-focus-returned-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-76-g-390e6-k-card-with-focus-returned-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The recap compares heavy grazing with rest plus drench` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `The Animals desk at 360 px has no horizontal overflow, the drench dialog is axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- 1 test: the `Season recap` dialog is never found after `advanceDay(page)` - `getByRole('dialog', { name: 'Season recap' })` times out at 20 s with `element(s) not found`, and the snapshot stays on `Day 1 · Year 1`.
- 1 test: axe serious/critical violation in the open Farm office dialog at 360 px - `color-contrast: Elements must meet minimum color contrast ratio thresholds` received against expected `[]`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Paddock card: load, a 30-day sparkline, days grazed, days rested, the floor line and the herd on it - before any allocation.
- Accumulation and decay as a number and a trend: grazing raises the persisted load, rest lowers it toward a visible floor, and a long rest is honestly bounded.
- Reach health honestly: load must touch intake, condition or health visibly, or the game says plainly that it is tracked without an effect.
- Drench with discipline: efficacy, cost and withdrawal days previewed; a sale respects the withdrawal countdown.
- Rotation map: paddocks shaded by load with a word legend, the planned move, and rest days per paddock.
- Health board: herd condition, fecal egg count when available, drench history and a withdrawal countdown.
- Worm event card: the load's effect on the herd, or an honest "no priced effect yet" note.
- Recap comparing heavy grazing against rest plus drench.
- Accessibility: keyboard path card -> rotation -> move or drench -> confirm, word bands, units, tabular figures, reduced motion, plain words for "parasite load", "rest days", "drench" and "withdrawal".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paddock card with load, floor, days grazed/rested, herd | no | partial | no | The Pasture board shows `Rest n/21 d`, the band and days-to-clean (`animals-desk.tsx:2336-2348`) from `PasturePaddockView` (`protocol.ts:1783-1804`); the numeric `parasiteLoad`, `parasiteLoadFloor` and `basis` are published (`observe-views.ts:580-604,891-899`) but no component renders them |
| Load rises with grazing, decays toward a floor | partial | partial | no | Gain 0.05 per graze day, decay x0.95 per rest day, floor 0.01 (`grazing.ts:112-120,325-328,387`); an occupied paddock holds its load (`grazing.ts:425-466`); the board shows no trend, floor or grazed days |
| Health effect stated honestly | no | partial | no | `parasiteLoadForHerd` derives intake factor `1-0.25*load`, `load*0.3` health/day and FEC target `load*1500` (`livestock-husbandry.ts:999-1032`); realized parasite loss is in a notice (`livestock-tick.ts:903-912,962`); no UI line states any of it |
| Drench with efficacy, cost, withdrawal | no | partial | no | `runDrenchDecision` settles efficacy, resistance, withdrawal ticks and residue-tested products (`herd-work.ts:474-588`); the Guided dialog is the generic action form with only Session and Product (`action-fields.ts:778-780`, catalog `action-catalog.ts:1063-1070`) |
| Withdrawal countdown and sale block | yes | yes | partial | `SaleGateBanner` on the Sell tab (`animals-desk.tsx:2010-2014`, `sale-gate-banner.tsx:38-110`), clocks from `withdrawalClocks` (`herd-plan.ts:407-450,750-780`) |
| Rotation map with load shading, legend, planned move | no | no | no | The Rotation board is a sorted list with badges (`animals-desk.tsx:2241-2387`); no paddock map exists |
| Worm event card, honest about effect | partial | partial | partial | Engine notice `PADDOCK_PARASITE_LOAD` (`livestock-tick.ts:974-985`) lands in the notices tab (`journal-panel.tsx:686-720`); `HERD_ATTRITION` has plain-language copy (`language.ts:285`) but the parasite notice has none |
| Fecal egg count on the health board | no | partial | no | FEC is recorded as a herd diagnostic (`care.ts:273-284`) and derived for the drench form (`herd-work.ts:25-50`); no herd tab or pasture card displays it |
| Recap comparing heavy grazing with rest plus drench | no | no | no | The recap has a Pasture line with acres, paddocks and stocking only (`season-recap.ts:534-545`) |
| Accessibility: word bands, units, sparkline alternative, plain words | partial | partial | no | Band words render (`animals-desk.tsx:2346`), rest has an aria-label (`:2339`); the glossary covers rest, withdrawal and drench resistance (`glossary.ts:173-179,260-265,909-915`) but not parasite load, and no sparkline exists |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The load is published as a 0..1 number with a floor (`observe-views.ts:580-593,891-899`) but the board prints only the band word and days-to-clean (`animals-desk.tsx:2345-2348`); there is no load number, no floor marker and no 30-day trend.
- Days grazed is not published at all: the herd persists only `lastGrazeDay`/`lastGrazeYearIndex` (`herd-state.ts:233-234`) and the paddock readout carries no graze counter (`protocol.ts:1783-1804`).
- The board never says that a paddock with a herd on it holds its load while an empty one sheds it (`grazing.ts:425-466`); the rest progress bar reads as decay even when the herd is standing in the paddock.
- The band is priced from rest days to the floor (`observe-views.ts:911-918`), not from herd health, so a "clean" paddock can coexist with a sick herd and nothing reconciles them.
- The health effect is engine-only: intake factor, health penalty and FEC target are computed at `livestock-husbandry.ts:1027-1029` and surfaced only as a cents loss in a notice (`livestock-tick.ts:903-912,962`).
- The drench dialog cannot preview efficacy, cost or withdrawal: efficacy is settled at completion (`herd-work.ts:508-514,578-582`), and the form asks for a raw session id and product (`action-fields.ts:778-780`).
- The parasite notice points at `manage_livestock action=drench` (`livestock-tick.ts:982`), but the drench action lives on `manage_herd_work` (`tools/registry/herd-work.ts:176`); the notice names a tool that does not carry it.
- FEC has no readout: a tested count and "not tested" are indistinguishable in the herd UI, and the health tab shows withdrawal clocks but not the last FEC day or value (`animals-desk.tsx:1968-1979`).
- There is no planned move on the rotation board: "Next" is a sentence with the most-rested paddock (`animals-desk.tsx:2285-2292`), not a queued plan the player can see and cancel.
- The recap has no parasite strategy comparison, drench spend or withdrawal days (`season-recap.ts:534-545`).
- The glossary explains rest, residual and drench resistance but has no "parasite load" entry (`glossary.ts:260-265,909-915`).

## Proposed UX

- Keep the Pasture board as the home and deepen each paddock row into a **paddock card** instead of adding a new screen: header `North paddock · 12 ac · Herd H-2`, then a load block, then rest, then the actions.
- **Load block:** `Parasite load 0.41 (high) · floor 0.01 · 9 days to clean` with a small horizontal bar whose floor tick is labelled `floor 0.01`, not an unlabelled stub. Under it one honest line from the herd: `Costs ~2.5% intake and 0.12 health/day while the herd is here`, or `Tracked but no health effect while the paddock is empty`.
- **Rest block:** `Rest 8 of 21 days` progress plus `Grazed in: herd H-2, last graze day 88` once days-grazed is published; when occupied, the row reads `Herd on paddock: load holds until the herd moves`.
- **Trend:** a 30-day sparkline is honest only if history exists; the engine keeps no paddock history (`observe-views.ts:1229`), so ship a text trend first - `+0.05 per graze day` / `x0.95 per rest day, to a floor` - and add the sparkline when the server records a bounded history.
- **Rotation lens:** a density toggle on the board - List (default) and Strip - where the Strip is one row of paddock tiles ordered by rest, each tile carrying the band word, days-to-clean and the herd badge; tiles use band words plus shape, never colour alone.
- **Move flow:** paddock card -> Move -> herd picker (head count, condition) -> destination picker (`North paddock · 12 ac · load 0.41 · rested 8 d`) -> preview `New paddock starts at load 0.41; the herd leaves a 0.55-load paddock behind` -> confirm -> receipt.
- **Drench flow:** paddock card or health board -> Drench -> herd picker -> product picker (`White drench · 90% efficacy · 14 days withdrawal · costs $180`) -> preview `Cash $4,200 -> $4,020 · withdrawal clears day 102 · first sale day 102` -> confirm -> receipt with settled efficacy and resistance change.
- **Worm event card:** an inbox entry `H-2 on North paddock: parasite load 0.55. Intake down ~14%. FEC target ~825 epg. Drench or rotate.` with two buttons, not an engine sentence with a tool name.
- **Health board:** add one Parasites block to the health tab with FEC (`not tested` vs `0 epg, tested day 84`), load of the paddock the herd stands in, and drench history with product, day and withdrawal end.
- **Recap:** a Parasites row set: drench spend, withdrawal days, paddocks rested over 21 days, and the heaviest-graze paddock against the best-rested one - settled numbers only, no claimed counterfactual.
- **Empty state:** `No paddocks grazed yet. Load appears once the herd starts grazing.` on the board when every paddock is empty and clean.

## Data and server needs

- Publish days grazed (or the herd's `lastGrazeDay` plus the current graze streak) on `PaddockCleanReadout`; the herd already persists the last graze day (`herd-state.ts:233-234`), the paddock readout does not carry it (`protocol.ts:1783-1804`).
- Publish the herd-side load effects - `intakeFactor`, `healthPenaltyPerDay`, `fecTargetEpg` (`livestock-husbandry.ts:1027-1029`) - in the herd observation so the card quotes the engine instead of recomputing it.
- Publish the last FEC value and day, with an explicit not-tested state, from `parasiteProgramme` (`care.ts:273-284`).
- Add a `manage_herd_work action=drench` dry-run that returns the pre-commit efficacy estimate, cost, withdrawal ticks and first sale day from the same `drenchEfficacy` call (`herd-work.ts:508-514`); today those settle only after the fact.
- Fix the parasite notice to name `manage_herd_work` and the session id rather than `manage_livestock action=drench` (`livestock-tick.ts:982`).
- Optional bounded `parasiteHistory` per paddock (last 30 entries of day/load) in the pasture desk if the sparkline is wanted; without it the UI must not draw a fake trend.
- The recap needs settled parasite lines from the same pasture desk plus `herdWork` drench resistance (`protocol.ts:3893-3904`); no new route is required.

## Accessibility

- Keyboard path: paddock card -> Move or Drench -> pickers -> preview -> confirm -> receipt, with focus returned to the card.
- Load bands are word plus icon (`clean`, `low`, `moderate`, `high`) and the bar has an `aria-label` with the number and the floor; colour is never the only channel.
- Load, days, withdrawal days and cash use tabular figures with units (`0.41 of 1`, `21 d`, `$180`); estimates are marked `estimate` while settled values are not.
- The trend is text-first (`+0.05 per graze day`), so a sparkline, when it exists, has a table alternative and snaps to its last point under reduced motion.
- Rest progress keeps its `aria-label` (`North paddock rest 8 of 21 days`, `animals-desk.tsx:2339`); the occupied state is in text, not only a filled bar.
- The drench dialog reflows to one column at 360 px, keeps 44 px steppers, traps focus, and closes on Escape back to the paddock card.
- Glossary entries for "parasite load", "drench" and "days to clean", written once in plain words and linked from the card.

## Player mental model and learnability

- **Prerequisites:** animals pick up worms while grazing, resting pasture helps, and treated animals cannot be sold for a while.
- **Likely misconception:** that a high load is always immediately harmful, or that resting forever keeps helping - the health-effect line and the floor marker correct both.
- **First success:** moving the herd off a grazed paddock, watching its load decay to the floor over the rest days, then moving back.
- **Teaching order:** load -> band word -> rest days -> floor -> drench -> withdrawal, each introduced on the card that shows it.
- **Safe practice:** Practice mode with two paddocks where moves are reversible and a drench is previewed with its withdrawal before it settles.

## Usability risks

- **A sale is attempted inside withdrawal** - prevention: the Sell tab's gate names the product and the days left (`sale-gate-banner.tsx:61-106`); recovery: the countdown links to the health board.
- **The load is assumed to hurt the herd when it does not** - prevention: the card states the current effect, including "tracked but no effect" on an empty paddock; recovery: the detail names what consumes the load (intake and health per night, `livestock-tick.ts:876-962`).
- **Rest days and graze days are confused** - prevention: two counters with different icons and a "herd on paddock: load holds" line; recovery: the trend line shows the direction.
- **The floor is assumed to be zero** - prevention: the floor is drawn and labelled `0.01`; recovery: days-to-clean is shown beside it.
- **Trust risk: the band is read as measured health** - prevention: label it `from rest days, not a health test`; recovery: the herd health line and FEC sit beside it.
- **A missing FEC is read as zero** - prevention: `not tested` renders distinctly from `0 epg` and shows the last test day; recovery: the drench can proceed on condition, and the board offers the test.

## Emotional experience and pacing

- **Before:** stewardship - a herd to keep healthy and pasture to manage.
- **During:** a planning rhythm of moves and rests, punctuated by one drench decision with a cost and a withdrawal to respect.
- **After:** satisfaction when a rested paddock reads clean, and sober respect for the withdrawal before a sale.
- **Peak and ending:** the peak is a completed rotation with the herd healthy; the ending is the recap. Remove false alarm - no horror effect when the load is only a number.

## Juice and feedback moments

- **Load band steps up** (level 1): the band word and bar change in place with the number; reduced motion: same; sound: none.
- **Paddock reaches the floor** (level 2): the bar settles on the labelled floor tick and the badge reads `rested`; reduced motion: final value; sound: none.
- **Herd moves to a rested paddock** (level 2): the herd badge swaps paddock and the load line resets to graze mode; reduced motion: static badge; sound: soft hooves, opt-in.
- **Withdrawal clears** (level 3, once): the countdown reaches zero and the Sell gate flips to clear; reduced motion: static countdown; sound: one quiet chime, opt-in.

## Open questions

- How many paddocks before the Rotation strip stops being readable - and does the list remain the default beyond that?
- Should the floor vary with weather and season, or stay a hard constant the player can memorize?
- Is the drench decision better taught through a health scare or through the economics of withdrawal?
- Is a 30-day sparkline worth server history, or does the band word plus days-to-clean teach faster?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The paddock card shows load, days grazed and days rested before allocation.
- [ ] Grazing raises the load and rest lowers it toward a visible, labelled floor.
- [ ] The card states honestly whether the load currently affects herd health.
- [ ] A drench shows efficacy, cost and withdrawal, and a sale inside withdrawal is blocked with the countdown.
- [ ] The recap compares heavy grazing with rest plus drench using settled numbers only.
- [ ] Every move, rest and drench ends in a receipt with the settled load, any cost posted and the withdrawal end day; "Do another" keeps the herd or paddock selected.
- [ ] The drench dialog shows cash before and after, efficacy and the first sale date it clears, readable before confirm.
- [ ] Herd, paddock and product are pickers with readable labels; no raw id is typed; rest is shown as a bounded, unit-labelled readout.
- [ ] A herd under withdrawal is a disabled option with its days remaining written out, never a silently missing choice.
- [ ] The Animals desk at 360 px has no horizontal overflow, the drench dialog is axe serious/critical clean, and Escape closes it with focus returned to the paddock card.

## Core dependencies (out of scope)

- Per-graze-day gain, per-rest-day decay, the floor, drench efficacy and withdrawal are engine calibration (`grazing.ts:112-120`, `livestock-husbandry.ts:948-999`); the UI displays them.
- The nightly herd pass owns condition and health outcomes (`livestock-tick.ts:876-949`); the UI reports them and never invents a health effect for the load.
- Sale gating during withdrawal is engine authority (`herd-plan.ts:750-780`); the UI shows the block and the countdown.
- Paddock load history is not persisted (`observe-views.ts:1229`); a sparkline waits on that, and any value the engine does not publish keeps an honest unavailable state.
