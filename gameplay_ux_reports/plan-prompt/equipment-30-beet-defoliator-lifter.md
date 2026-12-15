# Beet defoliator + lifter set - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the set is a real catalog machine, the clamp actions and root-store tools exist, and sugar/tare quality is computed at harvest, but no player surface shows sugar, tare, clamp days, frost protection choices or a settlement that explains the pay, so the contract-to-co-op story is invisible.

## What the prompt asks for

- A shop card with "Specialist T3", 3 m, 2.5 ac/h, sugar-beet-only scope, 200 hp, three labelled prices and a 42-day delivery pill.
- A co-op contract card: co-op name, contracted acres, delivery window, expected price per tonne and a red "No contract - roots may be refused" state.
- A pre-lift dialog with acres, sugar potential, tare risk, frost forecast, clamp space, pass time and cost preview.
- A pass card and a clamp panel: roots held, days in clamp against the 10-30 day window, temperature, frost-protection status and projected sugar/tare change per night.
- A settlement sheet: tonnes delivered, sugar %, tare %, deductions and net payment, kept as an in-dialog receipt.
- Nightly clamp lines ("Day 14 - sugar holding, frost risk tonight - protect?") and warnings for no contract, clamp day 31, frost, high tare and a closing lifting window.
- A full lifecycle: contract, lift, clamp, protect, deliver, service, repair, lay-up, resale.
- An AI trace showing contract check, lift plan, clamp hold, frost protection and settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: 200 hp, 3 m, sugar-beet-only, three prices, 42-day pill | partial | yes | no | `shop-dialog.tsx:246-308`; hp/width/price/used/lease/lead render; `2.5 ac/h` (`protocol.ts:2904`) and the T3 badge meaning are not rendered |
| Co-op contract card and no-contract state | partial | partial | no | Marketing contracts exist (`action-catalog.ts:790-796`); co-op records appear in `neighbours-desk.tsx:271,322-323` and `finance-desk.tsx:1339-1382`; no beet contract card and no "roots may be refused" state |
| Pre-lift dialog with sugar potential and tare risk | no | partial | no | Harvest readiness is moisture-only (`crop-desk.tsx:2060-2148`); sugar/tare are engine-only (`engine/crop-quality.ts:253-350`) |
| Clamp space and root-store destination | partial | yes | no | `store_root_crop` (`storage.ts:2790-2798`), `configure_root_store` (`storage.ts:3198-3206`); structure picker is a bare label (`entity-options.ts:376-385`) |
| Clamp days 10-30 and out-of-band refusal | no | yes | no | Server refuses `INVALID_CLAMP_HOLD_DAYS` (`storage.ts:2915-2938`); the clamp panel shows only `clampCondition` text (`storage-desk.tsx:263,290`) |
| Frost protection with method and cost | partial | partial | no | One paid `protect_clamp` action at a flat 1,200 cents (`storage.ts:273-281,2386-2387`); no fleece/straw/active-heat choice, no frost band |
| Sugar/tare visible and consequential | no | no | no | `SUGAR_BEET_QUALITY_BANDS` (`crop-quality.ts:253-259`); no "sugar" or "tare" string in `src/_astro/src` outside curing copy |
| Settlement sheet with deductions | partial | partial | partial | `SettlementTicket` in `action-dialog.tsx:997-1007` and `grain-sale-wizard.tsx:124-128`; no sugar/tare lines |
| Nightly clamp line and warnings | partial | partial | no | Storage risk table (`storage-desk.tsx:814-885`), alerts (`storage-desk.tsx:780-813`); no nightly clamp narrative |
| Journal entry lift/hold/delivery/payment as linked lines | partial | yes | partial | `journal-panel.tsx:77-166`; receipt `action-dialog.tsx:883-981` |
| AI trace of contract -> lift -> clamp -> deliver -> settle | no | no | partial | `DecisionTracePanel` only in `RunDetail.tsx:580`; tool rounds without economics |
| No raw clamp/contract/machine ids | no | no | no | Structure and lot ids are printed (`storage-desk.tsx:458,527`); `Copy id` at `storage-desk.tsx:941-947` |

Legend: `yes` = the whole requirement is visible and operable; `partial` = some of it is visible or it is buried; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

## Gaps

- Sugar and tare never reach a player surface: the bands, grade and value factor live in `engine/crop-quality.ts:253-350`, and the dashboard's only beet string is curing guidance (`lot-quality.ts:861`).
- The lifter's 6% tare/breakage charge when the beet is lifted without the lifter is engine-only (`crop-completion-harvest.ts:1250,1289-1293`), so the player cannot see that the right machine pays.
- Clamp holding is a hidden regime: `clampHoldDays`, `clampCondition` and the 10-30 band are accepted by `store_root_crop` but the dashboard shows a single clamp word and offers one flat-cost protect button.
- Frost protection is a single flat charge, not a method comparison with a frost band, so the nightly "protect?" decision the prompt wants does not exist.
- The 42-day lead and the lifting window (September 20 - November 15 in `catalog/data/crops/sugar_beet.json`) never meet; delivery shows as a generic `DateWindow` (`equipment-desk.tsx:1584-1614`).
- There is no beet settlement: `SettlementTicket` renders whatever the engine returns, but sugar/tare are not on the lot view (`protocol.ts:1474-1514`), so the sheet cannot explain the pay.
- The no-contract consequence is not surfaced anywhere, even though marketing contracts and co-op records exist in separate desks.

## Proposed UX

- **Shop card:** `Specialist T3` chip with a one-line "specialist harvest set" explanation, `3 m`, `2.5 ac/h`, `Sugar beet only`, `200 hp`, and the three prices on labelled rows with the 42-day lead as a pill that turns amber when `today + 42` falls after the lifting window.
- **Beet season card** (only when a beet field or contract exists), one card with three rows: contract (co-op, acres, window, expected $/t, or a red "No contract - roots may be refused"), clamp (roots, days / 10-30, temperature, frost status), and next action (lift, protect, deliver). This replaces hunting across four desks.
- **Pre-lift dialog:** acres, sugar-potential band, tare-risk band, frost forecast, clamp free space, pass hours and a fuel/labour/wear total. Bands are labelled "estimate - settles at the co-op".
- **Clamp panel:** a fill gauge, days-in-clamp against the 10-30 window with the projected sugar/tare change per night, a frost-protection select (fleece / straw / active heat) showing each method's cost and covered frost band, and a Deliver button bounded to the contract window.
- **Settlement sheet:** tonnes delivered, sugar % and tare % each shown as band -> settled value, deductions, and net payment, with "Hold another clamp" and "Service the set".
- **Delivery date picker** bounded to the contract window, with out-of-window days disabled and the reason on each.

## Data and server needs

- The beet contract, clamp and settlement need one joined projection: contract terms from the marketing/co-op records, clamp state from `StorageLotView` (`clampCondition`, `elapsedHoldingDays`, `holdingWindowDays`, `holdingTempC`), and sugar/tare from the crop-quality path.
- `store_root_crop` already accepts `temperatureC`, `relativeHumidityPct`, `clampCondition` and `clampHoldDays` (`storage.ts:2797-2798`); the frontend needs a curated clamp form rather than raw arguments.
- A frost-protection method needs server support: today `protect_clamp` is one flat 1,200-cent action (`storage.ts:273-281`); the fleece/straw/heat choices and their frost bands are engine/catalog work.
- Sugar %, tare % and value factor must be published on the lot or settlement receipt (`SugarBeetQuality` is engine-internal; `crop-quality.ts:319-350`).
- Delivery against a contract needs a route/action that ties a clamp lot to the contract window; the pieces exist in marketing and storage but not as one verb.

## Accessibility

- Keyboard path contract -> lift -> clamp -> deliver; the action dialog traps and restores focus (`action-dialog.tsx:137,229-235`).
- Sugar and tare are numbers plus a plain sentence ("about 16% sugar, 6% tare - settles at the co-op"), never a bare coloured band.
- Units: `t`, `%`, `cwt`, `days`, `$`, `h`, `°C`; tabular figures in the settlement table.
- The clamp fill gauge and frost icon need text equivalents ("Clamp day 22", "Frost protection: none - at risk"), matching the meter pattern in `storage-desk.tsx:476-489`.
- Reduced motion is global (`styles/global.css:216,263-274`); the nightly sugar/tare delta must be readable as final values with motion off.
- At 360 px the clamp panel and settlement table stack with each label beside its number; the settlement table keeps a caption and column headers.

## Player mental model and learnability

- **Prerequisites:** the student has planted sugar beet, knows a co-op buys them, and can read a marketing contract.
- **Likely misconception:** lift and deliver are one step. Roots go to a clamp and must be held 10-30 days with frost protection, and sugar falls if held too long.
- **First success:** sign a co-op contract, lift one field into the clamp, protect it for a night, deliver, and read a settlement that shows sugar and tare becoming dollars.
- **Teaching order:** the contract -> the 42-day lead -> the lift -> the clamp window and frost protection -> delivery and settlement.
- **Safe practice:** refusals are non-destructive (roots unchanged, no cash moved), and the clamp panel previews sugar/tare change per night before holding.

## Usability risks

- **Lifting with no co-op contract** - prevention: the red contract state on the beet card; recovery: the contract card is one click from the refusal.
- **Holding the clamp past 30 days** - prevention: "Clamp day 31 - sugar loss accelerating" with a projected change; recovery: Deliver now.
- **Ignoring frost on an unprotected clamp** - prevention: a nightly "frost risk tonight - protect?" line with the effect of each choice; recovery: one-click protection.
- **Reading the three prices as one** - prevention: Buy, Used and Lease stay on separate labelled rows with the 42-day pill; recovery: the compare table repeats the chosen option.
- **A delivery date outside the contract window silently accepted** - prevention: the picker is bounded and disabled days state why; recovery: the nearest valid date is offered.
- **Reading sugar/tare bands as exact grades** - prevention: bands carry "settles at the co-op"; recovery: the settlement sheet shows the settled value beside each band.

## Emotional experience and pacing

- **Before:** a race against frost with paperwork to get right.
- **During:** careful lifting and a watchful clamp-holding phase, with a nightly decision.
- **After:** satisfaction at settlement; candid loss when tare or frost docks the pay.
- **Peak and ending:** the settlement sheet revealing sugar and tare is the peak; the paid amount is the ending. Remove the shock of a refused delivery.

## Juice and feedback moments

- **Lift pass** (level 2): roots count to the clamp weight and the clamp fill rises; reduced motion: discrete updates; sound: opt-in lifter chain (`lib/sfx.ts:43-48`).
- **Clamp night protected** (level 1): the frost icon flips from at-risk to protected with a text label; reduced motion: same; sound: none.
- **Settlement sheet** (level 2): tonnes, sugar %, tare %, deductions and net settle line by line; reduced motion: rows appear at once; sound: none.
- **No-contract warning** (level 1): the red contract state persists until signed; reduced motion: same; sound: none.

## Open questions

- Do students understand that beets must be held before delivery, or will they try to deliver directly?
- Is the 10-30 day clamp window a real decision, or a fixed wait with one right answer?
- Should the co-op contract be a hard gate, and does the UI say exactly what the engine does?

## Acceptance criteria

- [ ] A student can go from contract to delivered roots without touching JSON.
- [ ] The 42-day lead is shown before buying or leasing.
- [ ] Sugar-beet-only scope and 200 hp are enforced and explained.
- [ ] The no-contract state is visible and its consequence is real, not hidden.
- [ ] Clamp days and frost protection visibly change sugar/tare.
- [ ] The settlement sheet explains how sugar and tare became dollars.
- [ ] Refusals are specific and non-destructive.
- [ ] Service/repair/lay-up/resale are reachable and settle once.
- [ ] The AI trace can replay the same chain and show refusals.
- [ ] No raw clamp, contract or machine id appears on a player surface.

## Core dependencies (out of scope)

- Sugar percentage, tare and clamp quality math live in the engine (`crop-quality.ts:253-350`).
- Whether a missing co-op contract is a hard gate or only a fallback is a core rule question; the UI must show exactly what the engine does, not promise a stricter gate.
- Clamp frost-loss modelling, protection methods and delivery windows are engine-side.
