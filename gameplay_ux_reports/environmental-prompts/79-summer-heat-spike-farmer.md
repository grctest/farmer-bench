# Summer heat spike - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/79-summer-heat-spike-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported as a forecast chip only. The Guided Farm Weather strip prints `heat spike 5% · +5-9 °C · months 6,7,8` (`src/_astro/src/components/game/weather-strip.tsx:138-147`) and the season recap carries a static heat-dome row (`src/_astro/src/game/season-recap.ts:439-451`). But there is no spike-day report attributing the uplift to a day, no three-front panel for crops, livestock and crew, no mitigation dialog or receipt, no crew heat surface at all (`src/_astro/src/components/game/workforce-panel.tsx:47-159`), and no counterfactual note in the recap dialog (`season-recap.ts:799-800`; `src/_astro/src/components/game/season-recap.tsx:124-274`). The chip also reads as a certainty — it lacks `possible`, a `1 in N` phrasing, a hatch band and a per-chip `estimate` label — and the Manual weather card has no spike at all (`src/_astro/src/components/play/weather-card.tsx:72-159`).

## What the prompt asks for

- A heat-spike outlook showing probability and an uplift band, labelled an estimate and written in words (`about 1 in 4 summers`, `+3 to +6 °C`), never a single exact degree.
- A seeded draw that adds the published maximum and minimum uplift only on eligible summer days, with a normal day left normal.
- A spike-day report with realized maximum and minimum and each front's loss attributed to that day.
- A flowering crop front with heat loss and grade, a livestock heat-load band, and a crew heat risk with hours, shown together.
- A mitigation on each front with cost, estimated relief and residual risk, each ending in a receipt with `Do another` keeping the front selected.
- Field, herd and crew pickers with readable labels, water/hours bounded and unit-labelled and defaulted to the day's need.
- An honest `No counterfactual seed was run` note in the recap, and no claim of a spike-versus-no-spike difference that was not computed.
- Disabled mitigations that stay visible with the cash or stock-water gap on their face.
- Empty state `No heat spike this summer so far`, 360 px stacking, 44 px targets and axe clean with a mitigation dialog open.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Heat-spike chip with probability + band | partial | no | no | `weather-strip.tsx:138-147` prints `5% · +5-9 °C · months 6,7,8` with no `possible`, hatch or estimate label; Manual card `weather-card.tsx:72-159` has no chip |
| Seeded draw only on eligible days | no | no | no | No draw flag is projected; engine draw is out of scope; `weatherView` forwards raw today (`observation.ts:5814-5817`) |
| Spike-day report with max/min + uplift | no | no | no | `DayCell` shows settled tMax/tMin only (`weather-strip.tsx:43-68`), with no `+uplift` attribution |
| Crop front: flowering heat loss + grade | no | no | no | `FieldEnvironmentRow` has no heat fields (`field-desk.tsx:1035-1064`); generic heat→irrigate hint (`suggestions.ts:183-200`) with no cost, relief or grade |
| Livestock heat-load band + mitigation | partial | no | no | THI and heat-danger tone (`animals-desk.tsx:1763-1813`), `Heat water` label (`2292`), generic water hint (`suggestions.ts:230-265`) |
| Crew heat risk + hours mitigation | no | no | no | `WorkforcePanel` shows hours and fatigue only (`workforce-panel.tsx:47-159`) with no heat risk |
| Mitigation dialogs: cost / relief / residual | no | no | no | No heat actions exist; generic dialog (`action-dialog.tsx:115,474-506`) and irrigation verb (`action-catalog.ts:254-262`) only |
| Three-front panel together | no | no | no | No component exists; the Weather strip shows chips only |
| Receipts with `Do another` | partial | no | no | Generic receipt stage (`action-dialog.tsx:1127-1130`) with no heat-specific front label |
| Counterfactual honest note | no | no | no | Only a code comment (`season-recap.ts:799-800`); the recap dialog prints none (`season-recap.tsx:124-274`) |
| Empty state (`no spike so far`) | no | n/a | n/a | `WeatherStrip` returns null (`weather-strip.tsx:82`) |
| Disabled mitigation + reason on face | no | no | no | No mitigation to disable; generic pattern (`workforce-panel.tsx:166-167`) |
| Temperature bands as text | yes | partial | no | Band text and an estimate title on the strip (`weather-strip.tsx:6-7,54-58,138-146`); Manual card has no spike |
| Season recap | partial | no | no | Heat-dome row (`season-recap.ts:439-451`, `season-recap.tsx:172-177`); no spike days or difference |
| Field/herd/crew pickers, bounded inputs | no | no | no | Only generic record mapping; no heat-specific pickers or water/hours steppers |

## Gaps

- **The chip is a bare number.** `weather-strip.tsx:138-147` prints probability percent, uplift range and active months as digits; there is no `possible`, no `about 1 in N`, no hatched band and no per-chip `estimate` label (the strip's generic title carries estimate wording at `6-7`).
- **No spike-day report.** `DayCell` (`weather-strip.tsx:43-68`) shows the day's settled temperatures and the outlook (`observation.ts:5757`) reconstructs seven days from `dailyWeather` with no spike uplift, so a drawn spike can never be attributed to a day on the client.
- **No crop front.** `FieldEnvironmentRow` (`field-desk.tsx:1035-1064`) has no heat, uplift or flowering-loss fields; flowering is known (`growth-stage.ts:11,37`) but not connected, and the irrigate hint (`suggestions.ts:183-200`) states no cost, relief or grade.
- **Livestock is partial.** THI and a heat-danger tone exist (`animals-desk.tsx:1763-1813`) but no relief band or mitigation dialog.
- **Crew has no heat surface.** `WorkforcePanel` (`workforce-panel.tsx:47-159`) shows hours and fatigue only; a heat risk and a shortened-hours action cannot be shown.
- **No mitigations or receipts.** No `cool herd`, `shade crew` or heat-irrigate action exists; the generic dialog and receipt (`action-dialog.tsx:115,474-506,1127-1130`) are unused for this feature.
- **No counterfactual note.** The no-counterfactual rule is a code comment (`season-recap.ts:799-800`), not player copy; seed-keyed fields are redacted (`preview-details.ts:30`).
- **No empty state.** The strip returns null (`weather-strip.tsx:82`) rather than saying no spike has occurred.

## Proposed UX

- **Heat-spike chip** rewritten as text first: `Heat spike possible — about 1 in 20 summers, +5 to +9 °C in June–August (estimate)` with a hatched band and the candidate days. Active months are written as names, not `6,7,8`. Reuse `WeatherStrip` (`weather-strip.tsx:138-147`) and keep the strip's estimate convention (`6-7`).
- **Spike-day report** in the inbox/day recap: `Maximum 38 °C (+5), minimum 26 °C (+4)` with lines for the flowering crop, the herd and the crew, each attributed to the day and each marked settled. If a day was eligible but the draw did not fire, say so plainly rather than showing a normal day as a spike.
- **Three-front panel** in the Weather strip: three cards together — `Flowering crop` (stage, heat outlook, irrigation verb), `Herd` (heat-load band, cool/shade/water verb), `Crew` (heat band, available hours, shorten-hours verb) — with unmanaged fronts flagged and a linear list view for screen readers.
- **Mitigation dialogs** in the shared `step | preview | receipt` shell (`action-dialog.tsx:115,474-506`): field/herd/crew pickers by name and state, water in mm against the field's allowance, hours 0 to the crew's day limit, and a preview of cost, estimated relief and residual risk against the current probability band. A mitigation bought on a spike that does not fire says so on the receipt (`no spike occurred — shade stays ready`).
- **Receipts** carry cost posted, band/exposure after and residual risk, with `Do another` keeping the same front selected (`action-dialog.tsx:1127-1130`).
- **Disabled mitigations** stay visible with `costs $220, cash is $140` or `stock water low` on their faces; the default skips them (`action-dialog.tsx:846` is the gate pattern).
- **Season recap**: settled lines, the spike days that actually occurred, and `No counterfactual seed was run — no difference is claimed` in the same slot a difference would occupy (`season-recap.ts:795-801`); keep the existing heat-dome row (`439-451`).
- **Empty state**: `No heat spike this summer so far. The outlook updates as the season is drawn.`
- **Per-mode:** Guided Farm gets the chip, three-front panel, dialogs and receipts; Manual keeps the schema forms with the same bounds and a read-only spike band; the AI cockpit shows probability, applied uplift and the downstream crop/herd/crew reads as sober status rows with no celebration.

## Data and server needs

- Publish a per-day spike flag, the realized maximum and minimum uplift, the candidate days and an `estimate` label on the weather view (`observation.ts:5757,5814-5817`); today the outlook is rebuilt without uplift and only raw `today` is forwarded.
- Publish crop flowering heat loss and its grade attribution on the field observation (`field-desk.tsx:1035-1064` has no heat fields), and a herd heat-load band with a `relief` field (`animals-desk.tsx:1763-1813` has a tone only).
- Publish a crew heat band and a safe-hours limit in the workforce view (`workforce-panel.tsx:47-159` currently shows hours and fatigue only).
- Add mitigation verbs with previews, costs, estimated relief, residual risk and receipts; none exist today (`action-catalog.ts:254-262` has only irrigation).
- Publish a counterfactual-available flag and, when false, render `No counterfactual seed was run` as player copy (`season-recap.ts:799-800`, `preview-details.ts:30` redacts seed-keyed fields).
- Publish an empty-state flag (`no spike so far`) so the strip can render copy instead of null (`weather-strip.tsx:82`).
- Privacy: weather and crew data are farm operations data; no operator keys, provider keys or model prompts on the strip, and keep the existing seed redaction (`preview-details.ts:30`).

## Accessibility

- Keyboard path: Weather strip → heat chip → front panel → mitigation dialog → Review → Confirm → spike-day report, with focus returning to the chip.
- Temperatures use °C with tabular figures; bands are written as text ranges and the severity is icon plus word, not only a hatch pattern.
- The three-front panel has a linear list view for screen readers; each front's accessible name includes its band and verb.
- Reduced motion: the chip appears statically and loss numbers snap; existing rules suppress `fb-rise`/`fb-pulse-dot` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for uplift, heat load and counterfactual on first use via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the three-front panel and each mitigation dialog reflow to one column with no horizontal scroll; mitigation verbs and stepper buttons are 44 px targets.
- Axe serious/critical clean on the Weather strip with a mitigation dialog open; the visible label is the accessible name (`Shade and water the herd`, never an engine verb).

## Player mental model and learnability

- **Prerequisites:** hot weather can hurt plants, animals and people.
- **Likely misconception:** a spike is a certain extra temperature on every day, or that animals and crew are unaffected when the crop looks fine. The hatched band and probability correct the first; the three-front panel corrects the second.
- **First success:** seeing the same spike day hit all three fronts and choosing one mitigation that visibly helps.
- **Teaching order:** probability → uplift band → crop → crew → herd → mitigation → settlement.
- **Safe practice:** practice mode with a guaranteed spike and free mitigations, so the band and the relief can be learned without cost.

## Usability risks

- **The spike is treated as certain once the season is hot** — prevention: `about 1 in N summers`, never a countdown; recovery: the season's draw result.
- **The uplift is read as exact** — prevention: a band on chip and report, with the settled value only after the day; recovery: the day report.
- **One front is managed and the others forgotten** — prevention: the three-front panel shows every front with unmanaged ones flagged; recovery: the spike-day report names each.
- **The recap overclaims a difference** — prevention: print `No counterfactual seed was run` when true; recovery: show only settled lines.
- **A mitigation is disabled with no visible reason** — prevention: keep the verb visible with `costs $220, cash is $140` on its face; recovery: the receipt and recap list what was not bought.
- **A missing counterfactual reads as zero difference** — prevention: the honest note occupies the same slot a difference would; recovery: only settled season lines are shown beside it.
- **The chip's raw months are read as certain spike days** — prevention: write months as names and candidate days as a range with an estimate label; recovery: the day report shows which days actually fired.

## Emotional experience and pacing

- **Before:** summery calm with a glance at the odds.
- **During:** an onset of urgency as temperatures lift and three fronts light up — busy, not chaotic, at level 1 on the decision surfaces.
- **After:** a tired, informed read of what it cost and what mitigations bought.
- **Peak and ending:** the peak is the spike day landing; the ending is the recap. Remove spectacle — a probabilistic event gets no screen shake.

## Juice and feedback moments

- **Spike day lands** (level 2): the temperature chips step up once and the three front cards glow in turn; reduced motion: final values only; sound: one dry heat shimmer, opt-in.
- **Mitigation pays off** (level 2): the affected front's band steps down and the receipt shows the relief; reduced motion: final band; sound: none.
- **Herd cooled** (level 2): the herd card settles from high to moderate; reduced motion: static; sound: none.
- **Season recap** (level 1): settled lines appear quietly with the counterfactual note if any; reduced motion: unchanged; sound: none.

## Open questions

- Is a probability more teachable than a range of expected extra degrees, and can both be shown without clutter?
- Should the three fronts be shown together or introduced one at a time for a new player?
- How is an animal heat-load band made concrete without a separate health screen?
- Is a counterfactual comparison a student-facing idea at all, or benchmark-only?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The outlook shows a probability and an uplift band labelled an estimate, in words.
- [ ] The spike-day report shows realized max/min and losses attributed on each front.
- [ ] Crop, livestock and crew each have a visible mitigation with cost and estimated relief.
- [ ] The recap never claims a difference the engine did not run; it prints `No counterfactual seed was run` when true.
- [ ] Each mitigation ends in a receipt with cost, band after and residual risk; `Do another` keeps the front selected.
- [ ] The dialog shows cost, estimated relief and residual risk against the probability band before Confirm.
- [ ] Field, herd and crew are pickers with readable labels; water and hours are bounded, unit-labelled and defaulted.
- [ ] A mitigation the farm cannot afford stays visible with its reason on the face.
- [ ] At 360 px the panel has no overflow, targets are 44 px, and axe is serious/critical clean with the dialog open.
- [ ] A test names the behaviour: a drawn spike lifts max and min on an eligible day, the report attributes each front's loss, and the recap claims no unrun difference.

## Core dependencies (out of scope)

- Spike probability, uplift band and eligible days are engine weather decisions; the UI displays them and never recomputes them.
- Whether the spike reaches temperature, yield, livestock health and worker safety is engine behavior; the UI reports settled effects only.
- Counterfactual comparison runs are engine or benchmark tooling; the UI can only report one that was actually run and otherwise prints the honest note.
- Forecast temperatures come from the weather engine; the UI always shows a band, never a false precise number, and cannot attribute an uplift the engine does not publish.
