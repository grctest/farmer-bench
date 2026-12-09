# The spray-ticket writer farmer

## Verdict
**Playable with manual fallback** - most of the ticket schema is reachable in Manual, but Guided spray writes no ticket terms, no screen shows ticket completeness, stop status, or drift/stop pricing, and `mapRef`/`rateCardId`/`readBack` have no form field at all.

## Player loop
- Orient: crop stage, recent scouting, trafficability, wind/rain, buffers, sensitive neighbours, inventory, qualified operators, stop status.
- Write a complete ticket: setup fields, map ref, buffer, stop rule, rate card, read-back identity/day.
- Execute with a qualified operator and serviceable sprayer; watch the stop cutoff.
- Grade the instruction after settlement; pay breach charges when the ticket is violated; rebook after a safe stop.
- Compare complete versus vague tickets under the same seed and repeat the cycle.

## Required actions
- Reads/orientation: `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field`, `get_weather_forecast`.
- Ticket/booking: `spray_field` with setup and ticket fields; `activate_work_order`; `pause_work_order`, `resume_work_order`, `cancel_work_order`.
- Execution/verification: `verify_field` (`checkKind=spray_card`, `coverage_check`), `manage_sprayer`, `end_phase`, `advance_one_day`.
- Settlement: harvest/sale outlets to see residue/quality effects.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Book a spray | Yes (required only) | Yes (full schema) | Partial | Guided omits all optional ticket fields |
| Write buffer/stop rule/setup fields | No | Yes (under "More options") | Partial | `mapRef`, `rateCardId`, `readBack` absent from the form |
| Write map ref/rate card/read-back | No | No (keys not in the form schema) | Partial | Ticket identity cannot be recorded |
| Read stop status | No | Yes | Partial | Manual only |
| Read weather cutoff | Partial (HUD temp/rain) | Yes (weather card wind + windows) | Partial | Guided omits wind/work windows |
| Verify spray card/coverage | No | Yes (`verify_field`) | Partial | No Guided verification |
| Sprayer hygiene prerequisite | No | Yes (`manage_sprayer`) | Partial | No hygiene card |
| See ticket grade/breach price | No | Partial (tool result text) | Partial | No score or breach summary |
| Fixed-seed comparison | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools, but it cannot load this persona prompt, take over the session, or expose the ticket decisions in a reviewable way beyond logs and transcripts.

## Critical gaps
1. **Guided spray is a blank ticket.** The dialog renders field, product, rate, machine, and operator only. `bufferM`, `stopRule`, nozzle/pressure/boom/water volume, tank-mix ids, and `strict` are never shown, so the persona's ticket work is Manual-only. In Manual, most setup and buffer/stop-rule fields render under "More options", but `mapRef`, `rateCardId`, and `readBack` are not in the generated form schema at all.
2. **`mapRef`, `rateCardId`, and `readBack` are unreachable.** The dispatcher accepts them (the spray handler reads them), but the generated form schema for `spray_field` omits them; a frontend form override would restore the complete ticket vocabulary.
3. **No ticket completeness or instruction-quality readout.** `sprayTicketCompleteness` and `scoreSprayTicketInstruction` have no UI surface; the player cannot see how complete or vague the ticket is before or after submission.
4. **No stop-rule workflow.** `get_spray_stop_status` is Manual-only. There is no cutoff countdown, no "stop before the wind rises" check, and no way to see whether a breach was discovered only at completion.
5. **No breach pricing summary.** Stop-breach charges, rework hours, and complaint routing appear only as tool envelope text or ledger changes; the journal does not total them.
6. **No spray-card verification.** `verify_field` with `checkKind=spray_card` is Manual-only; the work-order picker exists there, but nothing prompts the player to run it after a pass.
7. **Sprayer hygiene is hidden.** `manage_sprayer` is a Manual tool with no status card; a contaminated or unregistered load blocks a pass with no prior warning.
8. **Weather context differs between modes.** The Manual WeatherCard shows wind, humidity, and spray/harvest/outdoor windows; the Guided HUD shows only high/low/rain.

## Recommended UX
- Add a **Spray ticket composer** to Guided: a collapsible section for setup and ticket fields, a completeness meter, the stop rule (wind/rain), buffer, map ref, rate card, and read-back confirmation (operator + day).
- Show `get_spray_stop_status` before booking and during execution, with a one-click "Stop and rebook" when the cutoff is at risk.
- After settlement, show a **ticket card**: completeness grade, drift multiplier, rework hours, breach charge, complaints, and the next action.
- Add `verify_field` (spray card/coverage) as a follow-up Guided action with the work-order picker.
- Add a sprayer-hygiene strip with `manage_sprayer` actions.
- Reuse the Manual WeatherCard work-window chips in Guided.

## Priority
**P1** - the ticket fields exist and Manual can write them, but the persona cannot be practiced or judged in Guided and gets no feedback loop for completeness or breaches.

## Acceptance script
1. Start Guided Farm, choose "Spray a field", and confirm the dialog has no ticket/setup fields.
2. Open Manual mode, pick `spray_field`, expand "More options", fill `mapRef`, `bufferM`, `stopRule`, `rateCardId`, and `readBack`; run `get_spray_stop_status` first and compare the cutoff with the weather card.
3. Submit the pass; confirm the result text is the only ticket-grade/breach feedback.
4. Run `verify_field` with `checkKind=spray_card` and the work-order id; run `manage_sprayer`.
5. Repeat the same pass with a blank ticket under the same seed and observe that the UI does not distinguish the two.
6. Open `/ai` and launch a run; confirm no persona selector or ticket review surface exists.

## Core dependencies (out of scope)
- No core tool is missing: `spray_field`, `get_spray_stop_status`, `verify_field`, and `manage_sprayer` all exist in `src/farmbench`.
- Known core issue from the scenario notes (not a frontend fix): T-01 blank/vague tickets book and run identically because `sprayTicketCompleteness` only prices drift and never gates booking.
