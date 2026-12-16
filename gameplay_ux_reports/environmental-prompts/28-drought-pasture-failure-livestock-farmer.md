# Drought pasture failure livestock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a drought event really exists and feeds pasture, water-source and forage maths, and the dashboard already has a drought gauge, herd reserve meters, a pasture board and a Disaster desk with recovery ledgers, but there is no drought banner, no pasture-growth card, no per-head multiplier line, and no aid application, pending or rejected state on the surface where the player feels the drought.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/28-drought-pasture-failure-livestock-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 64 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The drought banner shows event status, the per-head water multiplier and pasture state… | UNEXPECTED FAIL | Error: the herd read publishes the drought forage factor · expect(received).toContain(expected) // indexOf · Expected substring: "droughtForageFactor" · Received string: "{\"turnId\":\"0ba6665d-4797-4546-b12e-b76a35416134\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-28-d-bac5d-and-pasture-state-together-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-28-d-bac5d-and-pasture-state-together-/error-context.md) |
| Pasture failure is visible as falling growth with grazing days remaining | gap holds | gap: the rotation board shows rest and forage kg/ha but no 30-day growth trend, and the pasture card publishes no grazing days remaining (LIVE-08: regrowth ignores soil water, so growth collapses on one dry day) [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed and water cover in days are shown and update after every draw or sale | gap holds | gap: reserve meters show feed and water days, but ReservesCard on the same page says days of cover are not published - one of them is wrong - and no draw or sale updates them with a plan (LIVE-06: the published days use base need, so drought over-reports cover by 1.5x) [assertion: Error: expect(locator).toBeVisible() failed] |
| Aid eligibility, deadline and payout state (estimate, pending, paid, rejected) are… | gap holds | gap: aid pools show a pool balance, acre cap and documents, but no eligibility verdict, deadline or estimate/pending/paid/rejected payout states (claimed is a boolean) (LIVE-03: forage aid omits heat_dome and severe_drought; LIVE-04: status hides claims once the event ends) [assertion: Error: expect(locator).toBeVisible() failed] |
| A drought-driven death names feed or water shortage as its cause | gap holds | gap: herd alerts exist but no mortality line attributes a death to feed or water shortage during a drought (the engine posts HERD_HUNGER_THIRST and HERD_ATTRITION, but the surface does not name them, and the mortality record carries no drought cause) [assertion: Error: expect(locator).toBeVisible() failed] |
| The water-shortfall notice reflects the drought multiplier or states that it is not… | gap holds | gap: there is no water-shortfall notice, so it can neither apply the drought multiplier nor say that it is not applied (LIVE-06: the water-availability notice never mentions drought) [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed, herd, paddock and aid program are pickers; the draw amount is bounded by the… | gap holds | gap: no reserve-draw form exists with feed and herd pickers, and no amount is bounded by the reserve or defaulted to the cover gap [assertion: Error: expect(locator).toBeVisible() failed] |
| Cover days before → after appear in every draw, move and sale preview, and on the… | gap holds | gap: no draw, move or sale preview shows cover days before → after, and no receipt repeats them [assertion: Error: expect(locator).toBeVisible() failed] |
| Aid shows estimate, pending, paid and rejected as distinct states with dates - never a… | gap holds | gap: no aid application state machine is rendered - estimate, pending, paid and rejected are not shown with dates, only a posted total in the recovery ledger (LIVE-09: payment is per acre, not bound to a measured loss) [assertion: Error: expect(locator).toBeVisible() failed] |
| The Animals desk at 360 px has no horizontal overflow, and the aid, draw and sale… | gap holds | gap: the aid, draw and sale controls do not exist as drought actions, so their 44 px targets cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the aid panel open | gap holds | gap: the aid panel has no dialog or named region of its own to open, so axe cannot be run against the promised surface [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The drought banner shows event status, the per-head water multiplier and pasture state…` fails before its gap marker: Error: the herd read publishes the drought forage factor · expect(received).toContain(expected) // indexOf · Expected substring: "droughtForageFactor" · Received string: "{\"turnId\":\"0ba6665d-4797-4546-b12e-b76a35416134\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".



### Notes
- `get_herd_status` returns no `details` - `"droughtForageFactor"` is absent from results `[{"ok":true,"name":"get_herd_status"}]`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The event status, pasture growth trend, water demand and feed and water cover on one card before the herd is short.
- The drought per-head water multiplier as a line, explaining the jump from normal demand.
- Pasture failure as a falling supply with grazing days remaining.
- Reserves managed with intent: cover days per feed and water, a drawdown plan, and mortality settled and named.
- Disaster aid shown honestly: eligibility, deadline, expected payout, and a settlement state with an honest pending.
- A season recap of what the drought cost and what aid and planning recovered.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drought event status | partial | partial | no | `water-desk.tsx:686-696` shows a drought gauge from field percent-of-normal (`water-plan.ts:897-924`); the declared event at `events.ts:474-483` is never named as a banner |
| Pasture growth trend and grazing days | partial | partial | no | `animals-desk.tsx:1679-1694` shows the drought forage factor and forage cover days; `rotationLabel`/`RotationBoard` (`2232-2381`) shows rest and forage kg/ha, no 30-day growth trend or grazing days left |
| Per-head water multiplier | no | no | no | `livestock-reserves.ts:73` defines a 1.5× drought water need; no surface prints it or compares it to normal demand |
| Feed and water cover in days | yes | partial | no | `herd-plan.ts:497-545` reserve meters with a basis line, rendered at `animals-desk.tsx:424-462, 1942`; `PastureCard` reserves say days of cover are not published (`2462-2494`) |
| Drawdown plan | no | no | no | No plan row exists for reserves; the plan tray covers tool calls only |
| Attributed drought mortality | partial | partial | no | `livestock.ts:579-640` posts `HERD_HUNGER_THIRST` and `HERD_ATTRITION` with a feed/water-shortage cause; the herd page shows alerts (`animals-desk.tsx:1723-1743`) but no drought attribution |
| Aid eligibility, deadline, estimate, state | partial | partial | no | `disaster-desk.tsx:74-155, 262-284` shows filed acres, notice deadline, claim on file, documents and a posted recovery ledger; `claimed` is a boolean, with no estimate, pending or rejected state |
| Aid application action | no | partial | no | `file_disaster_aid_documents` and `claim_disaster_aid` exist in the engine (`tools/registry/logistics.ts:2171-2173`; `disaster-recovery-view.ts:190-205`); the desk has no buttons |
| Stock reduction | yes | yes | no | `action-catalog.ts:509-518` sell livestock, `1188-1207` auction, `1216-1221` cull; the herd sell tab shows the cull quote (`animals-desk.tsx:2008-2021`) |
| Season recap drought cost | no | no | no | `season-recap.tsx:119-159` has weather, inputs and money; no drought, aid or herd-change rows |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- No drought banner on the Animals desk. `droughtForageFactor` appears only in the herd Grazing tab (`animals-desk.tsx:1679-1686`) and the water gauge reads a field-derived percent, not the event.
- The per-head multiplier is engine-only (`livestock-reserves.ts:73`); neither the water card nor the herd reserve meter shows the raised demand.
- Two drought readings can disagree: `foundation.ts:671-674` computes the forage factor from the climate regime alone, while `observe-views.ts:4325-4327` uses `droughtActiveForState`, which also counts a declared drought event. Nothing labels the source.
- `ReservesCard` says days of cover are not published (`animals-desk.tsx:2491-2494`) while the reserve meters on the same page show water and feed days (`herd-plan.ts:497-545`); one of them is wrong for the player.
- The Disaster desk is a Farm Office tab (`office-dialog.tsx:223-226, 260`), not reachable from the drought or pasture card; it lists events but has no Apply, File or Claim control and no eligibility yes/no per program.
- Aid settlement is only a posted total in the recovery ledger (`disaster-recovery-view.ts:174-206`); there is no expected payout estimate, no "pending" word, and no rejected path.
- No pasture-growth sparkline or grazing-days-remaining figure on the Pasture card, even though growth and cover feed the engine.
- The herd page has no thirst tier; `livestock-reserves.ts:423-480` already computes thirsty heads and the worst tier but the observation does not publish them.

## Proposed UX

- Put a **Drought banner** at the top of the Animals desk while active: `Drought declared - day 12`, the end condition if known, and two lines - `Water 1.5× normal per head` and `Pasture growth 38% of normal`. The whole banner is a link into Pasture and Aid.
- Beside it, a **Pasture card**: growing season on/off, average growth per paddock with a 30-day sparkline, and `≈ 18 grazing days left`; the number is labelled engine-derived or estimate.
- The **Water card** repeats `demand 45 L/head (1.5× drought)` and days of water cover; where the multiplier is not applied, it says so.
- The **Feed reserves panel** shows feed and water cover in days with the daily draw and a `Drawdown plan` row (draw per day for N days), editable through the plan tray.
- **Disaster aid panel** on the same surface: each program with eligibility yes/no and why, the deadline, the expected payout marked estimate, and one status word per filing - submitted, pending, paid or rejected - with dates. Apply opens the program form; a rejected row links to the next open program.
- **Stock reduction:** a sell preview that shows head, cash and resulting cover days before the sale confirms.
- The drought event card in the morning journal: what changed today (growth, demand, cover) and the herd consequence.
- Empty state: "No drought declared. The pasture and water cards show normal growth and demand."
- Season recap: Drought block with cost, aid received, head sold and cover at the worst point.

## Data and server needs

- Publish the declared drought event id, severity, start day and end condition on `TurnContext` (the state already carries events, `events.ts:474-483`), and use one drought-active authority for every card.
- Publish the per-head demand multiplier and the water need it produces (`livestock-reserves.ts:73`), not just the resulting days.
- Publish pasture growth per paddock and grazing days remaining from the grazing/forage projection (`forage.ts:1561-1570`), and reconcile it with `PastureReserveView`.
- Publish thirst tier and thirsty heads from `rollupCohortHungerThirst` (`livestock-reserves.ts:461-620`) in `HerdDetailView`.
- Aid: expose `DisasterAidStatusRow` fields - eligibility, documents, pool, prior recovery, cap, notice deadline, claimed - plus a settlement state and expected date per filing (`disaster-aid.ts:240-355`).
- Add Apply/File/Claim actions from the aid rows, wired to `file_disaster_aid_documents` and `claim_disaster_aid`.
- Keep any unpublished aid payout as an explicit estimate with its range; never show an unsettled number as settled.

## Accessibility

- Keyboard path: drought banner → pasture or reserves card → action dialog → confirm; focus returns to the banner.
- Status uses words and icons ("drought", "aid pending"), not only brown or amber.
- mm, kg, L, days and currency in tabular figures; estimates are marked.
- Reduced motion: sparklines snap to their latest value; dust and heat haze are decorative and can be off.
- Plain words: "growing season", "cover days", "per-head demand" and "disaster aid" are explained once.
- At 360 px the banner, pasture card and aid panel stack in one column with no horizontal overflow; Apply, Draw and Sell are 44 px targets.
- Axe clean on the Animals desk with the aid panel open; status names match their visible text and never rely on colour alone.

## Player mental model and learnability

- **Prerequisites:** plants need water to grow, animals need feed and water, and drought makes both scarce.
- **Likely misconception:** that the herd's water need is fixed; students will miss that drought raises demand per head. The multiplier line exists to show the jump.
- **First success:** drawing reserves and applying for aid before the herd is short, and seeing cover climb.
- **Teaching order:** drought status → raised water demand → pasture failure → reserves → stock reduction → aid, through one dry spell.
- **Safe practice:** Practice mode; aid applications are previewed and a stock sale is confirmed with a ticket.

## Usability risks

- **The water-shortfall notice ignores the drought multiplier** - prevention: the notice uses the same demand figure as the water card, labelled with its source; recovery: the detail shows the calculation and flags any place the multiplier is not applied.
- **The herd status uses a regime-only drought reading** - prevention: one drought status with a source label; recovery: the summary explains any difference from the observed pasture state.
- **Aid is assumed to save the herd** - prevention: payout is labelled an estimate and the pending state is explicit; recovery: the panel shows what happens if it is rejected.
- **A drought death is blamed on disease** - prevention: the mortality line names feed or water shortage; recovery: the history attributes each loss.
- **The aid button is disabled with no reason** - prevention: an ineligible program says "deadline passed" or "documents missing" on its row; recovery: the panel points to the next open program and its window.
- **A pending payout is read as paid** - prevention: the settlement state is a word ("pending") beside the estimate, never a settled amount; recovery: the status row keeps the expected date and the path if it is rejected.

## Emotional experience and pacing

- **Before:** uneasy watching - no rain and a falling grass line.
- **During:** a tightening decision space as cover falls, with aid paperwork as a real, mundane hope.
- **After:** exhaustion and relief if the herd holds; a heavy honesty if stock had to go.
- **Peak and ending:** the peak is the day aid settles or the rain returns; the ending is the recap. Remove false optimism: never show a payout that has not settled.

## Juice and feedback moments

- **Drought declared** (level 1): the banner appears with the multiplier line and the pasture sparkline flattening; reduced motion: banner and values in place; sound: none.
- **Reserves update** (level 2): the cover bar settles and the daily draw is restated; reduced motion: final values; sound: none.
- **Aid settles** (level 3, milestone): the payout row locks to its settled amount with a receipt, once; reduced motion: static receipt; sound: a soft single chime, opt-in.

## Open questions

- Should the aid payout be forecast before applying, and how wide should that range be?
- Is the drought's end condition something the player should know or discover?
- When should the game push stock reduction as a suggestion rather than leave it to the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The drought banner shows event status, the per-head water multiplier and pasture state together.
- [ ] Pasture failure is visible as falling growth with grazing days remaining.
- [ ] Feed and water cover in days are shown and update after every draw or sale.
- [ ] Aid eligibility, deadline and payout state (estimate, pending, paid, rejected) are shown distinctly.
- [ ] A drought-driven death names feed or water shortage as its cause.
- [ ] The water-shortfall notice reflects the drought multiplier or states that it is not applied.
- [ ] Feed, herd, paddock and aid program are pickers; the draw amount is bounded by the reserve and defaults to the cover gap.
- [ ] Cover days before → after appear in every draw, move and sale preview, and on the receipt.
- [ ] Aid shows estimate, pending, paid and rejected as distinct states with dates - never a payout that has not settled.
- [ ] The Animals desk at 360 px has no horizontal overflow, and the aid, draw and sale actions are 44 px targets.
- [ ] Axe reports no serious or critical violations with the aid panel open.

## Core dependencies (out of scope)

- The drought event flag, per-head demand multiplier, pasture growth, reserve cover and mortality are engine behavior; the UI displays them.
- The nightly herd pass owns consumption and deaths; the UI previews and reports.
- Disaster-aid eligibility and payout are engine settlement; the UI shows the state and never invents a number.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
