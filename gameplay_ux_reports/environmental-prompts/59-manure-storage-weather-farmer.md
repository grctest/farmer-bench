# Manure storage and weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/59-manure-storage-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Manure desk exists with MMP/compliance badges and a guided spread wizard, but the pit and lagoon records never reach the desk, the winter spread gate is not wired to real weather, and the overflow receipt, haul ticket and compost turn are absent from the player surface.

## What the prompt asks for

- Read each facility: design capacity, freeboard, fill fraction, MMP cadence and turn-due state on every pit, lagoon and stackpile.
- Accrue daily manure from the herd honestly and debit it once when applied - never double-counted.
- Respect the weather: frozen or wet days close spreading, with the winter ban's reason and the next opening.
- Avoid overflow: when the Night pass fills past freeboard, show the overflow charge and its cause.
- Cure compost: turns consume labour and cure the pile; the turn-due card says when and why.
- Haul and export: a haul mints an already-settled lot; a bulk sale retires it without a second credit.
- Apply with gates: setback and winter applications pass only with a state-issued variance - a caller boolean never overrides the state.
- Learn the cycle: the recap shows nutrients applied, cash from export and the cost of overflow.
- Accessibility: the gauge reads as a percentage and a status word, gates are icon + text, units and tabular figures, reduced motion, plain-language freeboard/variance/MMP.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Facility card: capacity, freeboard, fill, status | no | partial | no | `records.ts:78-90,184-231` projects facilities as kind `facility`; `manure-desk.tsx:16-18,195` filters on `record.kind`, so they never reach the desk; `gaugeFor` (`manure-desk.tsx:97-108`) would read `levelKg`/`capacityKg` if they did |
| Daily accrual, debited once | partial | partial | no | One herd-authoritative pool fills storage (`manure-storage.ts:558-566`) and reconciles (`:446-470`); the desk shows a stored-volume badge (`manure-desk.tsx:260-264`) with no accrual/debit history |
| Weather gate with reason and next opening | no | partial | no | Engine rule `MANURE_WINTER_RULES` (`manure-application.ts:142-160`) and `manureWinterSpreadAssessment` (`:205-290`); `spreadWindow` (`manure-plan.ts:209-221`) looks for `ground_frozen`/`snow`/`winter` keys that `projectFieldBlocks` never publishes (`observe-views.ts:2732-2840`) |
| Overflow charge and cause | no | partial | no | Night pass posts the fine and a `MANURE_OVERFLOW` notice (`manure-storage.ts:558-620`, fines at `:89-93`); notices are skipped from records (`records.ts:17-30`) and no component reads them; only the freeboard alert reaches the journal (`observe-views.ts:4411`, `journal-panel.tsx:346-361`) |
| Compost turn with labour and cure | no | partial | no | Constants `manure-storage.ts:102-109`; turn/apply `:935-1070`; turn-due alerts `:1240-1265`; the desk prints a windrow text line only if a matching record exists (`manure-desk.tsx:279-285`), and windrow records are kind `windrow` |
| Haul and export settled once | partial | partial | no | `haulManure` mints a `saleSettled` lot (`manure-storage.ts:746-856`); `sell_bulk_lot` retires it (`manure.ts:930`); no ticket says the lot is already priced, and the lot appears only as a market row |
| Apply with setback and winter variance | partial | partial | partial | Wizard previews nutrients and setbacks (`manure-plan.ts:160-207`, `manure-spread-wizard.tsx:67-88`); variance is engine-only (`manure-application.ts:183-192`, `manure-storage.ts:1071-1093`); `emergency_dnr_variance` is still a caller arg (`manure.ts:385-390,481`) |
| Calibrated setbacks | partial | partial | no | UI uses generic 30 m water / 90 m house (`manure-plan.ts:187-207`); engine has water-class setbacks (`manure-application.ts:560-573`) |
| Guided spread wizard reaches confirm | no | partial | no | `manure-spread-wizard.tsx:59,89-92` requires `apply_manure` in the action list, but `action-catalog.ts` never defines it, so step 1 cannot advance |
| MMP cadence readout | partial | partial | no | `mmpStatus` reads record fields (`manure-plan.ts:91-116`) and header badges show AU/fee (`manure-desk.tsx:269-277`); `mmpCadenceView` (`manure-storage.ts:1289+`) appears only through alerts |
| Season recap of nutrients, export cash, overflow | no | no | no | `season-recap.ts` has no manure/nutrient/overflow inputs; `day-recap-dialog.tsx` shows overnight deltas only |
| Accessibility: gauge percent + word, gate icon + text | partial | partial | no | `MetricGauge` has labels and `aria-valuetext` (`game-ui.tsx:45-82`); gate warnings are red text only (`manure-spread-wizard.tsx:140-147`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The storage facilities are on the farm but not on the desk: `EntityRecordView` names the nested `facilities` array's entries `facility` (`records.ts:85-90,218-223`), and `ManureDesk` filters `MANURE_KIND` against `record.kind` only (`manure-desk.tsx:16-18,195`), so no gauge, no capacity badge and no structure count appear.
- `manureReadiness` already projects per-facility `fillPct` and `daysToFull` (`observe.ts:3228-3288`, published at `:3672`), but `buildDesks` has no manure key (`observation.ts:606-650`), so the dashboard discards it.
- The winter gate is engine truth but not player truth: `spreadWindow` guesses from field record keys (`manure-plan.ts:209-221`) that the field projection does not carry, so the planner almost never warns.
- Overflow is silent: the fine and notice are posted in `advanceManureStorageNight` (`manure-storage.ts:558-620`) but the notice code is unread; the player sees only cash move.
- The turn-due card does not exist: `manure-cured`/`manure-turn-due` alerts are strings (`manure-storage.ts:1240-1265`) with no turn button, labour hours or cure percent.
- Hauling has no ticket: the settled value and "already priced" fact live only in `haulManure`'s data (`manure-storage.ts:820-856`).
- The variance path is invisible and still caller-addressable (`manure.ts:385-390`); the UI can neither show nor request one.
- The guided spread cannot reach review (`manure-spread-wizard.tsx:89-92`) because `apply_manure` is not a catalog action, and the confirm is a form hand-off, not a receipt (`:94-112`).

## Proposed UX

- **Manure desk head:** keep the count badges, but add a status strip - "2 facilities · 1 watch · 1 turn due · 1 compliance deadline" - where each chip opens the matching card.
- **Facility card:** a vertical fill gauge with the freeboard line, capacity in kg/t, fill percent, a status word (normal, watch, overflow risk, overflowing), condition, daily accrual and today's draws; the source line reads "herd 340 kg/day · applied 120 kg today".
- **Week outlook strip:** seven days of frozen/wet icons with the spread gate per day, the winter-ban reason ("snow-covered ground, Dec 21-Apr 1") and the next open day; uncertain days carry a dotted edge.
- **Application planner:** field, rate, tonnes, N-P-K estimate rows, water-class setbacks, the weather gate and a variance chip ("no state variance for this year - request one").
- **Compost batch card:** windrow age, cure percent, turn N of 3, labour per turn and a Turn button; the finished state unlocks Apply with the field picker.
- **Haul ticket:** load, destination, freight, settled value and the line "This lot was priced at haul; selling it again will not pay twice".
- **Overflow banner:** "The lagoon overflowed on 8 Mar: 1,200 L over capacity, $180 charged at the disposal rate", with a journal link and the haul/apply options beside it.
- **Season strip:** nutrients applied by field, cash from export and overflow cost, read from the mass ledger, not recomputed.
- **Empty state:** "No manure stored. Animals fill the facilities; the first gauge appears with the first head."
- **Primary flow:** Manure desk -> read gauges -> check the week gate -> apply (preview nutrients, setbacks, variance) -> gauge drops and the field line rises -> turn compost when due -> haul before freeboard is tight -> read the ticket.

## Data and server needs

- Add a `manure` slice to `DeskViews` from `manureReadiness` (`observe.ts:3228-3288`): facility id, `fillPct`, `daysToFull`, freeboard kg, watch state, MMP flags and penalty cents.
- Map `manureAlerts` (`manure-storage.ts:1168-1280`) and `MANURE_OVERFLOW` notices into a stable alert list so the journal can render cause and amount.
- Project `mmpCadenceView` (`manure-storage.ts:1289+`): `planFiled`, `annualUpdateDue`, `overdueYears`, `overduePenaltyCents`, `penalizedUnpaidYears`.
- Carry `manureWinterSpreadAssessment` (`manure-application.ts:205-290`) into the field row or an apply preview: `applicable`, `prohibited`, `reasons`, `basis`, `emergencyVariance`, plus the next open day.
- Expose variance records and a request tool; remove the bare `emergencyDnrVariance` boolean from the apply schema or label it as ignored (`manure.ts:385-390,481`).
- Register `apply_manure` and `manage_manure` in `action-catalog.ts` so the wizard's `actions.find` (`manure-spread-wizard.tsx:59`) resolves and the desk's quick actions include apply/haul/turn.
- Return a haul receipt (`ManureHaulRecord` fields plus lot `saleSettled`) and a compost receipt (`finishedKg`, `lostKg`, `labourHours`) through the tool result envelope.
- Feed the recap from `massLedger` (`filledKg`, `appliedKg`, `hauledKg`, `windrowFeedKg`) and the overflow ledger postings.

## Accessibility

- The fill gauge keeps a numeric percent and status word in the label, not colour alone; `MetricGauge`'s `aria-valuetext` pattern is the baseline (`game-ui.tsx:45-82`).
- The weather gate is an icon plus text ("frozen", "snow-covered", "closed") with the next open day, never an amber-only strip.
- Volumes use kg/t and L with tabular figures; nutrients keep N-P2O5-K2O labels and an explicit "(estimate)" suffix as `nutrientPreview` already does (`manure-plan.ts:160-179`).
- Keyboard path: desk -> facility list -> card -> planner -> preview -> confirm, with focus restored to the facility card; the turn button is a normal button with a busy state.
- Reduced motion: the gauge snaps to its value and the overflow banner appears without shake; sound is opt-in for spread/turn.

## Player mental model and learnability

- **Prerequisites:** animals make manure, stored manure can overflow, spreading has rules, compost must be turned.
- **Likely misconception:** "storage is free and a haul is a windfall" - a full lagoon costs a fine, and a hauled lot is already priced.
- **First success:** applying manure and watching the facility gauge fall while the field nutrient line rises.
- **Teaching order:** gauge -> apply -> weather gate -> haul -> compost -> variance -> overflow.
- **Safe practice:** a practice week with one small pit and no overflow, where the gate can be inspected without penalty.

## Usability risks

- **Double-counting a hauled lot** - prevention: the lot card says "settled at haul" and the sale retires it; recovery: one ledger credit shown in the ticket.
- **The winter gate feels arbitrary** - prevention: show the rule basis and the next opening beside the disabled confirm; recovery: the variance request path.
- **Overflow arrives unannounced** - prevention: watch state at 80% and a freeboard warning; recovery: the overflow banner with haul/apply verbs.
- **Trust risk: a fill number jumps with no source** - prevention: the card lists daily accrual and today's applications; recovery: a history tab back to the mass ledger.

## Emotional experience and pacing

- **Before:** routine confidence - the tanks are running and the herd is small.
- **During:** mild pressure as a wet week fills the lagoon and the freeboard line approaches.
- **After:** relief after a haul, or the sting of an overflow charge that is explained rather than mysterious.
- **Peak and ending:** the peak is the pre-storm haul that restores freeboard; the ending is the season strip of nutrients, export cash and overflow cost. Remove the feeling that storage is someone else's problem.

## Juice and feedback moments

- **Application completes** (level 2): the gauge drops to the settled value and the field nutrient chip rises; reduced motion: final numbers only; sound: one spreader pass, opt-in.
- **Compost turn ready** (level 2): the batch card marks the cure step and the labour line; reduced motion: static step; sound: one pitchfork turn, opt-in.
- **Overflow avoided** (level 3, milestone): the watch chip returns to normal after a haul; reduced motion: static chip; sound: a soft relief tone, opt-in.

## Open questions

- Should the disposal rate be visible before an overflow, or is the freeboard warning enough?
- How many facilities can one desk show before the gauges become noise?
- Is the variance a paperwork action, a work order, or an advisor call?
- Does the herd accrual line teach the conservation of mass better than a storage history chart?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each facility shows capacity, freeboard, fill fraction and a status word.
- [ ] Spreading shows the weather gate, its reason and the next opening.
- [ ] An application draws volume once and the gauge reflects it.
- [ ] A hauled lot settles once and cannot be re-credited.
- [ ] Overflow charges appear with a cause and an amount.
- [ ] A winter or setback application requires a state variance, not a caller flag.
- [ ] The season strip reconciles nutrients applied, export cash and overflow cost.

## Core dependencies (out of scope)

- Fill, overflow, compost cure and nutrient content are engine storage models (`manure-storage.ts`); the UI displays them.
- Weather gating for frozen or wet days is engine weather; the UI shows the gate and its inputs.
- Settled haul value and disposal rates remain engine economics.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The storage facilities are on the farm but not on the desk: `EntityRecordView` names the nested `facilities` array's entries `facility` (`records.ts:85-90,218-223`), and `ManureDesk` filters `MANURE_KIND` against `record.kind` only (`manure-desk.tsx:16-18,195`), so no gauge, no capacity badge and no structure count appear.
  - `manureReadiness` already projects per-facility `fillPct` and `daysToFull` (`observe.ts:3228-3288`, published at `:3672`), but `buildDesks` has no manure key (`observation.ts:606-650`), so the dashboard discards it.
  - The winter gate is engine truth but not player truth: `spreadWindow` guesses from field record keys (`manure-plan.ts:209-221`) that the field projection does not carry, so the planner almost never warns.
  - Overflow is silent: the fine and notice are posted in `advanceManureStorageNight` (`manure-storage.ts:558-620`) but the notice code is unread; the player sees only cash move.
  - The turn-due card does not exist: `manure-cured`/`manure-turn-due` alerts are strings (`manure-storage.ts:1240-1265`) with no turn button, labour hours or cure percent.
  - Hauling has no ticket: the settled value and "already priced" fact live only in `haulManure`'s data (`manure-storage.ts:820-856`).
  - The variance path is invisible and still caller-addressable (`manure.ts:385-390`); the UI can neither show nor request one.
  - The guided spread cannot reach review (`manure-spread-wizard.tsx:89-92`) because `apply_manure` is not a catalog action, and the confirm is a form hand-off, not a receipt (`:94-112`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
