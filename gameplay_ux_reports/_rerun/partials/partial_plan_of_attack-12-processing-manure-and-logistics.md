# Partial plan of attack - Processing, manure & logistics

> Scope: the 13 partially-supported reports grouped because they share the Manure desk, the Processing desk, the packhouse/florist postharvest chain and the haul/settlement wizard. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): stable record kinds, typed manure/value-added/postharvest slices, Manure hub, line cards + aging ladder, batch wizard, destination board, florist bench.
- **Still open in this area**: No area report is below Partially supported. The remaining Phase 2/3 `[L]` items in this doc (processing line capacity planner, destination ranking) are still open.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

These are the farm's second-stage loops: turn a raw lot into a finished good, turn manure into storage, land or compliance, and move the result to a buyer. All three run through the same failure shape - the engine already computes levels, yields, shelves, fines, queues and grades, but the dashboard reduces them to one regex-filtered record list and a count badge. One identity fix (real record kinds and typed desk slices), one line-card component and one hub shell lift all 13 at once.

## Reports covered (13)

- **Manure storage & compliance (5):** `plan-prompt/manure-01-manure-pit.md`, `plan-prompt/manure-02-manure-lagoon.md`, `plan-prompt/manure-03-manure-stockpile.md`, `plan-prompt/manure-05-manure-management-plan.md`, `plan-prompt/manure-06-waste-duty.md`
- **Processing lines (7):** `plan-prompt/processing-01-cheese-line.md`, `plan-prompt/processing-02-butter-line.md`, `plan-prompt/processing-03-canning-line.md`, `plan-prompt/processing-04-freezing-line.md`, `plan-prompt/processing-05-curing-line.md`, `plan-prompt/processing-06-postharvest-lines.md`, `plan-prompt/processing-07-flower-grading-line.md`
- **Logistics (1):** `plan-prompt/logistics-01-feed-mill-receiver.md`

## Shared gaps

- **Record kinds never match.** `MANURE_KIND`, `STRUCTURE_KIND` and `PROCESSING_KIND` test `record.kind` (`manure-desk.tsx:16-22`, `processing-desk.tsx:13-17`), but records take their kind from the state key - `manureStorage.facilities[]` becomes `facility`, `windrows[]` becomes `windrow` (`src/_elysia/app/src/sessions/records.ts:77-92`). So the pit/lagoon/stockpile list, the compost line, the MMP badge and the spread wizard's storage picker all stay empty (manure-01/-02/-03/-05).
- **Computed observations are dropped.** `manureReadinessObservation` already produces `fillPct`, `daysToFull`, MMP flags and penalty (`src/farmbench/engine/observe.ts:3078-3100`, `3228-3265`), but `TurnContext` carries no manure slice (`src/_elysia/app/src/protocol.ts:1191-1219`); `DeskViews.valueAdded` and `.postharvest` are literally `unknown` (`protocol.ts:949-950`). Every member is a UI over data the server already has.
- **Every processing line is anonymous.** One regex-driven desk with identical hints for cheese, butter, canning, freezing, curing and flowers (`processing-desk.tsx:95-132`) - no line card, capacity gauge, shelf clock or next action (processing-01 through -05, -07).
- **The batch wizard cannot choose a line.** It takes the first matching process action (`processing-batch-wizard.tsx:33-35`), leaves `line_id` to the raw form, caps quantity by the lot instead of remaining daily capacity (`41-47`), and cannot compute yield or shelf because it echoes raw-lot fields (`processing-plan.ts:116-147`). Repeated verbatim across processing-01/-02/-03/-04/-05/-07.
- **One shelf threshold for six different clocks.** A single 7-day Inbox alert (`observe-alerts.ts:2110-2190`) treats butter's 45 days, cheese's 60, curing's 90, freezing's 180 and canning's 365 the same, with no kg at risk.
- **The sale quote disagrees with the settlement.** Saleable lots read the market register (`observe-views.ts:874-883`) while sale and settlement read the finished-good register (`markets.ts:171`, `market-channels.ts:514`) - a one-cent quote beside a real ticket (processing-01/-02/-03/-05).
- **The haul chain is three receipts with no board.** Pre-book estimate in the wizard, itemized settlement in the action dialog, ticket-versus-posted reconciliation in the desk (`settlement-desk.tsx:518-569`); no destination rows, truck card or reroute (logistics-01).
- **The two seven-day clocks are unlabelled.** Postharvest carries both a processing window and a shelf life (`postharvest.ts:163-180` versus `185`) and the alert only fires after the shelf life has passed (`observe-alerts.ts:2226-2260`) (processing-06).
- **The waste wheel is a number.** The Manure desk's only waste signal is `Open waste duties: N` (`manure-desk.tsx:257-278`); dead stock's 24-72 hour clock, notice-to-comply countdowns, the pollution rider and penalty history exist in the engine (`waste-system.ts:47-74`, `919-947`) but have no card, countdown or respond verb (manure-06).

## Shared foundations (build once)

- **Stable record kinds / real state-path reads.** Project `manureFacility`, `compostWindrow`, `manureApplication`, `processingLine`, `processingBatch` and `haulBooking` instead of regexing generic keys (`records.ts` + the two desk filters). Serves all 13; without it every card below renders empty.
- **Typed desk slices in `protocol.ts` + `sessions/observation.ts`:** a `ManureDeskView` (facilities with level/capacity/fill/daysToFull/freeboard/fine/condition, windrows, the `get_mmp_status` payload, applications by year, `massLedger`, waste facts), a typed `valueAdded` (lines, batches, finished lots, register price) and a typed `postharvest` (lines, graded lots, both clocks, grade). Serves all 13.
- **One line card + one aging ladder** (`src/_astro/src/game/processing-plan.ts` plus a shared component): identity, `used / capacity today`, oldest stock, shelf bar with per-line thresholds and kg at risk, next best action, lot inspector, read-only sale panel. Serves processing-01 through -05, -07.
- **One Manure hub shell** (`manure-desk.tsx`): Storage / Compost / Land return / Compliance tabs with the waste board header. Serves manure-01/-02/-03/-05/-06; the parent plan's windrow card lands in the Compost tab.
- **Settlement destination board** fed by `get_elevator_matrix` in `settlement-desk.tsx` and the haul wizard's first step. Serves logistics-01.
- **Batch wizard decision layer:** line selector, compatible-lot filter, capacity-capped quantity and a live preview before commit. Serves processing-01 through -05, -07.

## Plan of attack

**Phase 1 - Identity & foundations (P0)**

- `[L]` Project stable manure/processing record kinds and a typed `ManureDeskView`; render facility cards (pit, lagoon, stockpile) in a Manure hub with four tabs - gauge with number and word, freeboard band, days-to-full labelled `estimate`, overflow fine in dollars, condition, and `Haul / Spread / Compost` verbs. - serves: 3 (manure-01, -02, -03) and the shell for -05/-06
  - The gauge reads `7,200 / 9,000 kg · 80% - nearly full`, `full in 6 days` and `$120 fine if it spills`, with the 10% freeboard band drawn on it.
  - The Compost block shows turns `1/3`, cure `18/60 days`, finished kg estimate and a `Turn` verb enabled only after the seven-day interval; the empty state teaches the kind (`A stockpile is the cheapest start if you can spread often`) with a registration verb.
- `[M]` Typed `valueAdded` slice + shared processing line card: line name and kind, capacity bar, batches, oldest stock with shelf left, `Next best action`, lot inspector (source lot, made-on, age, shelf, kg, grade, register value) and a read-only sale panel. - serves: 6 (processing-01 through -05, -07)
  - The card reads `Blast freezer · 135 / 300 kg today · 2 batches · oldest 42 d · 138 d to expiry` with `Line used 45% today - idle capacity costs you` and `Next best action: freeze the 400 kg potato lot`.
  - The empty state names the missing input (`Freezer empty - harvest or buy a raw lot, then start a batch`), never `No processing records match`; the sale panel is read-only `$15.00/kg` with gate status (`lien`, withdrawal, phase) and `Release the lien` when blocked.
- `[M]` Batch wizard decision layer: line selector first (owned lines that accept the chosen raw product), lot picker filtered by compatibility and sorted by kg at risk or grade with disabled reasons, quantity capped at `min(lot kg, remaining capacity)`, and a live preview `1,200 kg milk -> 132 kg cheese · shelf 60 d · est. gross $X · cost $Y` with `estimate` tags on gross only. - serves: 6 (processing-01 through -05, -07)
  - A 500 kg choice on a 120 kg/day line can never silently become a 120 kg batch: the slider stops at remaining capacity and the line says `120 kg left today`.
  - The curing picker tags premium lots `suits curing` and shows an `est. gross` column so a bulk lot visibly earns less; the canning picker greys incompatible lots with a reason instead of a post-commit `UNKNOWN_PRODUCT`.
  - Confirm opens the processing form prefilled with `line_id`, `lot_id` and `quantity`, so the raw form is never the first place the line is chosen.
- `[M]` Shop -> Processing build card and build confirm: capital, kg/day, yield, shelf, price, a labelled payback estimate, `n of 6 processing lines`, cash before -> after, placement in Holdings, NAV line and `This cannot be undone quickly`. - serves: 5 (processing-01 through -05)
- `[M]` Settlement destination board: one row per receiver with name, commodity, capacity bar in words, distance, net estimate chip and `Open / Nearly full / Full today`; the feed mill pinned first as `Feed mill - 24 km`; `Best net / Closest` toggle with a reason line; truck card, booking card and a reroute card quoting the next receiver and its net difference. - serves: 1 (logistics-01)
  - A row reads `Feed mill · corn · 2,100 / 6,000 bu free · 15 mi · est. net $4,120 · Open`, with the estimate chip on net and the reason line `closest with room` on the top row.
  - Booking reserves the slot and drops the bar immediately; the truck card moves `Idle -> Queued` with position and ETA, and the ticket lands with a `Posted to cash` badge linked to its ledger line.
  - When the receiver fills, the error is replaced by `The feed mill is full today. Riverbottom elevator has room and is 12 mi further; net is $184 lower.` with `Reroute` and `Keep waiting`.

**Phase 2 - Compliance & waste (P0-P1)**

- `[M]` Manure Compliance tab: AU meter toward 500 with the threshold labelled, fee panel with `quoted` versus `charged` lines, deadline calendar, records vault with retention countdown, notice-to-action cards, and a Prepare/File flow with a draft (herd AU, storage AU, fields covered) and a receipt linked to the ledger. - serves: 1 (manure-05) plus the construction-review card at 1,000 AU for manure-02
  - Status card: `MMP required` or `SAFO exempt`, the AU count, a meter with the 500 line marked and one sentence of why (`620 AU of design capacity and herd`); when exempt the meter is the whole card and says how close the herd is.
  - Fee panel lines are each labelled `quoted` or `charged`: initial filing fee, annual fee with minimum and cap, and the late penalty as a percentage with the capped dollar amount.
  - Deadline rows for filing, annual update, fee due and construction review carry a date, days remaining, a status chip and one `Do it` action; a compliant state reads `Compliant - next update in 300 days` with the avoided penalty shown as a saving.
- `[M]` Waste duty board at the top of the hub: week header, `Overdue / Due soon / Clear` chips, rider pill, an urgent banner only when a dead-stock clock, notice deadline or spill is live, a duty table with expandable drawers, the weekly collection flow with receipt, the dead-stock countdown with disposal chooser, a notice card with days left and `Respond`, a rider card with premium, and a year-grouped penalty history. - serves: 1 (manure-06)
  - Duty rows group `Routine` (collection, containers, oil, tyres, twine, dust) and `Urgent` (dead stock, spill cleanup, manure storage, well decommission, noxious weeds); a row expands into interval, last done, cost, penalty and one primary verb.
  - The notice card reads `9 of 14 days left` with the fine per day; the dead-stock card keeps `Dispose now` enabled after the deadline and shows the late fine instead of hiding.
  - `Dispose now` offers the methods with costs (`Renderer $50`, `Compost $15 - needs a hot pile`) and an affected-animal list before a receipt.
- `[S]` Storage comparison and overflow response: a three-column Stockpile / Pit / Lagoon table (cost per kg of capacity, max capacity, overflow fine, exposure), an amber overflow banner carrying the posted fine and `Haul now`, and an upgrade nudge after the first overflow or a spreading-free winter. - serves: 3 (manure-01, -02, -03)
  - The lagoon card states once, in plain text, `A lagoon overflow is the largest manure fine in the game` beside the $180 line, with a seven-day level forecast strip labelled `projection` and `Pump to field` beside it.
  - The stockpile card adds a weather chip (`Rain due in 2 days - runoff risk`) only when the engine reports an exposure state, otherwise `runoff risk: not modelled`; the nudge reads `The stockpile is cheap, but it is exposed. Compare a pit.` with `Compare` and `Not now`.
- `[S]` Spread wizard gates: storage picker populated from facility records, one checklist row per setback with pass/fail and the required distance, winter status sentence, agronomic rate cap, nutrient preview labelled estimate, and Confirm disabled with the failing reason until gates pass. - serves: 3 (manure-01, -02, -03)
  - A row reads `Water / well - 42 m - pass`, `House - 60 m - fail, needs 90 m`; liquid manure above 500 AU shows the split snow/frozen windows before the player commits a lagoon spread.
  - A deliberate `Apply anyway` path explains the reduced efficacy and the recorded violation instead of silently confirming.

**Phase 3 - Packhouse, florist & trust (P1-P2)**

- `[L]` Packhouse card + pipeline: four line chips with capacity, `n of 8` header and the separate `n of 6` processing count, a `Harvest -> Wash/Pack -> Cool -> Grade -> Sell` strip with lot chips, a window timer labelled `processing window, not shelf life` (amber 3 / red 1), a grade ladder `cull - C - B - A - premium` with `was B -> now A`, a cooling "preserves, does not upgrade" card, an expired-window card with salvage sale, and a bottleneck flag. - serves: 1 (processing-06)
  - A lot chip carries `4 of 7 days left` and its grade letter; the selected chip names its valid next step, so no tool has to refuse with `ALREADY_GRADED`.
  - The expired card reads `The 7-day postharvest window closed - the lot can no longer be cooled or graded` with `Sell for salvage` and the kg/value reported; the bottleneck line reads `Bottleneck today: grader/sizer at 100%` with `queue, build another, or retire a line`.
- `[M]` Florist grading bench: bunch cards with a grade stamp and a reason line built from the snapshot (`A - stems 68 cm, 5 blooms, damage 2%`), a grade-mix bar, a cooler panel (`4 °C · decay 0.3 grades/week`), a read-only price ladder with the cull rule, a bouquet margin preview (inputs by grade, wrapper cost, output value, margin labelled estimate, compared with selling loose), and a per-grade shelf strip. - serves: 1 (processing-07)
  - The cooler panel says `Cooling preserves grade - it does not upgrade it` and warns `Bunches are wilting - cool them now`; the price board reads `Florist A $X/bunch · B $Y · C $Z · cull: compost only`.
  - Recipe cards for bouquet, wreath and dried lines show `inputs by grade · wrapper $X · output $Y · margin $Z`; a step not yet in the build is disabled with `Coming soon - research in progress`.
- `[S]` Per-line aging ladder component: thresholds cheese 15/5, butter 10/3, canning 45/10, freezing 30/7, curing 20/5, each with a bar, a sentence and `kg · $ at risk`; the same component drives the flower vase-life strip. - serves: 5 (processing-01 through -05)
  - Thresholds change the wording, not only the colour: `45 days left - a year is still a clock` for canning, `19 days - sell this butter` for the 3-day red band.
  - The spoiled lot is marked in the Processing list with its salvage value before the sale, so spoilage is not only Inbox prose.
- `[S]` Compare strip on the line card: the same lot priced across lines (`Canning 90% · $12/kg · 365 d` versus `Freezing 97% · $15/kg · 180 d`; butter versus cheese on milk; curing versus freezing), phrased as `which earns more for this lot?`. - serves: 3 (processing-02, -03, -05)
  - Cheese versus butter on 1,000 kg milk: `110 kg cheese at $85` beside `45 kg butter at $95`, so the dramatic butter ratio is taught as a trade, not a number in a prompt.
- `[S]` Manure after-action receipt and mass strip: `12,000 kg hauled pit -> Hill Quarter; 3,600 kg N credited; cost $340`, with `in · out · stored · unaccounted` so no store becomes a mystery number. - serves: 3 (manure-01, -02, -03)
  - The field nutrient card after an application names the efficacy factor when a gate was overridden, so the receipt and the field never disagree.

## Core dependencies

- `DeskViews.valueAdded` and `DeskViews.postharvest` are `unknown` (`src/_elysia/app/src/protocol.ts:949-950`) and have no frontend consumer: the line cards show an honest `awaiting projection` row until they are typed in `sessions/observation.ts`.
- Manure records arrive keyed by state path, not feature (`records.ts:77-92`): either project stable kinds or read the real state path; until then cards must say `no facility records received`, never an empty gauge.
- `get_mmp_status`'s full payload (effective AU, threshold, classification, fee quotes, cadence, construction review, retention) must be projected - the MMP tab shows `not yet published` for missing fields rather than guessing from record field names (`manure-plan.ts:96-100`).
- Waste notices are deliberately skipped by the record walk (`records.ts:17-30`) and need an explicit projection; notices cap at 100 (`observe-views.ts:31`) so the board must show the cap.
- Saleable-lot quotes must use the finished-good register (`observe-views.ts:874-883` versus `markets.ts:171`); until fixed the sale panel is read-only and labelled `quote may differ from settlement`.
- Delivery bookings are inferred from shared slot records (`integrity-plan.ts:293-327`) and there is no `cancel_delivery` engine path: the booking card shows status only, and `Cancel` appears once the path exists. Carry the `SLOT_FULL` payload into the reroute card.
- Stockpile weather exposure has no engine counterpart (`manure-storage.ts:558-700` is headroom-based): the card shows `runoff risk: not modelled` until the engine reports an exposure state.

## Quick wins

- `[S]` Aging ladder with per-line thresholds and kg at risk - five processing reports stop sharing one 7-day warning.
- `[S]` Spread wizard gates with a disabled reason - the three storage reports gain a real pre-commit check.
- `[S]` Overflow banner with the fine in dollars and `Haul now` - turns a Night-sweep surprise into a decision.
- `[S]` Compare strip on the line card - teaches canning versus freezing, butter versus cheese and curing versus freezing without a new screen.

## Exit criteria

- Re-run the group's 13 prompts; each verdict stays the same or improves, and `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py` regenerates the ledger.
- No manure storage card is empty while a facility record exists, and every gauge shows a number, a unit and a word (`80% - nearly full`) with estimates labelled.
- Every processing batch preview shows output kg, shelf days and an estimated gross before confirm, and can never exceed remaining daily capacity.
- The feed mill is named, not an id, and no destination row shows a receiver without its capacity and status.
