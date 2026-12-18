# Heat milk cold chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Milk room already puts a unit-bearing bulk-tank gauge, an engine-mark text line, a band word, dump share, cooler status, paid cool/service/bind verbs and a milk sale gate in front of the player (`src/_astro/src/components/game/dairy-desk.tsx:58-63,84-87,113-135,155-183,280-302,320-331`; `src/_astro/src/game/dairy-plan.ts:15-40,47-80,347-380,402-520`). The strongest current evidence of the *missing* loop is equally concrete: the gauge is passed no `min`/`target` marker even though `MetricGauge` supports them (`dairy-desk.tsx:161-167` vs `src/_astro/src/components/common/game-ui.tsx:153-156,169-172,199-203`); the teaching bands are explicitly "display guidance, not engine limits" (`dairy-desk.tsx:168-175`); there is no hourly trend, no hours-in-danger, no dump dialog with a reason and volume, no kWh cooling preview, and no milk-specific quality-discount ticket before the sale. The engine owns cooling, dumping and settlement (`src/farmbench/engine/dairy-operations.ts:176-180,635-643`), so the UI can only honestly attribute and receipt what the engine publishes.

## What the prompt asks for

- Ambient heat, tank temperature and cooling capacity on one card, with an hour-by-hour trend rather than one reading.
- The day's warming attributed to ambient heat and to cooling, so the player learns what drives it.
- A dump as a real loss with a named reason, a bounded volume and a receipt — never a silent disappearance.
- Quality scored in plain terms, with the discount rows visible on the preview ticket before the sale.
- A cooling action that previews the temperature drop, the power cost in kWh and the duration, then changes the tank state.
- A pickup-slot picker that places collection against the heat curve, with no typed raw time.
- Warnings for a tank above the safe band, a failing cooler, a pickup after the heat peak and an impending forced dump.
- A plain statement when no action can end a cooler failure, instead of a toggle that does nothing.
- Work-order truth: who is on the tank, whether the evening check is covered, and what happens if cooling is automatic.
- Keyboard/dialog path, tabular units, 360 px reflow, 44 px targets and axe-clean with the dump dialog open.
- A season recap that totals milk lost, discounts paid and cooling spend.
- Brief Manual forms and AI-cockpit views with tank/cooler/dump deltas and rejected reasons.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable only through a generic gauge, row, gate or log; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank temperature with units | yes | partial | partial | `src/_astro/src/components/game/dairy-desk.tsx:155-177` `MetricGauge value={row.tankTempC} max={20} unit=" °C"`; `src/_astro/src/components/game/animals-desk.tsx:1079-1131` second thermometer. Manual/cockpit see the same herd fields through generic forms and `src/_astro/src/components/ai/live-output.tsx:71-99` logs. |
| Band word and engine marks | yes | partial | no | `dairy-desk.tsx:162,170-171`; `src/_astro/src/game/dairy-plan.ts:15-40,47-80`. The teaching bands are display-only (`dairy-desk.tsx:171-174`); engine marks are `tankTargetC`, `tankSafeMaxC`, `tankFullDumpC` (`dairy-plan.ts:51-59`). |
| Hourly trend / sparkline | no | no | no | No tank series exists; the only sparkline in the client is market closes (`src/_astro/src/components/game/market-desk.tsx:306,433`), and `src/_astro/src/game/market-teach.ts:40,127-130` is market-only. |
| Safe-band and dump markers on the gauge | partial | partial | no | `MetricGauge` supports `min`/`target` and `aria-valuetext` (`game-ui.tsx:153-156,169-172,190-203`), but `dairy-desk.tsx:161-167` passes neither. Visual ticks exist only on the animals-desk thermometer (`animals-desk.tsx:1099-1121`). |
| Hours in the danger zone | no | no | no | Not written by the projection; `dairy-plan.ts:347-380` publishes milk units and dump share only. |
| Cool action with temperature preview and kWh | partial | partial | partial | `action-catalog.ts:556-564` "Emergency cool the tank" and `dairy-desk.tsx:280-302` expose the verb; "Paid cool-down" copy only (`:559`). No kWh in the client except irrigation (`src/_astro/src/game/water-plan.ts:241`). |
| Cooler state and failure honesty | yes | partial | partial | `dairy-desk.tsx:84-87` distinguishes not-reported/down/working; `dairy-plan.ts:458-479` and `src/_astro/src/game/language.ts:253-257` provide plain failure codes. |
| Dump reason, volume and receipt | partial | no | partial | Dump share and a warn line (`dairy-desk.tsx:58-63,180-183,325-331`; `dairy-plan.ts:471-479`); no dump dialog, no bounded volume, no reason step. Engine dump rules are `src/farmbench/engine/dairy-operations.ts:635-643`. |
| Quality band and discount before sale | partial | partial | no | Generic `gradeDiscountCents` label (`src/_astro/src/game/settlement-preview.ts:88-118`) and lot quality (`src/_astro/src/game/lot-quality.ts:39-255`); no milk-specific discount rows on a preview ticket. |
| Milk sale gate and cold-chain status | yes | partial | partial | `dairy-plan.ts:402-520` blocks on standstill/quarantine/withdrawal/milk-hold/cold-chain/buyer-test; `src/_astro/src/components/game/sale-gate-banner.tsx:48-141` renders it. |
| Collection timing against heat | no | no | no | Codes exist (`src/_astro/src/game/language.ts:261-266`), but no slot picker or clock; `game-ui.tsx:724-739` `ClockKind` has no collection. |
| Disabled action with a visible reason | partial | partial | n/a | `dairy-desk.tsx:287-299,398-415` `disabled={!action.available} title={action.reason ?? action.description}` plus an explicit copy line at `:412-415`. |
| Empty / not-reported states | yes | partial | partial | `dairy-desk.tsx:22-23,155-158,281-284,320-324,352-354,392-395`; `dairy-plan.ts:22-26,364-366,372-374` never treats a missing temperature or unit as zero. |
| Journal / receipt / inbox | partial | partial | partial | Generic `ToolReceipt` and `aria-live` receipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1095,1065`); `src/_astro/src/components/game/journal-panel.tsx:39,99-109,654-656`. No dairy-specific dump receipt. |
| Season recap of milk lost / discounts / cooling | no | no | no | Recap weather is rain, gap, regime, heat dome (`src/_astro/src/game/season-recap.ts:393-452`); no dairy loss ledger. |
| Raw tool names / ids on player copy | no | partial | partial | Gate remedies are raw tool strings (`dairy-plan.ts:412,421,455,467,477,487` → `sale-gate-banner.tsx:116-127`), "Parlour next step" prints `enablingTool` (`dairy-desk.tsx:266-270`), and herd ids are `font-mono` (`:118,357-372`). |

## Gaps

- **The tank has no history.** The current gauge is one reading with a 0–20 °C display scale (`src/_astro/src/components/game/dairy-desk.tsx:161-175`); nothing shows the rising curve, the hour of the last check, or how much of the rise is ambient versus a weak cooler. The prompt's "watch the warming honestly" cannot be satisfied without a published series.
- **The safe band is text, not a marker.** `MetricGauge` already draws `min` and `target` with `aria-valuetext` (`game-ui.tsx:153-156,169-172,190-203`), but the dairy desk passes neither (`dairy-desk.tsx:161-167`). The player reads "safe max" in a sentence at `:170`, so the number and the gauge do not encode the same fact.
- **Two different temperature vocabularies.** The desk says "cool at or below 4.5 °C, warm at or below 10 °C, critical above 10 °C" and immediately calls this "display guidance, not engine limits" (`dairy-desk.tsx:171-174`), while the engine's own marks are target/safe max/full dump (`dairy-plan.ts:9-13,51-59`) and cooling OK is ≤4 °C with full dump at ≥9 °C. A student can read a "warm" tank as safe when the engine is about to dump it.
- **Dump is a state, not a decision.** Dump share is rendered as a percentage and a badge (`dairy-desk.tsx:180-183,357-362`); there is no dialog that names the litres, the reason (too warm, failed cooling, engine-forced), the value lost and the quality that goes with them, and no receipt that stays until dismissed. The engine applies dump and spoilage at settlement (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1257-1288`), so the UI currently reveals the cost too late.
- **Cooling has no deal.** The catalog says "Paid cool-down... sized to the day's ambient heat" (`action-catalog.ts:556-564,566-574`), but the preview never shows the expected temperature drop against the safe band, the kWh, or the duration. kWh exists only for irrigation/energy views (`water-plan.ts:241`, `season-recap.ts:557`).
- **Collection is invisible.** `language.ts:261-266` has collection codes and `action-catalog.ts:421-430` a `collect` verb, but no pickup-slot picker and no clock (`game-ui.tsx:724-739`), so the player cannot move collection earlier against the heat curve.
- **Quality discount is generic.** `settlement-preview.ts:88-118` labels `gradeDiscountCents`, and `lot-quality.ts:965-986` knows the 4 °C livestock cold-chain ceiling, but no milk-specific ticket shows litres, quality band, base price, discount rows and net before the sale.
- **Remedies leak tool names.** Gate remedies such as `manage_livestock action:standstill_status` and `manage_dairy` (`dairy-plan.ts:412,421,455,467,477,487`) reach player copy through "Next step: {block.remedy}" (`sale-gate-banner.tsx:116-127`) and "Parlour next step" (`dairy-desk.tsx:266-270`).
- **No recap.** Season end reports rain, regime and heat dome (`season-recap.ts:393-452`) and counted decisions (`season-recap.tsx:241-250`), not milk lost, discounts paid or cooling spend.
- **Target sizes are below 44 px.** Dairy action buttons are `size="sm"` (`dairy-desk.tsx:287-291,398-405`) → `h-7` (28 px), and dialog buttons use `sm`/`xs` (`action-dialog.tsx:452-467,1127-1131`) → 28/24 px (`src/_astro/src/components/ui/button.tsx:21-31`).

## Proposed UX

- **Keep the Milk room; add a trend inside it, not a new desk.** Above the existing gauge (`dairy-desk.tsx:155-177`) draw an hour-by-hour temperature line with the safe band shaded and a dashed full-dump line, both fed by engine marks. Under it: `Tank 9.4 °C · up 2.1 °C since the morning milking · 3 h above the safe band (estimate)`. When the engine publishes no series, show `Trend not published — last reading at day N`, never a flat invented line.
- **Give the gauge its markers.** Pass `min={tankTargetC}` and `target={tankSafeMaxC}` into `MetricGauge` (`game-ui.tsx:138-207`) so the visual and the text at `dairy-desk.tsx:170` agree, and extend `aria-valuetext` to `9.4 °C, target 3 °C, safe max 7 °C, estimate`.
- **Cooling as a deal + receipt.** Open the existing `dairy-cool-tank` action (`action-catalog.ts:556-564`) with a read-only tank row (herd + litres, never an id), a cooling-setting select and a duration stepper in hours. Before Review show one block: `Expected tank 5.1 °C (estimate) · 2.4 kWh · 3 h · cooler load after: available`. The dialog already has step/preview/receipt stages (`action-dialog.tsx:115,477,1043-1095`); the receipt repeats the settled temperature, kWh and hours in danger.
- **Dump as an explicit, explained loss.** Add a Dump action that opens the same dialog with `Dump {litres} L (bounded by saleable litres, default at-risk litres) · reason: 4 h above the safe band · lost value ~$X (estimate) · quality goes with it`. Require a reason select and an acknowledgement for the irreversible case (`action-dialog.tsx:787-797` is the existing acknowledgement pattern). The receipt stays on screen with volume, reason, lost value and a link to tank history; the journal line is the same sentence.
- **Collection slot picker.** Add a pickup-slot picker to the tank panel with each slot's heat band, e.g. `14:00–16:00 · hot band · collection after peak`, and show the chosen slot against the trend line. No typed time, no raw code.
- **Preview ticket for milk.** Reuse `preview-ticket.tsx:141-193` and `settlement-preview.ts:88-118` with milk rows: litres, quality band, base price, `Grade discount`, `Cold-chain discount`, net. Label rows as estimates until the sale settles.
- **Failure state, not a dead toggle.** When the cooler is down and no service is available (`dairy-plan.ts:458-479`; `language.ts:253-257`), the control reads `Cooler down — no service crew today. Dump preview is available` and links to the service action; never show a cooling toggle that does nothing.
- **Crew line.** On the tank panel add `Evening check: covered by <name>` or `Evening check: uncovered — the next check is day N`, sourced from the work-order view, so cooling automation and gaps are visible.
- **Recap `Dairy` block.** Add one row group: litres saved, litres dumped, cooling kWh spent, discounts paid, forced dumps — each with its settled number and an estimate where the engine only projects.
- **Plain remedies.** Replace `enablingTool` strings with words ("Service the cooler", "Bind a tank") via `toolLabels`, and keep the raw value in a dev-only detail.
- **Primary flow:** Dairy card → notice the trend crossing the band → open Cool or Dump → read the deal → confirm → read the receipt → check the sale ticket → find the line again in the recap.

## Data and server needs

- Publish a tank reading series with `hour`, `tankTempC`, `basis: 'settled'|'estimate'`, `ambientHeatC`, `coolerOn` and `hoursAboveSafeBand`; keep the current single reading for the gauge. Do not derive a temperature curve on the client.
- Project `tankTargetC`, `tankSafeMaxC`, `tankFullDumpC` and `dumpShare` as typed members of `HerdView` (`src/_elysia/app/src/protocol.ts:3935-3967`) instead of relying on the `[key: string]: unknown` index signature at `:3966`; herds currently pass through unchanged (`observation.ts:5978-5980`).
- Expose a named `dumpQuote`: `litres`, `reasonCode`, `reasonText`, `lostValueCents`, `qualityBand`, each unit-bearing, through `previewDetails` (`src/_elysia/app/src/sessions/preview-details.ts:20-64`, caps at `:4-8`). Keep seed keys redacted (`:8,30`).
- Expose a named `coolingQuote`: `expectedTempC` (estimate), `kWh`, `durationHours`, `coolerAfter`; today only generic tool details exist.
- Project pickup slots with heat bands and a collection clock; `ClockKind` currently has no such kind (`game-ui.tsx:724-739`).
- Add milk discount rows with reasons to the sale preview and receipt, using the existing `MoneyValue`/`MoneyState` vocabulary (`game-ui.tsx:270-294`) and `receiptLinesFromDetails` basis labels (`settlement-preview.ts:31-50`).
- Add a dairy decision record (cool/dump/hold, litres, reason, cost) so the recap can compare; keep it under the 14-field record cap (`src/_elysia/app/src/sessions/records.ts:167,216-232`) or give it its own typed view.
- Redaction: tank and milk values are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:26-45` and never expose operator identity in a student-facing receipt.

## Accessibility

- Keyboard path: Dairy card → tank gauge → Cool/Dump/Collection → Review → Confirm → Receipt. `useFocusTrap` wraps focus and restores it on close (`src/_astro/src/hooks/use-focus-trap.ts:7-59`); the dialog fills `role="dialog" aria-modal` with labelled/described text (`action-dialog.tsx:307-316`).
- Escape currently opens a discard prompt only when the form is dirty and never on the receipt (`action-dialog.tsx:262-271`). Add an unconditional Escape-to-close with a discard confirmation when dirty, and verify focus returns to the tank card.
- Names match visible content: the dump button must read `Dump 320 L`, not `dump_milk`; the gauge's `aria-valuetext` must include the band and estimate marker (`game-ui.tsx:190-198`).
- Colour is never the only carrier: band, cooler state and dump status already use words (`dairy-desk.tsx:84-87,155-177`), keep that in the new trend and ticket.
- Tabular figures and units are already used for °C, %, L, kWh and money (`dairy-desk.tsx:177-257`; `game-ui.tsx:177`); keep them on every new number and label estimates visibly.
- Reduced motion: the existing `prefers-reduced-motion` block disables `.fb-rise`, `.fb-stamp` and `animate-*` (`global.css:216-236`); the trend and gauge must snap to final values under it, with the text summary still present.
- 360 px: the tank panel and dump dialog must stack in one column with no horizontal overflow. Current buttons are 28/24 px (`button.tsx:21-31`); give Cool, Dump and Collection `min-h-11` (44 px) targets.
- Axe: not run in this static pass. Scan the new dialog for duplicate ids, unlabelled selects, colour-only band meaning, and the receipt live region (`action-dialog.tsx:1065`).

## Player mental model and learnability

- **Prerequisites:** milk spoils when warm, cooling costs power, and a colder tank protects value. The player has already seen a gauge and a money receipt.
- **Likely misconception:** the tank is either cold or broken. The trend and the "up 2.1 °C since morning" line break the idea that one reading is the whole story; the hours-above-band counter shows a slow slide.
- **First success:** cooling just before collection and seeing the quality band hold on the preview ticket.
- **Teaching order:** tank reading → ambient heat → cooling deal → collection timing → dump → quality discount, all on one warm afternoon.
- **Safe practice:** Practice mode with a small tank; the dump is previewed and can be cancelled before it settles, and an engine-forced dump is always announced first.

## Usability risks

- **A dump happens with no explanation** - prevention: the dialog names reason, litres and lost value before commit, and every forced dump is announced (`language.ts:253-257`); recovery: the receipt and tank history keep the timeline.
- **A predicted tank temperature is read as measured** - prevention: label the cooling effect `estimate` with its horizon (`game-ui.tsx:180-187`); recovery: the settled reading replaces it and the difference is shown on the receipt.
- **The cooler looks fine when it is not** - prevention: distinguish `Cooler status not reported`, `Cooler down`, `Cooler working` (`dairy-desk.tsx:84-87`) and show the trend after a cooling run; recovery: offer service or a second unit.
- **A cooling action is disabled with no visible reason** - prevention: keep the control with `title={action.reason}` and a plain line (`dairy-desk.tsx:412-415`); recovery: link straight to service or bind-tank.
- **Trust risk — the gauge and the sentence disagree** - prevention: feed both from the same engine marks and render the markers on the gauge (`dairy-plan.ts:47-80`; `game-ui.tsx:169-203`); recovery: one "Engine marks" line remains authoritative.
- **Missing temperature read as 0 °C** - prevention: `dairy-plan.ts:22-26` already treats undefined as `no-reading`; keep that in the trend and ticket; recovery: show the last reported day and its source.

## Emotional experience and pacing

- **Before:** vigilance — a hot day and a full tank, with time to act.
- **During:** focused pressure as the line climbs and the choice narrows to cool, move collection or dump.
- **After:** relief when the milk is saved; a clean, unsentimental accounting when it is dumped.
- **Peak and ending:** the save just before collection is the peak; the monthly recap is the ending. Remove shame from an honest dump — it is a cost, not a failure of character.

## Juice and feedback moments

- **Tank line crosses the safe band** (level 1): the gauge marker turns amber and the band word changes; no motion during the decision; reduced motion: static band change; sound: none.
- **Cooling completes** (level 2): the gauge descends to the settled value and the safe-band marker holds; reduced motion: final value and a short highlight; sound: a soft cooling hum, opt-in.
- **Dump settles** (level 2): the litres leave the tank and a quiet receipt line remains; no celebration; reduced motion: static receipt; sound: none.
- **Heat wave ends** (level 3, rare and earned): the recap counts litres saved and lost once; reduced motion: static recap; sound: a short warm tone, opt-in.

## Open questions

- Should the trend show a predicted temperature for the next hours, and with what uncertainty band? The engine currently publishes only marks and the current reading.
- Is the dump decision better placed on the tank card or on the milk sale screen, given that quality is discovered at settlement?
- How much of the quality scoring must be explained before the first sale for a discount to feel causal rather than arbitrary?
- Can a student distinguish "display guidance" bands from engine limits without a dedicated legend?

## Acceptance criteria

- [ ] A student can complete cool, collection and dump without reading JSON, a tool name or a herd id.
- [ ] Every expensive or irreversible action has a preview and a confirmation, and every dump states its reason and volume.
- [ ] The result is visible in the journal/inbox and inspectable from a receipt that stays until dismissed.
- [ ] The dairy card shows tank temperature, its trend and ambient heat before the tank passes the safe band.
- [ ] A cooling action previews temperature effect, kWh and duration as estimates, then settles the gauge.
- [ ] Every dump names its reason and volume, is bounded by saleable litres, defaults to at-risk litres and leaves a receipt.
- [ ] The quality discount appears on the preview ticket before the sale is confirmed.
- [ ] A cooling failure with no available action is stated plainly and links to service; no inert toggle is shown.
- [ ] Tank, cooling setting and pickup slot are pickers; no raw time or tank id is typed.
- [ ] No raw tool name or JSON appears in the gate remedy, the "next step" line or the receipt.
- [ ] Missing temperature and missing units render as not-reported, never 0.
- [ ] At 360 px the dairy card and dump dialog have no horizontal overflow, actions are 44 px targets, and axe reports no serious/critical violations with the dialog open.
- [ ] A test names the behaviour: a dump names its reason and volume and its receipt survives a re-render, and cooling estimate reconciles to the settled temperature.

## Core dependencies (out of scope)

- The dairy tank tick, ambient-heat wiring, cooling physics, dump thresholds, quality scoring and milk settlement are engine behaviour; the UI displays and attributes them (`src/farmbench/engine/dairy-operations.ts:176-180,635-643`).
- The nightly herd pass owns tank temperature and milk movement; the UI previews and reports, it does not simulate.
- Weather generation decides the hot days; the UI attributes them.
- Any value the engine does not publish — an hourly series, a quality discount before settlement, a collection slot — keeps an honest unavailable state rather than a client estimate.
