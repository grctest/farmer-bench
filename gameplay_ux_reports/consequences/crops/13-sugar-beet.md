# Sugar beet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/13-sugar-beet.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - beets can be planted, lifted into a clamp, protected and delivered through generic actions, and the storage passport shows the clamp condition, but sugar and tare, the value factor, the 10-30 day clamp clock, the protection price against projected loss and the coop delivery gate are never shown, so the two numbers that decide the load's pay stay hidden.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/13-sugar-beet.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 242 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| GDD and frost risk are visible before the roots are lost | gap holds | gap: Gate 6 (supported with one missing channel) - GDD is only a percentage chip and frost risk has no beet row; neither is tied to root loss or a lift deadline. [assertion: Error: expect(locator).toBeVisible() failed] |
| Clamp days and temperature are shown with a sugar-loss projection | gap holds | gap: SB-2 - sugar and tare are not in the storage lot projection, there is no 10-30 day clamp clock or sugar-loss projection (only days held on the passport and a post-hoc over-30 alert), and root storage grants protected clamp status for free. [assertion: Error: expect(locator).toBeVisible() failed] |
| The protection price is shown against the projected loss before purchase | gap holds | gap: SB-2 - protect_clamp hides inside a manage_storage select and the price is never shown against the projected sugar loss before paying; storage grants the protected status without the paid service. [assertion: Error: expect(locator).toBeVisible() failed] |
| Every outlet consumes the same sugar and tare truth; no relabel lifts a sample lot | gap holds | gap: SB-3 and Gate 8 (partial) - sugar and tare are invisible on every surface, so no outlet can consume them and no relabel guard can be shown, and a value factor above 1 can never lift cash. [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed diversion posts once and leaves no saleable lot | gap holds | gap: Gate 7 (supported) prices diversion, but there is no feed-diversion flow for a beet clamp, so neither the single posting nor the removal of the saleable lot is shown. [assertion: Error: expect(locator).toBeVisible() failed] |
| Clamp state, rotation pressure and the plow obligation survive the year boundary | gap holds | gap: SB-1 and Gate 5 (supported for state persistence; partial for obligation enforcement) - the plow obligation only exists as an alert, it is bypassable through the default zoned planting path, and no clamp-state or receivable carry line is shown across the year boundary. [assertion: Error: expect(locator).toBeVisible() failed] |
| Protection is one confirmed paid action per lot with its receipt and no repeat charge | gap holds | gap: SB-2 - protection has no dedicated action, receipt or repeat-charge guard on the clamp board. [assertion: Error: expect(locator).toBeVisible() failed] |
| The delivery quote is labelled an estimate, shows the value-factor band and never… | gap holds | gap: SB-3 - no delivery quote surface exists: sugar, tare and the value factor are never previewed, so neither a band nor a cap can be shown, and the >1 factor never raises cash. [assertion: Error: expect(locator).toBeVisible() failed] |
| A clamp lot without a temperature reading shows "unavailable", never 0 °C | gap holds | gap: Gate 6 gap - optional lot fields render as nothing when absent, so an unread clamp looks safe instead of saying "unavailable". [assertion: Error: expect(locator).toBeVisible() failed] |
| The protect dialog shows the price against projected sugar loss before Confirm | gap holds | gap: SB-2 - no protect dialog exists on the clamp board, so price-versus-loss cannot be shown before Confirm. [assertion: Error: expect(locator).toBeVisible() failed] |
| The clamp board and delivery gate are 360 px overflow-free and axe serious/critical… | gap holds | gap: the Storage desk has a serious axe violation (label-content-name-mismatch) and there is no clamp board or delivery gate to check. [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: field id, stage/GDD, soil tare estimate, defoliation and lifter work orders, clamp lots, plow obligation, coop contract and opening NAV.
- Name the trigger: planting outside Mar 25-Apr 30, skipping defoliation, binding a generic lifter, roots past the first hard freeze, a clamp past 30 days or unprotected, or a low-sugar/high-tare delivery.
- Feel the first effect: crusting, a GDD shortfall, root breakage, tare rise, sugar loss, freeze injury, clamp temperature drift.
- Watch it compound: sugar inside 11-21%, tare inside 4-20%, the 0.75-1.2 value factor moving, rot spreading between clamp lots.
- See it spread: frost and rot across neighbouring clamp lots, rough lifting raising tare for the whole delivery, a rejected lot going to feed.
- Find it again after the year boundary: failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables.
- Act on the first warning: defoliation timing, frost forecast, harvest window, lift quality, clamp days and temperature, each before irreversible loss.
- Recover at a real cost: replant, re-schedule defoliation, careful re-lift, pay to protect the clamp, sort, divert to feed, plow.
- Face the coop with no bypass: the same sugar and tare truth at contract and fallback; a value factor above 1 shows only the settled ticket, never a promise.
- Reconcile: seed, N, fuel, clamp, freight, tare/shrink, cash, receivables, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD/1,550, planted, final day, defoliation, lifter, frost, clamp lots, plow, coop, NAV | partial | partial | no | Stress chips `crop-plan.ts:71-174`; plow obligation only as an alert `observe-alerts.ts:1193-1205`; clamp lots in Storage `storage-desk.tsx:373-548`; coop only as a raw slice `market-desk.tsx:1074-1078`; NAV in Finance `finance-desk.tsx:984` |
| Defoliation card: timing window, work order, effect on lift and tare | no | no | no | No defoliation operation exists in the engine tool registry; only the machine capability mapping `machinery.ts:130`; no frontend action |
| Clamp board: lots, days 10-30, temperature, protection, sugar, tare, rot | partial | partial | no | Clamp condition is a raw string `storage-desk.tsx:263`, `storage-desk.tsx:290`; days held `lot-quality.ts:487-497`; over-30 alert after the fact `observe.ts:493-501`; sugar and tare are not in `STORAGE_LOT_KEYS` `observation.ts:447-485` |
| Delivery gate: contract, sugar %, tare %, value factor, sample refusal, fallback | partial | partial | no | `deliver_to_coop` curated with lot and quantity only `action-catalog.ts:1181-1185`, `action-fields.ts:870-873`; settlement uses the state value factor `market-sale-paths.ts:674-704`; no sugar/tare preview |
| Protect clamp: one paid action per lot, price against projected loss | partial | yes | no | `protect_clamp` is a manage_storage option `action-fields.ts:181-194`; paid charge `storage.ts:273-312`; no price-versus-loss preview |
| Cellar/clamp conditions: temperature, humidity, clamp condition, hold days | no | yes | no | `store_root_crop` takes all four `storage.ts:2798-2840`; absent from the curated catalog |
| Warnings: frost, clamp day 28, clamp band, tare up, sugar down, coop sampling | partial | partial | no | Clamp overrun alert `observe.ts:493-501`; storage guidance `lot-quality.ts:833-880`; no frost, day-28, tare or sugar warnings |
| Recovery: replant, defoliate, re-lift, protect, sort, feed diversion, plow | partial | partial | no | Generic quick actions `crop-desk.tsx:2327-2350`; `collect_waste` `action-catalog.ts:822-826`; no re-lift, sort or plow verbs |
| Persistence: failed stand, rotation pressure, clamp state, sample lots, plow, receivables | partial | partial | no | Rotation timeline `crop-desk.tsx:1917-2031`; clamp condition on the lot `protocol.ts:1468`; no plow or receivable carry line |
| Estimates labelled, quote never above the settled cap | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; no quote surface at all, so no band or cap label |
| Missing clamp temperature reads "unavailable", never 0 °C | no | no | no | Optional fields render as nothing when absent `lot-quality.ts:458-480`; no clamp board |
| Settlement: sugar, tare, freight, cash, receivable, NAV once | partial | partial | partial | Coop delivery settlement `community.ts:505-870`; settlement board `market-depth.tsx:468-618`; NAV in Finance |

## Gaps

- Sugar and tare are invisible. The engine computes them with published bands (`crop-quality.ts:250-350`) and settles the value factor (`market-sale-paths.ts:674-704`), but neither value is in the storage lot whitelist (`observation.ts:447-485`), the `StorageLotView` (`protocol.ts:1441-1481`), or any component.
- There is no clamp clock. The player sees days held on a passport (`lot-quality.ts:487-497`) and a post-hoc over-30 alert (`observe.ts:493-501`), but no 10-30 day timeline, no day-28 warning and no rot trend on the clamp.
- Clamp condition is a raw string with no meaning attached: `storage-desk.tsx:263` prints it, while the engine's warm/wet/frozen loss multipliers (`crop-quality.ts:260-270`) are never explained.
- Protection is buried and blind. `protect_clamp` sits inside a select (`action-fields.ts:181-194`) and the player sees no price against projected sugar loss before paying (`storage.ts:273-312`).
- Delivery is a bare form. `deliver_to_coop` accepts a lot and quantity (`action-fields.ts:870-873`); there is no sample verdict, no sugar/tare estimate, no value-factor band and no fallback row, and no line saying the quote is an estimate capped at settlement.
- A missing temperature is silent. Optional lot fields render as nothing (`lot-quality.ts:458-480`), so an unread clamp can look safe.
- The harvest gauge uses grain moisture copy for a root crop (`crop-plan.ts:840-889`), and defoliation does not exist as an engine operation at all (`machinery.ts:130`).
- The plow obligation appears only as a feed alert (`observe-alerts.ts:1193-1205`), not on the beet field card.

## Proposed UX

- **Entry:** Crops desk -> Sugar beet group -> field card -> a beet panel with Field, Clamp and Delivery cards. The Storage desk keeps the structure view but the beet panel owns the clamp story.
- **Field card:** stage, GDD of 1,550, planted day, final planting day (Apr 30), frost outlook, bound lifter with its crop scope, plow obligation, and the coop contract status. A defoliation row states honestly that no defoliation operation is modelled yet if that remains true.
- **Clamp board:** one row per lot with days held on a 10-30 day strip (day 28 in amber, past 30 in danger), temperature against the safe band or "temperature unavailable", protection on/off, sugar estimate with its band, tare estimate labelled "dirt and tops", rot share, and the condition multiplier written in words ("warm clamp - 1.8x loss").
- **Protect dialog:** the protection price, the projected sugar loss at the current temperature and days, the difference as one line ("protect now: $X for ~Y% sugar saved"), cash before -> after, and a receipt that proves no repeat charge.
- **Delivery gate:** contract status, estimated sugar %, tare %, value factor drawn as a band with the settled cap marked, the sample refusal reason, and the fallback outlet. Copy: "estimate - the coop ticket settles sugar, tare and the value factor".
- **Ticket receipt:** sugar, tare, value factor, tonnes, shrink, freight and net on one ticket, with the cap applied and no promise above it.
- **Primary flow:** plant in the window -> lift into the clamp -> protect before frost -> deliver on contract or fallback -> read the ticket -> plow.
- **Empty state:** "No beets yet. Plant in the spring window; a lifter and a clamp turn roots into a delivery."

## Data and server needs

- Add `sugarContentPct`, `tarePct`, `clampHoldDays` and clamp protection state to `STORAGE_LOT_KEYS` (`observation.ts:447-485`) and `StorageLotView` (`protocol.ts:1441-1481`).
- Add `cropQualityOutlook.sugarBeetStorability` to `SALEABLE_LOT_KEYS` (`observation.ts:329-360`) and `SaleableLotView` (`protocol.ts:1060-1092`).
- Extend the `deliver_to_coop` preview/result details with sugar, tare, value factor, grade and fallback so the gate can show the quote before Confirm (`community.ts:505-870`).
- Add a clamp projection: days held, temperature or explicit unavailable, protection flag, sugar/tare estimates and rot, so the board never infers them.
- Curate `store_root_crop` (`storage.ts:2798`) and a dedicated Protect clamp action with its price preview (`storage.ts:273`).
- Project the plow obligation onto the field observation, not only the alert feed (`observe-alerts.ts:1193-1205`).
- If defoliation is to exist, the engine needs the operation; the frontend cannot invent it.

## Accessibility

- Keyboard path: field list -> beet card -> clamp -> protect -> delivery gate.
- Sugar, tare, value factor and temperature are tabular with units and stable decimals; the accessible name reads "Sugar, 17.2 percent", "Tare, 6.4 percent".
- Frost and rot are icon plus text, never colour alone.
- The protect button and day controls are 44 px targets; the clamp strip exposes "held 22 of 10 to 30 days" as text.
- A missing temperature reads "unavailable" in text and is announced, never left blank.
- At 360 px the clamp board and delivery gate fit without horizontal scroll; reduced motion for the clamp temperature trace; no flashing on a freeze warning; axe is serious/critical clean at the delivery gate.

## Player mental model and learnability

- **Prerequisites:** beets go to a cooperative; sugar and dirt both affect what the load pays; roots can freeze and rot.
- **Likely misconception:** "heavier roots mean more money." The clamp card must show that a heavy, dirty load can pay less than a clean one.
- **First success:** delivering one lot that clears the contract's sample line.
- **Teaching order:** planting window -> lift and tare -> clamp holding -> frost -> protect -> coop grade -> feed diversion.
- **Safe practice:** a practice field with a small clamp; delivery is previewed and reversible before the ticket.

## Usability risks

- **Tare is misread as weight** - prevention: label it "dirt and tops" next to the tonnes; recovery: sorting shows the tare change.
- **Clamp protection looks optional or decorative** - prevention: show projected sugar loss against the price at the current temperature; recovery: pay and watch the loss slow.
- **A value factor above 1 reads as a guarantee** - prevention: the quote is labelled an estimate and capped at settlement; recovery: the ticket shows the settled value.
- **A coop refusal reads as a bug** - prevention: the refusal names the sugar and tare thresholds and the fallback; recovery: feed diversion or a fallback sale.
- **A clamp lot with no temperature reading reads as safe** - prevention: the board shows "temperature unavailable", never a blank or 0 °C; recovery: the next sensor read fills it and the history notes the gap.
- **The clamp is held past 30 days unnoticed** - prevention: the day-28 warning is on the board; recovery: deliver, protect or feed-divide.

## Emotional experience and pacing

- **Before:** contract confidence at planting.
- **During:** the wait at the clamp, the nightly frost watch.
- **After:** the weighbridge verdict - satisfaction or a hard accounting.
- **Peak and ending:** the delivery ticket is the peak; the empty clamp and plowed field are the ending. Remove helplessness at the scale.

## Juice and feedback moments

- **Lift begins** (level 2): tonnes tick into the clamp card and a tare chip appears; reduced motion: final count; sound: a low mechanical hum, opt-in.
- **Clamp protection purchased** (level 2): the frost icon settles and the sugar-loss projection drops; reduced motion: static; sound: one soft latch.
- **Coop ticket** (level 3): sugar, tare and the value factor land on one ticket with the net; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should the player see the exact value factor before delivery, or only a band until the ticket?
- Is the clamp one pooled lot or several, and how should shared rot risk be shown?
- How punitive should a missed defoliation be compared with a late lift, given defoliation is not modelled yet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] GDD and frost risk are visible before the roots are lost.
- [ ] Clamp days and temperature are shown with a sugar-loss projection.
- [ ] The protection price is shown against the projected loss before purchase.
- [ ] Every outlet consumes the same sugar and tare truth; no relabel lifts a sample lot.
- [ ] Feed diversion posts once and leaves no saleable lot.
- [ ] Clamp state, rotation pressure and the plow obligation survive the year boundary.
- [ ] Protection is one confirmed paid action per lot with its receipt and no repeat charge.
- [ ] The delivery quote is labelled an estimate, shows the value-factor band and never promises above the settled cap.
- [ ] A clamp lot without a temperature reading shows "unavailable", never 0 °C.
- [ ] The protect dialog shows the price against projected sugar loss before Confirm.
- [ ] The clamp board and delivery gate are 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- The sugar, tare and value-factor models are engine calibration; the UI displays them.
- The 10-30 day clamp window and protection path are engine rules.
- Defoliation is not an engine operation today; only the beet lifter machine mapping exists (`machinery.ts:130`).
- Coop terms and fallback are catalog truth; settlement is engine settlement.
