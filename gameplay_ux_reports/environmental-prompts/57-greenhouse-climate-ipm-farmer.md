# Greenhouse climate and IPM - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported for the climate half, partially supported for the IPM half. The current tree has no greenhouse climate seam: `greenhouse` appears only as a place to raise seedlings (`src/_astro/src/game/action-catalog.ts:1572`, `src/_astro/src/components/game/nursery-card.tsx:67`) and in result copy (`src/_astro/src/game/language.ts`). There is no mode dial (vent / heat / closed), no inside temperature/humidity readout, no 78% mould threshold, no humidity path, no degree-hours, no controller-fault state and no nightly energy receipt — and no `mould` or `greenhouse` climate symbol in the observation layer. The IPM half is real: the Pest desk publishes beneficial-catalogue, release records, a beneficial planner and comparison (`src/_astro/src/components/game/pest-desk.tsx:165-168,648-661,725,847`), a curated `release-beneficials` action (`src/_astro/src/game/action-catalog.ts:1016-1024`), a glossary entry for Beneficial insect (`src/_astro/src/game/glossary.ts:294`), and a spray-vs-wait-vs-release decision view with "loss band is advisory" (`pest-desk.tsx:1312-1383,1454-1474`). Scouting exists as a generic action (`action-catalog.ts:245-249`) with stale-sample warnings (`pest-desk.tsx:957,1080`). But the "small world to keep healthy" — a house reacting to the weather overnight — has no surface on which to happen.

## What the prompt asks for

- A house card with mode (vent / heat / closed), inside temperature and humidity, controller state, 78% mould threshold and tonight's energy rate.
- A mode preview showing humidity, temperature and energy effect for each option, all labelled estimates.
- A nightly receipt with humidity path, mould hours above 78%, degree-hours and settled energy charge.
- Sticky-card scouting shown as a noisy range ("18-26 whitefly, sample") with "a sample, not a count" always visible.
- A beneficial release dialog bounded to stock, defaulted to the recommended rate, with cost and expected reduction labelled estimate.
- A short-cash night reported plainly as "not heated: cash short", never silently absorbed.
- Invalid or forged mode arguments refused with a plain reason; controller fault shown with repair verb and risk.
- Automation that holds a humidity band but shows its energy and can be overridden.
- Empty state, plain tooltips for relative humidity / degree-hours / beneficials, and a glossary.
- Accessibility: units and tabular figures, threshold as line + number, chart text summary, 360 px stacked preview, 44 px segmented control and stepper, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| House card with mode, temp, humidity | no | no | no | No greenhouse climate card exists; `src/_astro/src/game/action-catalog.ts:1572` only raises seedlings in a greenhouse. |
| 78% mould threshold and mould hours | no | no | no | No `mould` climate symbol; `src/_astro/src/game/lot-quality.ts:1006-1012` mentions mould only as produce-humidity risk copy. |
| Mode dial and side-by-side preview | no | no | no | No mode control in `src/_astro/src/game/action-fields.ts` or any desk. |
| Humidity path chart with text summary | no | no | no | No chart owner in `src/_astro/src`; `src/_astro/src/components/game/weather-strip.tsx:173-186` has day cells, not a night path. |
| Degree-hours and crop-quality carry | no | no | no | No degree-hour greenhouse readout; `src/_astro/src/game/glossary.ts:45-48` defines GDD for crops only. |
| Nightly energy charge receipt | no | no | no | `src/_astro/src/game/action-dialog.tsx:1043-1129` is a generic receipt with no energy line. |
| Short-cash night stated honestly | no | no | no | No "not heated" copy anywhere; `src/_elysia/app/src/sessions/observation.ts` has no greenhouse night slice. |
| Scouting as a noisy sample | partial | partial | partial | `pest-desk.tsx:957,1080` warns when observations are stale; no count range or "sample, not a count". |
| Beneficial release with bounded count | partial | partial | partial | Curated `release-beneficials` action (`action-catalog.ts:1016-1024`) and planner (`pest-desk.tsx:165-168`); no stock-bounded stepper with default rate. |
| Spray vs wait vs release decision | partial | partial | partial | `pest-desk.tsx:1312-1383,1454-1474` with advisory loss band. |
| Controller fault and invalid mode gate | no | no | no | No controller state is projected; `src/_astro/src/game/language.ts` has no greenhouse fault code. |
| Outside weather beside the house | partial | partial | partial | `weather-strip.tsx:173-186` shows seeded outlook bands and work-window verdicts. |
| Glossary for beneficials | partial | n/a | n/a | Beneficial insect exists (`glossary.ts:294`); relative humidity, degree-hours and mould do not. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **No climate seam at all.** No mode dial, no temperature/humidity readout, no 78% line and no controller status exists in `src/_astro/src/components/game` — the concept is absent, not stale. `nursery-card.tsx:67` uses "greenhouse" only as a warm-night hand-off location.
- **No night integration or receipt.** The nightly pass is not projected for a structure (`src/_elysia/app/src/sessions/observation.ts` has no greenhouse night keys), so the humidity path, mould hours, degree-hours and energy charge cannot be shown.
- **No energy economics.** No energy rate or cash-short night is published; the prompt's "a warm night costs real cash" has no number to attach to.
- **Scouting is not honest about noise.** `pest-desk.tsx:957,1080` only says an observation is stale; there is no count range or permanent "a sample, not a count" note.
- **Beneficial release lacks a bounded control.** `action-catalog.ts:1016-1024` names `beneficialId` as an extra input but `action-fields.ts` has no stock-bounded count stepper or recommended default.
- **No invalid-argument gate.** There is no place to refuse a forged mode, and no plain reason to show.
- **Outdoor/industry coupling missing.** The weather strip publishes seeded bands and says "Today only - the engine publishes no future-day verdict" (`weather-strip.tsx:163-169`), so a "damp night ahead" warning cannot be built without a server projection.
- **No greenhouse glossary terms.** `glossary.ts` defines Beneficial insect (`:294`) and GDD (`:45`), but not relative humidity, degree-hours or mould.

## Proposed UX

- **Add a Greenhouse card to the Crop desk — no new desk.** Reuse `src/_astro/src/components/game/crop-desk.tsx` as the host. The card shows mode chip, `24 °C / 82% RH`, a labelled 78% threshold line, controller status with repair verb if faulted, and `Energy: 12 ¢/kWh tonight`. Every value is either settled or tagged estimate; missing values use `NotPublished` (`src/_astro/src/components/common/game-ui.tsx:209-219`).
- **Three-way mode preview.** A labelled segmented control (Vent / Heat / Closed) opens a preview inside the existing action dialog (`src/_astro/src/components/game/action-dialog.tsx:115,477-524`) with three columns: humidity drift, temperature and energy cost, each labelled estimate. Confirm sets the mode; the night charges energy.
- **Nightly receipt stage.** Reuse `ToolReceipt` (`action-dialog.tsx:1043-1129`) with a greenhouse-specific stage: energy charged (settled), hours above 78% with a plain-text summary ("11 hours above 78%"), degree-hours and pest-pressure delta. A short-cash night says plainly "Not heated: cash short" with a finance link — never a silent waiver.
- **Humidity path with text twin.** Draw the night's humidity line against the 78% line with shaded hours; provide `aria-label` "11 hours above the 78% mould threshold" and a static fallback. Reduced motion draws it at once (`src/_astro/src/styles/global.css:216-218,263-264`).
- **Scouting and release in the Pest desk.** Keep the existing beneficial planner (`pest-desk.tsx:165-168`) and add a count range with "a sample, not a count" permanently visible; a stale sample says so rather than showing an old count as fresh (`pest-desk.tsx:957`). The release dialog bounds the count to stock, defaults to a recommended rate and shows cost + expected reduction as estimates; "No beneficials in stock - order" stays as a visible disabled row with a link.
- **Automation and recovery.** Any humidity-band automation shows its energy spend and is overridable; a controller fault keeps mode at closed, names the fault and offers repair plus the risk of a damp night.
- **Empty state:** "No greenhouse yet. Enable the climate controller on a structure to start."

## Data and server needs

- Project a greenhouse observation: `mode`, `insideTempC`, `insideRhPct`, `mouldThresholdPct`, `controllerStatus` and `fault`, `energyRateCentsPerKwh`, `degreeHours`, `mouldHoursAboveThreshold`, `nightHumidityPath` (bounded points), `pestPressureSample` (range + "sample") and `energyChargedCents` with a `basis` tag. None of these exists today; the engine must publish them before the UI can show them.
- Publish a mode preview with per-option humidity/temperature/energy estimates through `src/_elysia/app/src/sessions/preview-details.ts:20-64`, preserving seed redaction (`:8,30`).
- Refuse invalid or forged mode arguments on the server with a plain-language code; the UI must not validate its own mode string.
- Publish a stock count and recommended release rate for beneficials so the dialog can bound and default (`action-catalog.ts:1016-1024` names only the species today).
- Use display names for structures and species from `src/_astro/src/game/entity-options.ts:171`; never print raw ids.

## Accessibility

- Keyboard path: Crop desk → Greenhouse card → mode dial → preview → Confirm → nightly receipt; focus the first control and restore on close (`action-dialog.tsx:282-285`).
- Temperature in °C and humidity in %, both tabular; the 78% threshold is a labelled line plus a number; mode and pest states are icon + text; the chart has a text summary as its accessible name.
- Reduced motion: humidity path draws statically and the receipt appears settled; no parallax behind the chart.
- 360 px: mode preview and humidity path stack vertically with no horizontal overflow; segmented control and release stepper ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean on the greenhouse card and with the release dialog open; names match visible words.
- Plain copy: add Relative humidity, Degree-hours, Mould threshold and Beneficial release to the glossary; only Beneficial insect is present (`glossary.ts:294`).

## Player mental model and learnability

- **Prerequisites:** plants need warmth and air; damp enclosed spaces grow mould; some insects fight pests.
- **Likely misconception:** closed always means warmer and better. The humidity path shows a closed house trapping moisture on a damp night, and the preview shows the trade-off before choice.
- **First success:** venting on a damp night and watching mould hours fall on the receipt.
- **Teaching order:** mode → humidity → mould threshold → energy cost → scouting → beneficial release → heat carry.
- **Safe practice:** Practice mode with a guaranteed damp night and a free heating budget so both paths can be seen.
- **Withholding:** the degree-hours-to-quality link stays hidden until the first heat night shows it on the receipt.

## Usability risks

- **Scouting read as an exact count** - prevention: always show the range and "sample"; recovery: a second sample. Today only staleness is shown (`pest-desk.tsx:957`).
- **Energy estimate trusted over the bill** - prevention: tag estimates and settle on the receipt; recovery: receipt history. No bill exists today.
- **Closed house assumed safe because warm** - prevention: humidity path and mould hours beside temperature; recovery: alert with vent option.
- **Short-cash night assumed heated** - prevention: "not heated: cash short" on the receipt; recovery: finance action.
- **Preview read as the bill** - prevention: every preview number tagged estimate and receipt tagged settled.
- **Release with no stock leaves a dead button** - prevention: bound to stock and label "No beneficials in stock - order"; recovery: order link.

## Emotional experience and pacing

- **Before:** custodial care — a small world to keep healthy.
- **During:** a gentle juggle between warm, dry and affordable; a real pinch when cash and climate conflict.
- **After:** pride when the receipt shows a healthy night cheaply; a fair lesson when it does not.
- **Peak and ending:** the peak is the first night a vent decision prevents mould; the ending is the receipt. Remove tedium — one mode choice per night, not a thermostat.
- Keep the mode dialog at level 1 and the receipt at level 2 (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Humidity crosses the threshold** (level 1): shaded region appears with the hours count; reduced motion: static; sound: none.
- **Nightly receipt** (level 2): energy, mould hours and degree-hours settle in order; reduced motion: all at once; sound: none.
- **Beneficial release** (level 2): pressure steps down and the species chip appears; reduced motion: final chip; sound: soft insect hum, opt-in.
- **Heat-night quality effect** (level 3, earned): crop-quality line gets a small marker; reduced motion: static marker; sound: none.
- Never celebrate a short-cash night or a controller fault.

## Open questions

- Is a three-mode dial enough, or do students want a vent percentage — and can the engine publish one?
- How noisy should scouting be before it stops feeling useful?
- Should the energy bill be per night or a running month total?
- Does the degree-hours-to-quality link need its own screen once the engine publishes it?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The house card shows mode, humidity with 78% threshold, controller status and energy rate.
- [ ] Each mode option previews humidity, temperature and energy as estimates.
- [ ] Scouting shows a range labelled "sample", and a release reduces pressure with cost shown.
- [ ] A short-cash heating night is reported honestly on the receipt.
- [ ] Forged or invalid mode arguments are refused with a plain reason.
- [ ] No raw tool argument appears; mode is a labelled three-way control and species is a picker with a bounded count.
- [ ] Every number is unit-labelled; unpublished values show `NotPublished`, not zero.
- [ ] The night ends in a receipt with settled energy, mould hours and degree-hours.
- [ ] At 360 px the preview stacks with no overflow, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the closed-house damp night and asserts the humidity path and vent option render.

## Core dependencies (out of scope)

- Humidity blending, disease factors, degree-hours and the energy charge are engine computation; the UI displays them and never recomputes them.
- Whether a climate seam is created and advanced from state, and whether outside weather is consumed, is engine behaviour.
- Beneficial suppression and pest pressure are engine systems; the UI shows the sample and the result.
- Energy pricing and the shared Night-pass ordering are engine systems; the UI shows only what was charged.
- A greenhouse mode tool does not exist in the current tool contract; adding one is a core change, not a UX fix.
