# Bulk milk tank - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-13-bulk-milk-tank.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Dairy desk shows tank temperature with teaching bands, cooler status, dump share and withdrawal, and the cooler actions exist, but there is no volume or headroom, no pickup scheduling, no dump confirmation, no temperature history and no cooler-failure recovery flow.

## What the prompt asks for

- Make the cold chain visible: volume, temperature, headroom, time-to-pickup and quality grade in one glance.
- Teach the thresholds that matter: 3 °C target, 4 °C safe maximum, 9 °C full dump.
- Make cooling failure a dramatic, recoverable event with a countdown rather than a hidden dice roll.
- Show the cost of lost milk as money, not just a log line.
- Keep tank condition, service, repair, winter lay-up and resale in the same asset page.
- Keep every pickup, dump and repair traceable in records.
- Provide a tank gauge widget, cooler-failure alert, pickup card, post-dump loss card, tank asset page, pickup scheduler, dump confirmation and records.
- Support a milk-room crew duty and a policy that may auto-dump only under an explicit rule, with every auto-dump logged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Volume, temperature, headroom, pickup ETA, grade at a glance | partial | partial | partial | Temperature gauge with bands, dump share and product units (`dairy-desk.tsx:143-195`); cooler badge (`120-130`); no volume, headroom, pickup or grade; AI calls in the transcript (`RunDetail.tsx:597-630`) |
| 3 / 4 / 9 °C thresholds taught | partial | no | no | Teaching bands at 4.5 °C cool and 10 °C warm with a note that the engine's dump and sale rules are the authority (`dairy-desk.tsx:156-160`; `dairy-plan.ts:1-41`); the 3 °C target and 9 °C dump are not stated in the UI |
| Cooling failure as a timed event | partial | partial | partial | `Cooler down` badge and count (`dairy-desk.tsx:79-82`, `241-275`); `Emergency cool the tank` and `Service the bulk-tank cooler` actions (`action-catalog.ts:313-332`); no countdown, projected dump time or triage card |
| Money cost of lost milk | partial | no | no | `dumpShare` is shown as a percentage only (`dairy-desk.tsx:53-58`, `164-167`); no litres or money lost |
| Tank asset page (condition, hours, calibration, repair) | partial | partial | partial | Generic machine dossier with condition, hours, service, calibration, repair, delivery and auction (`equipment-desk.tsx:758-1261`); thermostat calibration is a supported kind (`machinery-logistics.ts:120`); no tank-specific page |
| Schedule a pickup | no | no | no | No pickup tool exists; milk leaves through product sale tools (`action-catalog.ts:448-453`; `dairy-operations.ts:903-970`) |
| Dump with preview and confirmation | no | no | no | No dump action is exposed in the catalog; spoilage and dump are engine postings (`dairy-operations.ts:716-740`, `903-970`) |
| Persistent warming banner | no | no | no | Only a badge and a summary count; nothing persists on the dairy card |
| Records of temperature events, pickups, dumps, repairs | partial | partial | partial | Browser-local journal (`language.ts:117-153`); generic entity records (`records.ts:178-232`); no tank history |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No cold-chain surface.** There is a temperature gauge (`dairy-desk.tsx:149-155`), but no volume gauge, headroom, pickup ETA or grade forecast, and no temperature history.
- **Thresholds are not taught.** The 4.5/10 display bands (`dairy-plan.ts:14-16`) are deliberately wider than the engine's 4 °C cooling limit and 9 °C dump (`dairy-plan.ts:3-11`), so the player sees neither the 3 °C target nor the 9 °C consequence.
- **No failure triage.** A cooler failure produces a red badge, not a modal with Repair / Dump / Find pickup and a projected dump time.
- **No dump preview.** The player cannot see litres and dollars before a dump, and there is no explicit confirmation.
- **No pickup verb.** There is no pickup tool; milk settles through sale tools (`action-catalog.ts:448-453`), so the prompt's pickup scheduler must either map to a sale flow or wait for engine work.
- **Lost milk is invisible as money.** `dumpShare` is a fraction with no litres or currency value.
- **The tank has no page.** Condition, hours, thermostat calibration and repair are spread across the generic dossier and calibration table (`equipment-desk.tsx:979-1039`).
- **No full-tank next step.** The engine enforces the 2,000 L capacity (`dairy-operations.ts:530-587`), but the UI never warns before the block.
- **No auto-dump policy.** Nothing lets the player set or review a dump rule.

## Proposed UX

- **Tank widget** on the Dairy card: `1,340 / 2,000 L · 3.4 °C · pickup in 2 days`, turning amber with `Warming: 6.2 °C` above 4 °C and red above 9 °C.
- **Cooler-failure alert** as a focus-trapped card: `Cooler stopped - milk warming ~3 °C per tick`, the projected dump time, and three buttons: Repair, Dump, Find pickup.
- **Pickup / sale panel:** expected volume, grade band and payment estimate marked `est.`, truck availability and a confirm step.
- **Dump confirmation:** volume, reason chips (spoiled, wrong cow, contamination), money lost and a required confirm.
- **Tank asset page:** a volume gauge with fill marks, a temperature line chart with 3/4/9 °C bands, headroom, condition ring, hours, service due, cooler status and pickup ETA.
- **Records tab:** temperature events, pickups, dumps and repairs, each stamping the graph.
- **Primary flow:** the gauge warns -> the alert opens with a countdown -> repair, dump or pickup -> the result posts -> the graph shows the event and the inbox gets a receipt.
- **Labels and modes:** pickup grade and payment are a forecast marked `est.` until the settlement ticket; units are L, °C, h and currency. The Guided alert actions are `Human + advisor`, the Manual tank form is `Human`, an auto-dump policy is `Hybrid`, and a model's tank decisions in the AI cockpit are `AI`.

## Data and server needs

- Promote the tank status payload (`tankTempC`, litres, capacity, dumpShare, grade, bound machine) into a typed `BulkTankView` on the dairy projection instead of only a tool result (`animal-care.ts:2294-2330`).
- Expose tank volume from the engine helpers (`dairy-operations.ts:537-581`) and capacity (`530-535`), plus cooler capacity and required capacity, in `TurnContext` (`protocol.ts:1191-1219`).
- Project a temperature history (per-tick temperature and events) so the chart and the warming countdown share one source.
- Add a pickup or dump verb to the engine before the UI offers it; until then, link the tank card to the existing bulk sale tools and label the gap.
- Type the cooler-failure alert with its projected dump time and enabling actions, and route it to the inbox.
- Keep thermostat calibration in the calibration board (`machinery-logistics.ts:120`, `267-286`); if it is not consumed, show it read-only.
- Return typed preview details for cooling cost, dump loss and repair quote (`protocol.ts:1240-1248`).

## Accessibility

- The alert card traps focus with Repair / Dump / Find pickup in order; Escape returns to the dairy card.
- Temperature bands use labels and hatching as well as colour; the current value is always text.
- Reduced motion updates the graph without animation and keeps the `hum` indicator static (`global.css:216`).
- Numbers show L, °C, h and money; the time-to-dump estimate is spelled out (`about 2 ticks`).
- Screen-reader labels exist for the gauge and each chart band.

## Player mental model and learnability

- **Prerequisites:** the student knows milk must stay cold, that a tank has a capacity, and that a truck picks milk up.
- **Likely misconception:** cold milk stays cold by itself, or anything below 9 °C is fine. The bands are 3 °C target, 4 °C safe maximum and 9 °C automatic dump, and the grade drops before the dump.
- **First success:** schedule a guided pickup, watch the grade and payment post, and see the tank empty.
- **Teaching order:** the gauge and thresholds, pickup scheduling, the cooler-failure alert, dump as a last resort, then thermostat and calibration.
- **Safe practice:** a dump always previews volume and money lost and needs confirmation, and a rejected repair or failed auction changes nothing.

## Usability risks

- **Ignoring a warming tank until the 9 °C auto-dump** - prevention: a persistent banner, not a one-shot toast, plus a projected dump time; recovery: the alert card offers Repair, Dump or Find pickup.
- **Dumping a load that a pickup could have saved** - prevention: the dump confirmation shows the money lost and a pickup-calendar shortcut; recovery: the scheduler is one click away from the alert.
- **Letting the tank fill while milking continues** - prevention: a full tank blocks further milking; recovery: `Schedule pickup or dump` as the next step.
- **Trusting the grade estimate as final (trust)** - prevention: the pickup preview shows an expected grade band labelled `est.` with units L, °C, h and currency; mode labels as above. Recovery: the settlement ticket shows the settled grade and payment.

## Emotional experience and pacing

- **Before:** routine calm, with a glance at temperature and headroom.
- **During:** urgency when the cooler stops - a countdown and a real choice.
- **After:** relief on a saved load; an honest loss and a lesson if it dumped.
- **Peak and ending:** the cooler-failure alert is the peak; the pickup settlement or dump receipt is the ending. Remove the surprise of a silent dump.

## Juice and feedback moments

- **Pickup settles** (level 2): the tank gauge drains and the payment line posts; reduced motion: instant drain; sound: truck pump, opt-in.
- **Cooler-failure alert** (level 1): the modal card enters with the projected dump time and three actions; reduced motion: same, no entrance animation; sound: none.
- **Temperature graph event** (level 1): a warm segment is added to the trace; reduced motion: same; sound: none.
- **Dump confirmed** (level 1): the gauge empties and a loss line stamps the record; reduced motion: static; sound: none.

## Open questions

- Is the 4 °C grade penalty steep enough that students learn it before the 9 °C dump, not after?
- Can a pickup realistically arrive faster than the dump countdown, or does the alert need to say when it cannot?
- Is the warming rate per tick understandable without a thermometer explanation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can keep milk saleable for a season.
- [ ] The 3/4/9 °C thresholds and their meanings are explained in the UI.
- [ ] A cooler failure produces a visible countdown and at least two valid recovery actions.
- [ ] A dump always previews the lost volume and money and requires confirmation unless a player-set policy explicitly auto-dumps.
- [ ] A full tank blocks milking and offers pickup/dump.
- [ ] Every pickup, dump and repair appears in the journal and records.
- [ ] Retrying a failed pickup or repair does not double-post money.
- [ ] Tank condition is shown to affect cooling in the preview, not only in a hidden formula.

## Core dependencies (out of scope)

- The exact warming rate, cooler-capacity math, quality grades, milk prices and dump penalties are engine-owned; the UI surfaces their outcomes.
- Ambient-temperature influence must come from the engine; do not draw a weather-driven warming curve the simulation does not use.
- A dedicated pickup-scheduling verb and a player-initiated dump action must exist in the engine before the UI can offer them; today milk settles through sale tools.
- Thermostat calibration exists only if the engine consumes it; otherwise show temperature status as read-only.
- Auction fees, depreciation and repair quotes are engine economics.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **No cold-chain surface.** There is a temperature gauge (`dairy-desk.tsx:149-155`), but no volume gauge, headroom, pickup ETA or grade forecast, and no temperature history. - still open
  - **Thresholds are not taught.** The 4.5/10 display bands (`dairy-plan.ts:14-16`) are deliberately wider than the engine's 4 °C cooling limit and 9 °C dump (`dairy-plan.ts:3-11`), so the player sees neither the 3 °C target nor the 9 °C consequence. - still open
  - **No failure triage.** A cooler failure produces a red badge, not a modal with Repair / Dump / Find pickup and a projected dump time. - still open
  - **No dump preview.** The player cannot see litres and dollars before a dump, and there is no explicit confirmation. - still open
  - **No pickup verb.** There is no pickup tool; milk settles through sale tools (`action-catalog.ts:448-453`), so the prompt's pickup scheduler must either map to a sale flow or wait for engine work. - still open
  - **Lost milk is invisible as money.** `dumpShare` is a fraction with no litres or currency value. - still open
  - **The tank has no page.** Condition, hours, thermostat calibration and repair are spread across the generic dossier and calibration table (`equipment-desk.tsx:979-1039`). - _likely addressed - verify_ (wave: "calibration state")
  - **No full-tank next step.** The engine enforces the 2,000 L capacity (`dairy-operations.ts:530-587`), but the UI never warns before the block. - still open
  - **No auto-dump policy.** Nothing lets the player set or review a dump rule. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
