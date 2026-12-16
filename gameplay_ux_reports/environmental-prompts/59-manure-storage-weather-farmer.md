# Manure storage and weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/59-manure-storage-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure desk is a real hub with facility gauges, freeboard, overflow fines, compost turn cards, a mass strip, MMP compliance and a guided spread wizard, but the winter/weather gate is blind, the variance path is invisible, the overflow has no post-spill cause banner, and the haul ticket, application receipt and season recap are missing.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/59-manure-storage-weather-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 221 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each facility shows capacity, freeboard, fill fraction and status | UNEXPECTED FAIL | Error: alerts are published · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-59-m-50d8b-d-fill-fraction-and-status-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-59-m-50d8b-d-fill-fraction-and-status-/error-context.md) |
| Spreading shows the weather gate, its reason and the next opening | gap holds | gap: the planner reads winter keys the field projection never publishes, so the winter line usually says there is no restriction - and there is no gate row with a reason and the next open day (manure-plan.ts:453-465); apply_manure also uses raw regional weather while compost uses field-local weather (N6) [assertion: Error: expect(locator).toBeVisible() failed] |
| An application draws volume once and the gauge reflects it | gap holds | gap: no post-application gauge readout proves a single volume draw - the guided spread ends in a form hand-off, not a receipt, and the gauge before -> after is never previewed (manure-spread-wizard.tsx:119-148); the apply path is stamped storageDrawn and settled once (stage 2), but it refuses stored manure when the herd pool is empty (N2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A hauled lot settles once and cannot be re-credited | gap holds | gap: no hauled lot ticket marks the lot settled - the settled value lives in the haul result and nowhere on screen, so a second sale cannot be refused as a double credit (manure-storage.ts:820-856); the engine does mint a zero-book-value settled lot and refuses a repeat with ALREADY_SETTLED (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| Overflow charges appear with a cause and an amount | gap holds | gap: the watch banner predicts a fine, but no post-spill banner ties an overflow to its facility, amount and date (manure-desk.tsx:1243-1285; manure-storage.ts:558-620); the Night fine is real (pit 12,000 / lagoon 18,000 / stockpile 8,000 cents) and is charged once per full episode (L8) [assertion: Error: expect(locator).toBeVisible() failed] |
| A winter or setback application requires a state variance, not a caller flag | gap holds | gap: there is no variance status row (none / requested / granted) and no request path, so the state-issued variance cannot be seen - a caller boolean is merely echoed as ignored (manure.ts:470-490); no tool writes the persisted variance at all (N5) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw facility or field id appears; both are pickers and the rate is bounded,… | gap holds | gap: facility cards print raw ids, and the planner has no bounded, unit-labelled, defaulted field/facility pickers - the rate defaults to 10 t and is not bounded to the field cap (manure-spread-wizard.tsx:56,97-100) [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| The weather gate, setback and variance status sit next to the Apply control before… | gap holds | gap: the planner review does not group the weather gate, setback and variance status beside Apply [assertion: Error: expect(locator).toBeVisible() failed] |
| An application ends in a receipt with volume drawn, N-P-K and the gauge before ->… | gap holds | gap: no application receipt reports volume drawn, N-P-K delivered and the gauge before -> after in the planner (manure-spread-wizard.tsx:119-148; manure.ts:740-800); compost application also credits nitrogen twice (N7) [assertion: Error: expect(locator).toBeVisible() failed] |
| A hauled lot shows settled and cannot be sold twice; overflow charges carry a cause and… | gap holds | gap: no hauled lot is marked settled and no overflow charge line exists with a cause and amount [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the frozen-ground block and asserts the reason and next opening render | gap holds | gap: the frozen-ground block ("ground frozen - next open day ...") does not render in the planner [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Each facility shows capacity, freeboard, fill fraction and status` fails before its gap marker: Error: alerts are published · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false.



### Notes

- `manage_manure` status publishes numeric `dailyGenerationKg` and `nightFillKg`, but `alerts` is not an array (`Array.isArray(...)` is `false`), so no facility alert list is in the payload.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Read each facility: capacity, freeboard, fill fraction, MMP cadence and turn-due state on every pit, lagoon and stackpile.
- Accrue daily manure from the herd and debit it once when applied, never double-counted.
- Respect the weather: frozen or wet days close spreading, with the winter ban's reason and the next opening.
- Avoid overflow: when the Night fills past freeboard, show the charge and its cause.
- Cure compost: turns consume labour and cure the pile; the turn-due card says when and why.
- Haul and export: a haul mints an already-settled lot; a bulk sale retires it without a second credit.
- Apply with gates: setback and winter applications pass only with a state-issued variance, never a caller boolean.
- Learn the cycle: the recap shows nutrients applied, export cash and the cost of overflow.
- Accessibility: gauge as percent plus status word, gates as icon + text, units and tabular figures, reduced motion, plain-language freeboard, variance and MMP.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Facility card: capacity, freeboard, fill, status | yes | partial | partial | `FacilityCard` (`manure-desk.tsx:240-323`) shows a fill gauge, kg of capacity, fill percent, status word via `fillWord`, days to full (estimate), overflow fine, freeboard and condition, fed by `desks.manure.facilities` (`protocol.ts:2487-2502`; `observation.ts:997-1105,3039`) |
| MMP cadence and turn-due | partial | partial | partial | Header badges show AU/fee (`manure-desk.tsx:1233-1241`); the compliance tab and `mmpMeter` read the MMP view (`manure-plan.ts:263-293`; `protocol.ts:2540-2570`); turn state lives in the compost tab (`manure-desk.tsx:501-565`) |
| Daily accrual, debited once | partial | partial | partial | The mass strip shows filled/applied/hauled/composted/clamp loss and stored now (`manure-desk.tsx:671-694`; `manure-plan.ts:342-364`); there is no daily accrual line |
| Weather gate with reason and next opening | no | partial | no | `spreadWindow` reads `ground_frozen`, `snow` and `winter` keys (`manure-plan.ts:453-465`) that the field projection never publishes (`observe-views.ts:3350-3440`); the engine applies the real rule only at submit (`manure-application.ts:135-160,195-290`; `manure.ts:461-530`) |
| Overflow charge and cause | partial | partial | partial | The watch banner predicts a fine at >=90% or <=7 days (`manure-desk.tsx:1243-1285`); the Night posts the fine and a notice (`manure-storage.ts:558-620`, fines `:88-93`); the WasteBoard lists ledger fines (`manure-desk.tsx:895-925`) but no banner ties an overflow to its facility and amount |
| Compost turn with labour and cure | yes | partial | partial | `CompostPanel` shows turns N/3, cure days, temperature, turn-due and Turn/Apply buttons (`manure-desk.tsx:469-620`); engine turn and cure at `manure-storage.ts:935-1070` |
| Haul and export settled once | partial | partial | partial | Haul is a button on the facility card (`manure-desk.tsx:280-315`); `haulManure` mints a settled lot (`manure-storage.ts:746-856`) and `sell_bulk_lot` retires it (`manure.ts:930`); no ticket says it is already priced |
| Apply with setback and winter variance | partial | partial | partial | The wizard previews nutrients and setbacks (`manure-spread-wizard.tsx:72-112,167-186`); the variance is state-issued (`manure-application.ts:178-193`; `manure-storage.ts:1071-1093`) and a caller boolean is echoed as ignored (`manure.ts:470-490`); no variance status row exists |
| Planner controls: pickers, bounded rate, default | partial | partial | partial | Field and herd are pickers and tonnes has a stepper (`manure-spread-wizard.tsx:188-281`); the rate defaults to 10 t and is not bounded to the field's agronomic cap (`:56,97-100`), and the date is not chosen at all |
| Recap: nutrients, export cash, overflow cost | no | no | no | `season-recap.ts` has no manure input; the mass strip is the only cycle view |
| Accessibility: gauge percent + word, gate icon + text | partial | partial | partial | `MetricGauge` gives `aria-valuetext` (`game-ui.tsx:136-196`); the winter line is plain red text (`manure-spread-wizard.tsx:343-348`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The weather gate is engine truth but not player truth: the planner's `spreadWindow` reads keys that are not in the field record, so the winter status almost always reads "no winter restriction reported" (`manure-plan.ts:453-465`; `manure-spread-wizard.tsx:343-348`).
- No next-opening day and no week outlook: the calibrated windows are explicit engine constants (`manure-application.ts:135-160`) but are never projected as days.
- The variance row is absent: the engine can read a persisted `emergency_dnr_variance` (`manure-application.ts:178-193`; `manure-storage.ts:1071-1093`), and nothing in the UI shows none/requested/granted or offers a request.
- Overflow is retrospective only through the ledger: the fine posting and `MANURE_OVERFLOW` notice (`manure-storage.ts:558-620`) never become a cause-and-amount banner on the facility card.
- The haul has no ticket: the settled value and "already priced" fact live in `haulManure`'s result (`manure-storage.ts:820-856`) and nowhere on screen.
- The guided spread ends in a form hand-off, not a receipt (`manure-spread-wizard.tsx:119-148`); the gauge before -> after is never previewed.
- The rate is a free tonne count with an arbitrary default, not the agronomic rate bounded to the field cap; the engine's cap is only seen in the apply result (`manure.ts:740-800`).
- The compost card re-derives turn interval and cure days from mirrored client constants (`manure-plan.ts:172-177`) instead of the engine view, a drift risk.
- No season strip reconciles nutrients applied, export cash and overflow cost.

## Proposed UX

- **Desk header:** keep the count badges but add a status strip - `2 facilities · 1 watch · 1 turn due · MMP due in 20 d` - where each chip focuses the matching card.
- **Facility card:** a vertical fill gauge with the freeboard line and capacity number, fill percent, status word (normal, watch, overflow risk, overflowing), condition, an accrual source line ("herd +340 kg/day · applied 120 kg today"), the overflow fine, and two verbs: Haul and Spread.
- **Week outlook strip:** seven days with frozen/wet icons, the spread gate per day, the ban reason ("snow-covered ground, Dec 21-Apr 1") and the next open day; uncertain days carry a dotted edge and an "unpublished" label rather than a guess.
- **Overflow banner:** distinct from the watch banner: "The lagoon overflowed on 8 Mar: 1,200 kg over capacity, $180 charged at the disposal rate" with the journal link and the haul/apply options beside it.
- **Application planner** (ChoreWizard then form): field picker with acres and setback distance, rate bounded to the agronomic cap with a `t` unit and the agronomic rate as default, date bounded to open days, N-P-K estimate rows, a weather gate row with reason and next opening, a variance row (none / requested / granted) with a request link, and a gauge `before -> after` preview.
- **In-dialog receipt:** volume drawn, N-P-K delivered, cost, setback check and the gauge before -> after - in the planner, not a toast.
- **Compost batch card:** age, cure percent, turn N of 3, labour per turn and a Turn button; a finished batch unlocks Apply with a field picker.
- **Haul ticket:** load, destination, settled value and the line "This lot was priced at haul; selling it again will not pay twice".
- **Season strip:** nutrients applied by field, cash from export and overflow cost, read from the mass ledger and fines, not recomputed.
- **Empty state:** "No manure stored. Animals fill the facilities; the first gauge appears with the first head."
- **Primary flow:** desk -> read gauges and the week gate -> apply (preview nutrients, setbacks, variance) -> gauge drops and the field line rises -> turn compost when due -> haul before freeboard is tight -> read the ticket.

## Data and server needs

- Publish the winter gate on the field or manure desk: `applicable`, `prohibited`, `reasons`, `basis`, `emergencyVariance` and the next open day from `manureWinterSpreadAssessment` (`manure-application.ts:195-290`), plus the persisted variance record.
- Add a variance request path (tool + record) and show its status beside the field; keep the caller boolean ignored (`manure.ts:470-490`).
- Add `snowCoverCm`, `groundFrozen` and the winter verdict to the field view so `spreadWindow` stops guessing (`manure-plan.ts:453-465`).
- Project structured overflow events: facility id, day, amount over capacity, disposal-rate cents and the notice id (`manure-storage.ts:558-620`).
- Add a haul ticket view: lot id, destination, settled value and a `settledAtHaul` flag (`manure-storage.ts:820-856`).
- Expose the agronomic rate cap on the field row and the default application rate; bound the planner input.
- Return the receipt fields from the apply result (`volumeDrawn`, N-P-K, cost, setback, gauge before/after) - most already exist in `applicationRules` and `nutrients` (`manure.ts:740-800`).
- Register `apply_manure` and `manage_manure` as curated actions so the wizard resolves them directly (`action-catalog.ts:2594-2688` currently routes them through the specialist fallback).
- Feed the recap from `massLedger` (`filledKg`, `appliedKg`, `hauledKg`, `windrowFeedKg`) and the overflow postings.

## Accessibility

- The fill gauge keeps its numeric percent and status word in the accessible name, following `MetricGauge`'s `aria-valuetext` (`game-ui.tsx:136-196`).
- The weather gate is an icon plus text ("frozen", "snow-covered", "closed") with the next open day, never an amber-only strip.
- Volumes use kg/t/L with tabular figures; nutrients keep N-P2O5-K2O labels and an explicit "(estimate)" suffix, as `nutrientPreview` already does (`manure-plan.ts:372-391`).
- Keyboard path: desk -> facility list -> card -> planner -> preview -> confirm, with focus restored to the facility card; the Turn button has a busy state.
- Reduced motion: the gauge snaps to its value and the overflow banner appears without shake; spread and turn sounds are opt-in.
- At 360 px the planner stacks the gate, setback and nutrient lines with no horizontal overflow; Apply and Cancel are 44 px.
- Axe reports no serious or critical violations on the manure desk with the planner open.

## Player mental model and learnability

- **Prerequisites:** animals produce manure, stored manure can overflow, spreading has rules, and compost must be turned.
- **Likely misconception:** "storage is free and a haul is a windfall" - a full lagoon costs a fine, and a hauled lot is already priced; the gauge and the ticket teach both.
- **First success:** applying manure and watching the facility gauge drop while the field nutrient line rises.
- **Teaching order:** gauge -> apply -> weather gate -> haul -> compost -> variance -> overflow, with the gate revealed only after the first application.
- **Safe practice:** practice mode with one small pit and no overflow risk in the first weeks, where the gate can be inspected without penalty.

## Usability risks

- **Double-counting a hauled lot** - prevention: the lot card says "settled at haul" and the sale retires it; recovery: the ledger shows one credit in the ticket.
- **The winter gate feels arbitrary** - prevention: the rule basis and the next opening sit beside the disabled confirm; recovery: the variance request path.
- **Overflow arrives unannounced** - prevention: watch state at 80% and a freeboard warning; recovery: the overflow banner with haul/apply verbs.
- **Trust risk: a fill number jumps with no source** - prevention: the card lists daily accrual and today's applications; recovery: a history tab back to the mass ledger.
- **An application on a frozen day takes a violation without warning** - prevention: the gate row shows the engine verdict before submit; recovery: the receipt names the efficacy cut and the recorded violation.
- **The variance is assumed granted** - prevention: the variance status is a labelled row (none, requested, granted) beside the field; recovery: the request link.
- **The rate is read as unrestricted** - prevention: the agronomic cap is shown and the input is bounded; recovery: the planner explains the cap.

## Emotional experience and pacing

- **Before:** routine confidence - the facilities are running and the herd is small.
- **During:** mild pressure as a wet week fills the lagoon and the freeboard line approaches.
- **After:** relief after a haul, or the sting of an overflow charge that is explained rather than mysterious.
- **Peak and ending:** the peak is the pre-storm haul that protects freeboard; the ending is the season strip of nutrients, export cash and overflow cost. Remove the feeling that storage is someone else's problem.

## Juice and feedback moments

- **Application completes** (level 2): the gauge drops to the settled value and the field nutrient chip rises; reduced motion: final numbers only; sound: one spreader pass, opt-in.
- **Compost turn ready** (level 2): the batch card marks the cure step with the labour line; reduced motion: static step; sound: one pitchfork turn, opt-in.
- **Overflow avoided** (level 3, milestone): the watch chip returns to normal after a haul; reduced motion: static chip; sound: a soft relief tone, opt-in.

## Open questions

- Should the disposal rate be visible before an overflow, or is the freeboard warning enough?
- How many facilities can one desk show before the gauges become noise?
- Is the variance a paperwork action, a work order or an advisor call?
- Does the herd accrual line teach conservation of mass better than a storage history chart?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each facility shows capacity, freeboard, fill fraction and status.
- [ ] Spreading shows the weather gate, its reason and the next opening.
- [ ] An application draws volume once and the gauge reflects it.
- [ ] A hauled lot settles once and cannot be re-credited.
- [ ] Overflow charges appear with a cause and an amount.
- [ ] A winter or setback application requires a state variance, not a caller flag.
- [ ] No raw facility or field id appears; both are pickers and the rate is bounded, unit-labelled and defaulted.
- [ ] The weather gate, setback and variance status sit next to the Apply control before commitment.
- [ ] An application ends in a receipt with volume drawn, N-P-K and the gauge before -> after, and the gauge moves once.
- [ ] A hauled lot shows settled and cannot be sold twice; overflow charges carry a cause and amount.
- [ ] A test names the frozen-ground block and asserts the reason and next opening render.

## Core dependencies (out of scope)

- Fill, overflow, compost cure and nutrient content are engine storage models (`manure-storage.ts`); the UI displays them.
- Weather gating for frozen or wet days is engine weather; the UI displays the gate and its reason.
- Settled haul value and disposal rates remain engine economics.
- Variance issuance is a regulator/state action; the UI can request and display it but never grant it.
