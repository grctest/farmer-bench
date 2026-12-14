# Drought pasture failure livestock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard shows a drought gauge on the Water desk and feed/water reserve meters per herd, and the engine runs a real drought multiplier, pasture grazing-day math and disaster-aid settlement, but there is no drought banner, pasture-growth card, aid status panel or attributed drought mortality.

## What the prompt asks for

- A drought banner with event status, the per-head water multiplier and pasture state together, before the herd is short.
- The raised demand shown as its own line, so the jump from normal demand is explained.
- Pasture failure as falling growth with grazing days remaining.
- Reserve management with intent: cover days for feed and water, a drawdown plan, and named mortality.
- Disaster aid shown honestly: eligibility, deadline, expected payout as an estimate, and settlement state (submitted, pending, paid, rejected).
- A season recap of what the drought cost and what aid and planning recovered.
- Warnings for cover below seven days, pasture growth near zero, an unreflected multiplier, and an aid deadline within three days.
- Never hide the multiplier, the pending aid state, or a death caused by feed or water shortage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drought banner with status, multiplier and pasture state | partial | partial | no | `water-plan.ts:819-846` derives a drought band from field records and `water-desk.tsx:348,546-554` shows it as one gauge; no banner, no multiplier |
| Per-head water multiplier line | no | no | no | `livestock-reserves.ts:65` defines `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER = 1.5`; no UI reads it |
| Pasture failure with grazing days remaining | partial | partial | no | `livestock-reserves.ts:371-410` can publish `grazingDaysAvailable`, but no caller consumes it; `observe-views.ts:3683-3684` projects `coverDaysRemaining` per herd and nothing shows it |
| Reserve cover and drawdown plan | partial | partial | no | `animals-desk.tsx:315-353` renders feed/water meters from `herd-plan.ts:371-420`; no drawdown plan row |
| Named mortality | partial | partial | no | `livestock-reserves.ts:193-215` computes daily mortality with feed/water causes; the journal is the only surface |
| Disaster aid eligibility, deadline, payout states | no | partial | no | `disaster-aid.ts:255-322` builds status rows with pools and deadlines; `claim_disaster_aid` exists (`registry/disaster-aid.ts:87`) but no panel shows its state |
| Season recap of drought cost and recovery | no | no | no | `season-recap.ts:295-303` has no drought or aid section |
| Warnings: cover < 7 days, growth near zero, multiplier missing, aid deadline | no | no | no | No drought-specific alerts are surfaced in the dashboard; only generic herd alerts exist |

Legend: yes = the requirement is fully served today; partial = some raw capability exists but not the player-facing experience; no = nothing in the dashboard serves it.

## Gaps

- No drought banner: `water-desk.tsx:546-554` shows a single percentage gauge, and the herd even carries `droughtForageFactor` (`observe-views.ts:3665-3667`), but neither is tied together into an event card with a day count or end condition.
- The 1.5x demand multiplier (`livestock-reserves.ts:65`) is applied by the engine but never shown; a student cannot see why water cover suddenly falls.
- `publishedReserveStatus` (`livestock-reserves.ts:371-410`) already returns feed days, water days, grazing days and alerts, but nothing calls it; the dashboard re-derives a cruder estimate in `herd-plan.ts:371-420` from a 30 L/head default (`herd-plan.ts:350`).
- Pasture growth has no card and no sparkline; the drought band is a single field-derived percentage, and `coverDaysRemaining` is projected but unrendered.
- Disaster aid is reachable only through the generic Programs desk and a raw action form; `disasterAidStatus` rows (pool, cap, days to deadline) are never displayed, so eligibility and deadlines are invisible.
- The aid application state (submitted, pending, paid, rejected) is not surfaced anywhere in the dashboard, so "never show a payout that has not settled" cannot even be attempted.
- No mortality line attributes a loss to feed or water shortage; the player sees head disappear.
- No drought recap, so what aid and planning recovered is never counted.

## Proposed UX

- **Drought banner (Animals desk, top):** "Drought declared - day 12" with the event flag, one line "Water need 1.5x per head (drought)" and "Pasture growth 18% of normal", plus the end condition when known. The banner is the single drought status shown anywhere.
- **Pasture card:** growing season on/off, average growth per paddock with a 30-day sparkline, and "est. 9 grazing days left". The estimate is labeled as the engine's figure.
- **Water card:** source, demand per head, the multiplier as its own labeled row ("1.5x drought"), and days of water cover.
- **Feed reserves panel:** feed and water cover in days with daily draw, and a drawdown-plan row ("Draw 120 kg/day from silo 2; 6 days of cover gained").
- **Disaster aid panel (Programs desk):** per program, eligibility yes/no with the reason, application deadline, expected payout marked Estimate, and a settlement state chip (Submitted / Pending / Paid / Rejected). A rejected row keeps its reason and the next window.
- **Drought event card:** what changed today ("pasture growth fell to 12 kg/ha"; "herd 3 drew 1,800 L") and the herd consequence.
- **Mortality attribution:** "Day 19: 2 head lost to water shortage - trough empty and no reserve draw." The line names the cause and the missing action.
- **Season recap addition:** drought days, feed and water drawn, head sold or lost, aid received, one row each.
- **Empty state:** "No drought declared. Pasture and water cards show normal growth and demand."

Primary flow: rain stops -> banner appears -> pasture card shows falling growth and grazing days -> reserves panel shows cover -> draw reserves -> cover climbs -> aid panel -> apply before the deadline -> status row stays pending until it settles. Stock-reduction flow: the herd card offers Sell with a preview of demand and feed pressure before the ticket.

## Data and server needs

- Project a `drought` block in `TurnContext`: active, severity, day count, `waterNeedMultiplier`, `pastureGrowthPctOfNormal` and the end condition from `droughtActiveForState` and `droughtSeverityForState` (`observe-views.ts:3694-3695`).
- Call `publishedReserveStatus` (`livestock-reserves.ts:371`) in the herd projection and carry `grazingDaysAvailable`, `feedDaysRemaining`, `waterDaysRemaining` and its alerts.
- Add `disasterAidStatus` rows (`disaster-aid.ts:255-322`) to a typed Programs desk projection in `protocol.ts:931-962`, with the settlement state per application.
- Surface the aid deadline and payout state in alerts (`observe-alerts.ts`) so they can appear in the inbox.
- Add a drought block to the season recap input (`season-recap.ts:295-303`).
- Stop estimating reserve days from a default draw when the engine publishes them (`herd-plan.ts:350-420`).

## Accessibility

- Keyboard path: drought banner -> pasture or reserves card -> action dialog -> confirm; focus returns to the banner.
- Status uses words and icons ("drought", "aid pending"), not only brown or amber.
- mm, kg, L, days and currency use tabular figures; estimates are marked.
- Reduced motion: sparklines snap to their latest value; dust and heat haze are decorative and default off.
- Plain words: "growing season", "cover days", "per-head demand" and "disaster aid" get one glossary line each.

## Player mental model and learnability

- **Prerequisites:** plants need water to grow, animals need feed and water, and drought makes both scarce.
- **Likely misconception:** that the herd's water need is fixed. Students will miss that drought raises demand per head; the multiplier line on the water card exists to show the jump.
- **First success:** drawing reserves and applying for aid before the herd is short, and watching cover climb.
- **Teaching order:** drought status -> raised water demand -> pasture failure -> reserves -> stock reduction -> aid, learned through one dry spell.
- **Safe practice:** practice mode; aid applications are previewed and a stock sale is confirmed with a ticket.

## Usability risks

- **The water-shortfall notice ignores the drought multiplier** - prevention: the notice uses the same demand figure as the water card, labeled with its source; recovery: the detail shows the calculation and flags any place the multiplier is not applied.
- **The herd status uses a regime-only drought reading** - prevention: one drought status with a source label; recovery: the summary explains any difference from the observed pasture state.
- **Aid is assumed to save the herd** - prevention: payout is labeled an estimate and the pending state is explicit; recovery: the panel shows what happens if it is rejected.
- **A drought death is blamed on disease** - prevention: the mortality line names feed or water shortage; recovery: the history attributes each loss.

## Emotional experience and pacing

- **Before:** uneasy watching - no rain and a falling grass line.
- **During:** a tightening decision space as cover falls, with aid paperwork as a real, mundane hope.
- **After:** exhaustion and relief if the herd holds, and a heavy honesty if stock had to go.
- **Peak and ending:** the peak is the day aid settles or the rain returns; the ending is the recap. Remove false optimism: never show a payout that has not settled.

## Juice and feedback moments

- **Drought declared** (level 1): the banner appears with the multiplier line and the pasture sparkline flattening; reduced motion: banner and values in place; sound: none.
- **Reserves update** (level 2): the cover bar settles and the daily draw is restated; reduced motion: final values; sound: none.
- **Aid settles** (level 3): the payout row locks to its settled amount with a receipt, once; reduced motion: static receipt; sound: a soft, single chime, opt-in.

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

## Core dependencies (out of scope)

- The drought event flag, per-head demand multiplier, pasture growth, reserve cover and mortality are engine behaviour (`events.ts`, `livestock-reserves.ts`, `housing-grazing.ts`); the UI displays them.
- The nightly herd pass owns consumption and deaths; the UI previews and reports.
- Disaster-aid eligibility and payout are engine settlement (`disaster-aid.ts`); the UI shows the state and never invents a number.
- Whether livestock aid can pay before calibration is a catalog/realism question; the UI must keep an honest unavailable or provisional state until it is settled.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No drought banner: `water-desk.tsx:546-554` shows a single percentage gauge, and the herd even carries `droughtForageFactor` (`observe-views.ts:3665-3667`), but neither is tied together into an event card with a day count or end condition.
  - The 1.5x demand multiplier (`livestock-reserves.ts:65`) is applied by the engine but never shown; a student cannot see why water cover suddenly falls.
  - `publishedReserveStatus` (`livestock-reserves.ts:371-410`) already returns feed days, water days, grazing days and alerts, but nothing calls it; the dashboard re-derives a cruder estimate in `herd-plan.ts:371-420` from a 30 L/head default (`herd-plan.ts:350`).
  - Pasture growth has no card and no sparkline; the drought band is a single field-derived percentage, and `coverDaysRemaining` is projected but unrendered.
  - Disaster aid is reachable only through the generic Programs desk and a raw action form; `disasterAidStatus` rows (pool, cap, days to deadline) are never displayed, so eligibility and deadlines are invisible.
  - The aid application state (submitted, pending, paid, rejected) is not surfaced anywhere in the dashboard, so "never show a payout that has not settled" cannot even be attempted.
  - No mortality line attributes a loss to feed or water shortage; the player sees head disappear.
  - No drought recap, so what aid and planning recovered is never counted.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
