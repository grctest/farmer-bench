# Manure storage and weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/59-manure-storage-weather-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the physical facilities in good shape and the rule gates only partly legible. The Manure desk renders facility cards with a fill gauge, capacity in kg, fill % plus a plain `fillWord`, an overflow fine, freeboard kg and percent of capacity, condition %, and Haul / Compost / Spread buttons (`src/_astro/src/components/game/manure-desk.tsx:252-320`); its compost panel shows windrow age, turns against a required count, cure stage, a turn-due flag, "Turn due now" or "Next turn in N days", and a Turn button that explains why it is disabled (`manure-desk.tsx:470-616`). The land-return panel lists applications with kg, applied nitrogen and a setback-breach warning (`manure-desk.tsx:623-720`), and the spread wizard shows pre-commit setbacks and a winter-status line from `spreadWindow()` (`src/_astro/src/components/game/manure-spread-wizard.tsx:288-348`). Gaps: no weather-based spreading gate with a reason and next opening (setback distances are typed by the player, not published, `manure-spread-wizard.tsx:83-96`), no state-issued variance — `get_farm_plan_variance` reads the whole-farm plan, a different concept (`src/_elysia/app/src/sessions/observation.ts:1955-1957`, `src/_astro/src/game/action-fields.ts:495`) — no haul ticket showing a settled value, no overflow alert with date/amount/cause, no week outlook band for frozen/wet days, and no in-dialog application receipt. Facility ids and application ids are printed in `font-mono` (`manure-desk.tsx:261,527,657,704`).

## What the prompt asks for

- Facility cards showing design capacity, freeboard, fill fraction, MMP cadence and turn-due state for pits, lagoons and stackpiles.
- Daily herd accrual debited once when applied — never double-counted.
- Frozen/wet days closing spreading, with the winter ban's reason and next opening.
- A nightly overflow charge with cause and amount when a facility passes freeboard.
- Compost turns consuming labour and curing the pile; turn-due card says when and why.
- A haul that mints an already-settled lot; a bulk sale retires it without a second credit.
- Application gated by setbacks and winter rules unless a state variance exists — a caller boolean must never override the state.
- A planner with field and facility pickers, a bounded unit-labelled rate defaulted to the agronomic rate, and a date bounded to open days.
- An in-dialog receipt with volume drawn, N-P-K, cost, setback and gauge before → after.
- A week outlook of frozen/wet days with uncertainty; all refusals journaled.
- Accessibility: gauge as percentage + status word, icon + text gates, tabular units, 360 px stacked planner, 44 px buttons, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity, freeboard, fill, status word | partial | partial | partial | `src/_astro/src/components/game/manure-desk.tsx:252-280` shows capacity kg, fill % + `fillWord`, freeboard kg/% and condition %. |
| MMP cadence and turn-due | partial | partial | partial | `manure-desk.tsx:470-616` shows turns against `COMPOST_TURNS_REQUIRED`, turn-due flag and next-turn days; MMP is not rendered. |
| Daily accrual shown with source | no | no | no | No daily accrual line or history tab on the facility card (`manure-desk.tsx:252-320`). |
| Weather gate with reason and next opening | no | no | no | `manure-spread-wizard.tsx:345-348` says only "no winter restriction reported" or joins warnings; no next open day. |
| Winter ban / frozen ground block | partial | partial | partial | `spreadWindow(fieldRecord)` feeds `windowWarnings` (`manure-spread-wizard.tsx:97,141-145,345-348`); no disabled Apply with a written reason. |
| Overflow charge with date/amount/cause | partial | partial | partial | Facility card shows an overflow fine (`manure-desk.tsx:274`) and a stockpile exposure note (`:461`); no dated banner with charged amount. |
| Compost turn cost and cure step | partial | partial | partial | Turn button disabled with "Enabled after the N-day interval" (`manure-desk.tsx:567-587`); labour cost not on the card. |
| Haul mints a settled lot | partial | partial | partial | Haul button preselects `action: 'haul'` (`manure-desk.tsx:285-299`); no haul ticket with settled value. |
| Sale retires lot once | no | no | no | No double-credit guard or settled badge is rendered; `src/_astro/src/game/language.ts` has no such code. |
| State variance for winter/setback | no | no | no | `get_farm_plan_variance` is a whole-farm-plan reader (`observation.ts:1955-1957`, `action-fields.ts:495`), not a spreading variance. |
| Application receipt (volume, N-P-K, gauge) | no | no | no | No application-specific receipt; generic `ToolReceipt` (`src/_astro/src/components/game/action-dialog.tsx:1043-1129`) lacks these lines. |
| Week outlook of frozen/wet days | no | no | no | `src/_astro/src/components/game/weather-strip.tsx:173-186` has seeded day bands, no frozen/wet gate band. |
| Named pickers, no raw ids | no | partial | partial | `manure-desk.tsx:261,527,657,704` prints ids in `font-mono`; the wizard labels facility/field generically. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **No next opening for a blocked spread.** The wizard's winter status is a warning list (`manure-spread-wizard.tsx:345-348`); Apply is not disabled with "ground frozen - next open day in 3 days" as the prompt requires.
- **Setbacks are player-typed, not published.** `manure-spread-wizard.tsx:83-96` explicitly says "Setback distances are not published on the field record", so the UI cannot assert spatial plausibility; it notes "the engine still checks them" (`:315-318`).
- **No state variance.** The only variance tool is `get_farm_plan_variance` (`observation.ts:1955-1957`; `action-catalog.ts:1422-1427`), about the filed whole-farm plan. There is no variance state or picker for winter/setback applications.
- **No haul ticket.** `manure-desk.tsx:285-299` opens a generic action; no "already priced" note or settled value is shown, so a double credit cannot be visibly prevented.
- **No overflow event.** The fine exists on the card (`manure-desk.tsx:274`) but no banner names the date, charged amount and source line; no history tab explains a fill jump.
- **No in-dialog application receipt.** The wizard says nutrient totals are estimates (`manure-spread-wizard.tsx:176`) but there is no volume/N-P-K/gauge receipt stage.
- **No week outlook.** The weather strip refuses future-day verdicts (`weather-strip.tsx:163-169`), so a frozen/wet band with uncertainty is unavailable.
- **Raw ids.** Facility, windrow and application ids are printed (`manure-desk.tsx:261,527,657,704`) instead of named pickers.

## Proposed UX

- **Keep the Manure desk as the single hub.** Extend each facility card with a daily-accrual source line and a compact history row ("+12 kg/day from herd · −8,000 kg applied day 40") so fill changes are attributable, not mysterious.
- **Application planner with visible gates.** Reuse `ManureSpreadWizard` (`manure-spread-wizard.tsx:288-348`): field picker with acres and setback distance, facility picker, a bounded unit-labelled rate (t or mm) defaulted to the agronomic rate, and a date bounded to open days. Put a gate strip directly above Apply: weather state (frozen / wet / open), setback distances, variance status (none / requested / granted) and N-P-K — each with icon + text. A frozen day keeps Apply visible but disabled with "Ground frozen - next open day in 3 days" and an enabled "Queue for that day" alternative.
- **Variance as a labelled state, not a caller flag.** Show "Variance: none / requested / granted" beside the field with a request link; only a server-granted state enables a winter/setback application. Never read a caller boolean.
- **Haul and sale receipts.** When Haul is confirmed, show a ticket with load, destination, settled value and "This lot is already priced" (`manure-desk.tsx:285-299`); a sale retires the lot with a "settled - cannot be sold twice" badge.
- **Overflow banner.** A dated banner — "The lagoon overflowed on 8 Mar: 1,200 L charged at the disposal rate" — with the source line and a Haul action; the watch state appears before the storm (`manure-desk.tsx:443-470`).
- **Compost work order.** Keep the turn-due logic (`manure-desk.tsx:507-587`) and add labour per turn and cure step to the card, with a completion date in `work-orders-desk.tsx:222-248`.
- **Application receipt.** End the planner in a receipt with volume drawn, N-P-K delivered, cost, setback, variance and gauge before → after, plus `Do another field` (`action-dialog.tsx:1043-1129`).
- **Empty state:** "No manure stored. Animals fill the facilities; the first gauge appears with the first head."

## Data and server needs

- Project into the manure observation: daily accrual and last application per facility, `freeboardM`, `overflowEvent` with date/amount/rate/cause, `weatherGate` with state/reason/`nextOpenDay`, `varianceStatus` (server-granted), `setbackM` per field, `nutrientNpk`, `haulSettledValueCents` and `compostLabourPerTurn`. The server already publishes `freeboardKg` (`src/_elysia/app/src/sessions/observation.ts:1207`) and compost windrows (`manure-desk.tsx:470-616`).
- If no next-open-day verdict exists, say so explicitly rather than inventing one — the weather surface already states "Today only - the engine publishes no future-day verdict" (`weather-strip.tsx:163-169`).
- Make variance an engine-issued state published through `preview-details.ts:20-64` with seed redaction (`:8,30`); do not let `get_farm_plan_variance` stand in for it.
- Use named pickers from `src/_astro/src/game/entity-options.ts:171` for facilities and fields so ids stop appearing on cards (`manure-desk.tsx:261,657`).
- Never recompute volume drawn or nutrient credit in the client; the wizard already says the engine records the application (`manure-spread-wizard.tsx:176`).

## Accessibility

- Keyboard path: Manure desk → facility card → planner → gate strip → Review → receipt; focus the first field and restore to the facility on close (`action-dialog.tsx:282-285`).
- Fill gauge carries percentage + status word; weather gates are icon + text; volume, N-P-K and cash use tabular figures with units.
- Reduced motion: gauge settles without sloshing; the overflow banner appears statically (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: planner stacks gate, setback and nutrient lines with no horizontal overflow; Apply/Cancel ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the planner open; the fill gauge's name includes percentage and status word.
- Plain copy: add Freeboard, Variance and MMP to the glossary; Compost exists (`src/_astro/src/game/glossary.ts:596`) but these do not.

## Player mental model and learnability

- **Prerequisites:** animals produce manure; storage can overflow; spreading has rules; compost needs turning.
- **Likely misconception:** storage is free, and a hauled lot is a windfall. The gauge plus fine and the "already priced" ticket correct both.
- **First success:** applying manure to a field and watching the gauge drop with the nutrient line rise.
- **Teaching order:** gauge → apply → weather gate → haul → compost → variance → overflow.
- **Safe practice:** Practice mode with a small pit and no overflow risk in the first weeks.

## Usability risks

- **Double-counting a hauled lot** - prevention: "settled" badge and retire-on-sale; recovery: ledger shows one credit. No badge exists today.
- **Winter gate feels arbitrary** - prevention: reason and next opening shown; recovery: variance path. The wizard gives warnings only (`manure-spread-wizard.tsx:345-348`).
- **Overflow arrives unannounced** - prevention: watch state and freeboard warning (`manure-desk.tsx:443-470`); recovery: banner and Haul action.
- **Trust risk: fill jumps without a source** - prevention: accrual/application history; recovery: history tab. No history exists on the card.
- **Apply on a frozen day silently does nothing** - prevention: reason written on disabled Apply and queue alternative; recovery: journaled refusal.
- **Variance assumed granted** - prevention: labelled none/requested/granted row; recovery: request link.

## Emotional experience and pacing

- **Before:** routine confidence — the facilities are running.
- **During:** mild pressure as the wet season fills the lagoon; the planner stays calm (level 1).
- **After:** relief after a haul, or the sting of an overflow charge.
- **Peak and ending:** the peak is the pre-storm haul protecting freeboard; the ending is the nutrient/cash recap. Remove the feeling that storage is someone else's problem.
- Never celebrate an overflow avoidance as a jackpot; a quiet chip return is enough (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Application completes** (level 2): gauge drops and field nutrient chip rises; reduced motion: final numbers; sound: one spreader pass, opt-in.
- **Compost turn ready** (level 2): batch card marks the turn with the cure step; reduced motion: static; sound: pitchfork turn, opt-in.
- **Overflow avoided** (level 3, earned): watch chip returns to normal after a haul; reduced motion: static chip; sound: soft relief tone, opt-in.
- The overflow charge itself is level 0-1 with plain copy — no alarm styling.

## Open questions

- Should the disposal rate be visible before an overflow, or is the risk enough?
- How many facilities can one desk show before the gauges become noise?
- Is the variance a paperwork action or a work order, and who grants it in-game?
- Can a next-open-day be shown at all when the weather surface withholds future-day verdicts (`weather-strip.tsx:163-169`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each facility shows capacity, freeboard, fill fraction and status.
- [ ] Spreading shows the weather gate, its reason and the next opening.
- [ ] An application draws volume once and the gauge reflects it.
- [ ] A hauled lot settles once and cannot be re-credited.
- [ ] Overflow charges appear with a cause and amount.
- [ ] A winter or setback application requires a state variance, not a caller flag.
- [ ] No raw facility or field id appears; both are pickers and the rate is bounded, unit-labelled and defaulted.
- [ ] The weather gate, setback and variance status sit next to Apply before commitment.
- [ ] An application ends in a receipt with volume drawn, N-P-K and gauge before → after, and the gauge moves once.
- [ ] At 360 px the planner stacks with no overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the frozen-ground block and asserts the reason and next opening render.

## Core dependencies (out of scope)

- Fill, overflow, compost cure and nutrient content are engine storage models.
- Weather gating for frozen/wet days is engine weather; the UI displays the gate.
- Settled haul value and disposal rates remain engine economics.
- Variance issuance and setback rules are engine/compliance authority; the UI shows the resulting state only.
