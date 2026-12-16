# Silo heating and warm wet grain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine already prices nightly heating loss with an itemised notice, publishes grain-versus-oilseed thresholds internally, and offers aeration and drying through `manage_storage`, but the dashboard shows only risk flags and raw hours - no threshold, no equilibrium preview, no projected flag and no season reconciliation.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.e2e.ts` · 13 expected · 2 unexpected · 0 flaky · 293 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The Bin card shows moisture, temperature, ambient conditions, wet hours and the heating… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-66-s-f2360-e-threshold-in-force-named-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-66-s-f2360-e-threshold-in-force-named-/error-context.md) |
| The oilseed threshold is shown distinctly for oilseed lots, and a grain lot never… | gap holds | gap: no threshold is displayed at all, so the lower oilseed line is never shown distinctly from the grain threshold; SH-1: the oilseed gate is selected from a handling class stamped only at bin entry, so a wet canola lot in a wagon is judged by the grain gate, and SH-3 makes the 15 C oilseed line meaningless without a reading [assertion: Error: expect(locator).toBeVisible() failed] |
| The nightly loss is posted as itemised bushels with a reason, once per affected night | gap holds | gap: the storage desk carries only a heating risk badge and a wet-holding flag - the Night pass does debit bushels and value and posts an itemised SILO_HEATING notice with the realised cents (stage 3), but no desk readout shows the 0.2%/night projection before the debit, and the wet-holding spoilage notice is a bare number [assertion: Error: expect(locator).toBeVisible() failed] |
| Aeration previews whether tonight's air can help, and the settled flag state is posted… | gap holds | gap: there is no Aeration card at all - nothing previews whether tonight's air can help or posts the settled flag state; SH-3: grain temperature never drifts toward ambient, so the only weather-driven writer is aeration itself and a humid-night verdict has no honest input to compare [assertion: Error: expect(locator).toBeVisible() failed] |
| The season summary reconciles heating losses against aeration and drying costs | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-66-s-6a503--aeration-and-drying-costs-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-66-s-6a503--aeration-and-drying-costs-/error-context.md) |
| Where the engine does not publish a value (for example a live threshold for a mixed… | gap holds | gap: unpublished bin values are omitted from the bin chip entirely instead of rendered as an explicit "not available" state; SH-2: a staged wet lot without a structure id is absent from the storage view altogether even while the Night pass shrinks it [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or bin id appears in the aeration dialog; bins and lots are… | gap holds | gap: there is no aeration dialog; bins are listed by raw lot id and structure id with crop and moisture, and no flag word is offered as a picker label [assertion: Error: expect(locator).toBeVisible() failed] |
| Fan hours are bounded, unit-labelled and defaulted from tonight's equilibrium;… | gap holds | gap: no fan-hours input exists, and the bin strip carries moisture only - temperature and bushels have no unit-labelled readout; the tool defaults airflow hours to 24 and caps them at 24, so a bounded, defaulted control would have something real to show [assertion: Error: expect(locator).toBeVisible() failed] |
| The preview shows the projected flag, hours and cost before Confirm, and the receipt… | gap holds | gap: there is no aeration preview with a projected flag, hours and cost, and no receipt with the settled flag and moisture; SH-4: the silo_heating event is a dead proposal, so no projected flag has an event to settle against [assertion: Error: expect(locator).toBeVisible() failed] |
| The projected flag is visually distinct from the current flag; a missing sensor read… | gap holds | gap: only a single heating badge exists - there is no projected flag beside the current one, and a missing moisture read simply disappears from the chip; SH-6: the structure wetHolding badge means "has a limit", not "at the limit", so even the current flag cannot distinguish a safe wet lot from one past its window [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the Bin card chips wrap with no horizontal overflow, targets are 44 px, and… | gap holds | gap: no aeration dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target [assertion: Error: every target is at least 44 px tall] |
| A test names the behaviour: aeration on a humid night previews "will not help", the… | gap holds | gap: no aeration preview exists to say "will not help", no settled flag state is posted, and no Night loss is itemised in the desk; SH-1: a pre-bin oilseed lot would also preview against the wrong gate [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The Bin card shows moisture, temperature, ambient conditions, wet hours and the heating…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..
- **New truth** - `The season summary reconciles heating losses against aeration and drying costs` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The Bin card test times out after 20 s clicking `getByRole('dialog', { name: 'Farm office' }).locator('[data-slot="card"]').filter({ hasText: 'Storage records' }).getByRole('button', { name: /L-001/ }).first()`; the snapshot shows L-001 only as a list item under `Bins & dryer` and as table rowheaders (e.g. `Harvest lots for diesel`), never as a button.
- The `Season recap` dialog never opened: `getByRole('dialog', { name: 'Season recap' })` is absent from the accessibility tree after `advanceDay` (`element(s) not found`, 20 s timeout) and the snapshot shows no dialog.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A Bin card with lot moisture, grain temperature, ambient temperature and humidity, wet-holding hours, the heating flag (Clear, Watch, Heating), the threshold in force and stored bushels.
- The oilseed threshold shown distinctly, and a grain lot never shown the oilseed line.
- The nightly bushel loss posted as a number with a reason, once per affected night, never a vague spoilage notice.
- Aeration or drying that visibly changes persisted conditions and clears the flag when it should.
- An Aeration dialog with bin picker, fan-hours input defaulted to tonight's equilibrium hours, a target select, air conditions, fan cost and a projected flag state.
- An honest statement when tonight's humid air cannot help, before the fan is run.
- A projected flag visually distinct from the current flag.
- A season summary that reconciles heating losses against aeration and drying costs.
- Preventive routine: checking bins after warm humid days and running the fan before the flag appears.
- Honest unavailable states for a missing sensor read - never 0% moisture.
- Accessibility: chips wrap at 360 px, 44 px targets, flag and band as text plus icon, tabular figures, reduced motion, plain-language wet-holding/equilibrium/aeration, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card with moisture, temp, wet hours, flag | partial | partial | partial | The storage slice forwards moisture, grain temp, wet hours/limit, heating risk and oilseed (`observe-views-slices.ts:236-260`); the passport lists them (`lot-quality.ts:424-427,470-505`); there is no bin card and no flag word beyond a hint |
| Threshold in force (grain/oilseed) | partial | partial | partial | Thresholds exist (grain 20% / 20 °C / 24 h, oilseed 15% / 15 °C / 12 h, `storage-logistics.ts:1029-1047`) but are never printed; the hint only says oilseed is stricter (`storage-desk.tsx:306-309`) and the passport flags any non-produce lot over 15% (`lot-quality.ts:430-441`) |
| Ambient temperature and humidity beside the bin | no | no | no | The weather strip shows the day (`weather-strip.tsx:40-55`); no bin card pairs it with a lot |
| Nightly loss itemised with a reason | partial | partial | partial | `SILO_HEATING` notice names lot, bushels and realised cents (`market-system.ts:689-712`); `WET_HOLDING_SPOILAGE` prints a bare number with no unit or bin (`market-system.ts:868-880`); `WET_HOLDING_LIMIT` names the lot and limit (`market-system.ts:536-552`) |
| Aeration preview (equilibrium, hours, cost, flag) | no | partial | no | Aeration is a `manage_storage` action (`storage.ts:1698-1740`) with equilibrium helpers (`drying.ts:1193-1208`) and a 120 c/h fan cost (`storage.ts:271`); the form exposes only action, structure, lot and target moisture (`action-fields.ts:715-730`) |
| Fan hours bounded, defaulted, unit-labelled | no | no | no | No `airflowHours` control exists in the client; the tool defaults to 24 and caps at 24 (`storage.ts:1707`, `drying.ts:592-594`) |
| Humid-night honesty ("will not help") | no | no | no | Nothing compares ambient humidity with the lot before a pass |
| Projected flag distinct from current | no | no | no | No projection is published to the client |
| Dryer batch card | partial | partial | no | A `Dry stored grain` shortcut opens the generic form (`action-catalog.ts:829-836`); no throughput, fuel or moisture in/out preview |
| Season summary loss versus cost | no | no | no | The recap has no storage section (`season-recap.ts:355-588` ends at spatial rows) |
| Honest unavailable read | no | no | partial | A null moisture yields index 0 and status `unknown` (`drying.ts:1780-1800`), but no UI prints `not read` |
| No raw tool name or id in the dialog | no | partial | no | Notices show `enablingTool` as a button label (`journal-panel.tsx:703-718`); the form selects a structure and lot by id (`action-fields.ts:715-730`) |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The Bin card does not exist: structure detail shows capacity, condition and generic risk badges (`storage-desk.tsx:375-460,700-770`) and the lot passport shows moisture and wet hours, but no flag ladder, no threshold and no ambient chips.
- The heating readout publishes `status`, `nextDaySpoilagePct`, `heatDamageShare`, `maxDryingAirTempC` and `storageSensitive` (`drying.ts:1758-1845`), and the storage slice forwards none of them (`observe-views-slices.ts:244-250`).
- Thresholds are engine constants with no projection, so `Grain threshold (13.5% moisture)` cannot be rendered.
- The oilseed gate is only a sentence (`storage-desk.tsx:306-309`); the passport's 15% moisture warning is crop-blind (`lot-quality.ts:430-441`).
- Aeration is reachable only through the generic form (`action-fields.ts:715-730`); there is no equilibrium, hours, cost or flag projection, and no fan-hours control despite the tool accepting one (`storage.ts:1707`).
- Ambient humidity is published in the weather but never compared with the bin, so a humid-night pass looks identical to a dry-night one.
- The Night notices are mixed: the silo notice is itemised (`market-system.ts:702-712`), but the wet-holding spoilage notice is a bare number (`market-system.ts:868-880`) and the limit notice is verbose engine prose (`market-system.ts:544-552`).
- The `bin-heating` suggestion routes to `store-grain` instead of aeration or drying (`suggestions.ts:202-224`).
- No season reconciliation of heating loss against aeration and drying cost exists.
- A missing moisture read is indistinguishable from dry grain in every surface because the unavailable state is not forwarded.

## Proposed UX

- **Bin card** on the Storage desk, one block per structure with lots: `Wheat 4,200 bu`, a moisture gauge with the safe-storage line and `16.8% · above the 13.5% grain line`, `Grain 27 °C · air 18 °C · 61% RH`, `Wet hours 96 of 48`, and a three-state flag chip `Clear / Watch / Heating` with the threshold in force written as `Grain threshold` or `Oilseed threshold (lower)`.
  An oilseed lot adds one line: `Oilseed: heats at 15% / 15 °C / 12 h - a grain lot would still be safe here`.
- **Aeration dialog** opened from the bin: bin picker (name, crop, moisture, flag), tonight's air `18 °C · 61% RH`, `The fan can reach 13.2% in 6 hours`, `Cost $2.90`, a projected chip `Projected flag: Clear (estimate)` drawn as an outline next to the solid current chip, fan-hours stepper defaulted to the derived hours and bounded 1-24, and a target select (equilibrium or fixed moisture).
  On a humid night the same dialog says `The air is 91% RH - the fan cannot dry this lot tonight. Run it when the air dries, or dry the lot.` before Confirm, with the drying verb enabled instead.
- **Dryer batch block**: capacity, batch size bounded by both the dryer and the lot, fuel, hours, moisture in/out and where the lot goes after.
- **Night alert** in the inbox, one line per bin that lost grain: `Bin 2 heated overnight: 3.4 bu lost ($42) - 16.8% at 27 °C, 96 wet hours`, linking to the bin card.
- **Season summary** in the recap: a small paired bar `Heating loss 120 bu` beside `Aeration + drying $310`, with the net sentence `Aerating earlier would have paid after 3 nights`.
- **Empty state**: `No bins are heating. Warm humid nights after a damp harvest are when this changes.`

## Data and server needs

- The threshold in force per lot (grain or oilseed) and the three flag states, from the engine gate (`storage-logistics.ts:1029-1073`).
- `nextDaySpoilagePct`, `status`, `heatDamageShare`, `maxDryingAirTempC` and `storageSensitive` on the storage slice (`drying.ts:1758-1845`; currently dropped at `observe-views-slices.ts:244-250`).
- Ambient temperature and relative humidity for the aeration hour, plus the equilibrium moisture and projected flag for a given fan-hours value (`drying.ts:1193-1230`, `storage.ts:1698-1740`).
- Fan cost and the airflow bounds (`storage.ts:271`, `drying.ts:592-594`).
- A bin-level aggregation of the nightly heating loss and a link from the notice to the bin (`market-system.ts:702-712`).
- Season counters for heating bushels lost, aeration cost and drying cost for the recap.
- A sensor read timestamp and an explicit `not read` state for moisture and temperature.

## Accessibility

- Keyboard path: Bin card -> Aeration -> fan-hours stepper -> target select -> Review -> Confirm, with Escape closing and focus returning to the Bin card.
- Flag and band are text plus icon plus colour; moisture and temperature always carry units; numbers are tabular.
- The bushel loss is announced as a full sentence in the inbox, not only a delta chip.
- Reduced motion: the flag flips instantly and counters jump to their values.
- Plain language for `wet-holding hours`, `equilibrium moisture` and `aeration`, added to the glossary (`glossary.ts:580-590` has only wet holding).
- The flag is announced as `heating flag: watch, moisture 16.2 percent, grain threshold 13.5`.
- At 360 px the chips wrap in a single column with no horizontal overflow, and the fan-hours control and Confirm are 44 px targets.
- Accessible names contain the visible label and unit; axe is clean with the aeration dialog open.

## Player mental model and learnability

- **Prerequisites:** damp grain spoils and bins can be ventilated.
- **Likely misconception:** "Cold air fixes everything" or "if it is not smoking it is fine" - moisture and temperature together drive heating, the fan only works when the outside air is drier, and oilseeds are less forgiving.
- **First success:** running aeration on a dry night and watching the flag go from Watch to Clear.
- **Teaching order:** moisture -> temperature -> wet hours -> flag -> fan on a dry night -> fan on a humid night does nothing -> drying -> the oilseed threshold.
- **Safe practice:** practice mode with a small damp lot; the fan cost is small and the loss bounded.

## Usability risks

- **The fan runs on a humid night and looks broken** - prevention: the card states whether tonight's air can help, with the equilibrium; recovery: it suggests drying or waiting.
- **The heating flag is confused with the dust-fire index** - prevention: different cards, different words, and a link explaining how they relate; recovery: each card explains its own threshold.
- **The nightly loss looks arbitrary** - prevention: the alert itemises bushels, moisture, temperature and flag; recovery: the season summary reconciles it against aeration cost.
- **The oilseed threshold is missed** - prevention: the threshold in force is always named; recovery: an oilseed lot shows the lower line and the reason.
- **Aeration is disabled with no reason** - prevention: the disabled Run fan carries `no power to this bin - start the generator` and links to it; recovery: the refusal stays in the journal with the action that cleared it.
- **The projected flag is read as settled** - prevention: it is labelled a projection and shown beside the current flag, not replacing it; recovery: the Night line posts the settled flag and the loss or none.
- **A missing moisture read is read as dry grain** - prevention: `moisture not read` puts the threshold check in an unavailable state, never 0%; recovery: the card retries and the Night pass reports what it could not evaluate.

## Emotional experience and pacing

- **Before:** mild unease - the nights are warm and the grain went in wet.
- **During:** a quiet, practical routine of checking and running the fan, one decision each evening.
- **After:** relief when the flag clears; a fair, itemised sting when bushels are lost.
- **Peak and ending:** the peak is the flag clearing after a dry-night aeration; the ending is the season summary's loss-versus-cost bar. Remove helplessness and hidden decay.

## Juice and feedback moments

- **Heating flag clears** (level 2): the chip flips Watch -> Clear and the moisture number settles; reduced motion: instant flip; sound: a soft fan wind-down, opt-in.
- **Night loss posts** (level 2): bushels count down to the settled value on the bin card while the inbox line appears; reduced motion: final number; sound: one low muted tone, opt-in.
- **Aeration on a dry night** (level 1): the air chips turn favourable and the equilibrium line drops; reduced motion: static values; sound: none.

## Open questions

- Does the player understand `equilibrium moisture` better as a number or as `the fan can dry it to 13%`?
- How many nights of loss are needed before players change behaviour - is one enough?
- Should the oilseed threshold be taught by a first oilseed lot, or by a guide card before the first one is stored?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Bin card shows moisture, temperature, ambient conditions, wet hours and the heating flag before the Night pass, with the threshold in force named.
- [ ] The oilseed threshold is shown distinctly for oilseed lots, and a grain lot never displays the oilseed line as if it applied.
- [ ] The nightly loss is posted as itemised bushels with a reason, once per affected night.
- [ ] Aeration previews whether tonight's air can help, and the settled flag state is posted afterwards.
- [ ] The season summary reconciles heating losses against aeration and drying costs.
- [ ] Where the engine does not publish a value, the card shows an honest `not available` rather than a guess.
- [ ] No raw tool name, JSON or bin id appears in the aeration dialog; bins and lots are pickers that show crop, moisture and flag.
- [ ] Fan hours are bounded, unit-labelled and defaulted from tonight's equilibrium; moisture, temperature and bushels each carry units.
- [ ] The preview shows the projected flag, hours and cost before Confirm, and the receipt shows the settled flag and moisture afterwards.
- [ ] The projected flag is visually distinct from the current flag; a missing sensor read shows unavailable, not zero.
- [ ] At 360 px the Bin card chips wrap with no horizontal overflow, targets are 44 px, and axe is clean with the aeration dialog open.
- [ ] A test names the behaviour: aeration on a humid night previews `will not help`, the flag state settles honestly, and the Night loss is itemised once.

## Core dependencies (out of scope)

- The grain and oilseed heating thresholds, the nightly loss formula and the wet-holding clock are engine calibration (`storage-logistics.ts`, `drying.ts`, `market-system.ts`); the UI displays them.
- Aeration equilibrium, drying capacity and lot grading are engine authority (`drying.ts`).
- Where the observation readout uses a different threshold from the Night loss predicate, that is an engine consistency issue; the UI must not silently harmonise them by inventing a number.
