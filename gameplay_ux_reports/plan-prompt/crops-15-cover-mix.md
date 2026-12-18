# Cover crop mixes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-15-cover-mix.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — and one stale lead is worth flagging. The dashboard does publish cover-crop stand truth: `coverMixCredit` reads biomass (`forageKgHa`), stage, `serviceCreditCents` and a termination window from the field observation (`src/_astro/src/game/field-ops-plan.ts:190-218`), and the field pass planner renders it as "N kg/ha biomass · $N service credit · Terminate between day X and Y · next: tool" (`src/_astro/src/components/game/field-pass-planner.tsx:175-201`). The field desk adds a Companion ribbon: "Nitrogen credit settles when the companion is terminated or grazed" (`src/_astro/src/components/game/field-desk.tsx:461-505`), and cover mix is classified as a legume for rotation (`src/_astro/src/game/crop-plan.ts:473`). But there is no "No elevator sale" banner, no blend picker, no itemised Soil Service receipt, no grazing action tied to a herd, and no effect chips on the following cash crop. Note that `coverage-receipt.tsx` is a **work-order zone-coverage receipt** (`src/_astro/src/components/game/coverage-receipt.tsx:187-211`), not a soil-service credit receipt — a name collision that an old lead could easily mistake for the requested feature.

## What the prompt asks for

- Plan covers as part of a rotation, never as a cash crop.
- Make the payoff legible: soil-service credit plus nitrogen credit, rotation quality and weed suppression carried into the following crop.
- Time seeding to the autumn window and termination/grazing to spring biomass.
- Watch biomass and nitrogen potential grow, then see the effects land on the next crop.
- Teach that "harvest" for a cover means termination, not a saleable lot.
- Guided Farm: cover field card with biomass meter, Soil Service receipt card and "No elevator sale" banner.
- Manual: crop guide, interseed work order, terminate and graze actions, soil-effects panel on the next crop.
- AI cockpit: blend, seeding and termination decisions with service-credit posting and next-crop effects in the transcript.
- Seeding form: blend multi-select with per-species lb/ac rates, autumn-window date picker, drill picker of free drills.
- Graze/terminate: herd picker limited to available forage days, days bounded 1-30, termination date defaults to first spring-window day, implement picker.
- Accessibility: biomass bar with text value, keyboard path, effect icons with text labels, 360 px, 44 px, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover field card with species chips and biomass meter | partial | partial | no | `CoverMixRow` shows stage, kg/ha biomass and service credit (`field-pass-planner.tsx:175-201`); no species chips or bar |
| "No elevator sale" banner | no | no | no | No banner; generic crop guide only (`crop-desk.tsx:1690-1744`) |
| Service credit shown | partial | partial | no | `serviceCreditCents` rendered as "$N service credit" (`field-pass-planner.tsx:186-190`; `field-ops-plan.ts:202,213`) |
| Itemised Soil Service receipt (N, quality, weed, $/ac) | no | no | no | No such receipt; `coverage-receipt.tsx:187-211` is a work-order coverage receipt, not soil service |
| Termination window and next tool | yes | yes | no | `CoverMixRow` prints "Terminate between day X and Y · next: tool" (`field-pass-planner.tsx:192-198`) |
| Companion cover / nitrogen-credit ripple | partial | partial | no | Companion ribbon says credit settles when terminated or grazed (`field-desk.tsx:461-505`) |
| Interseed / seed cover work order | partial | partial | no | Mow action names cover mixes (`action-catalog.ts:283-292`); no species blend seeding form |
| Graze cover with herd picker | no | no | no | No cover-specific graze action; generic `graze_paddock` exists for livestock (`decision-trace.ts:33`) |
| Next-crop effect chips "from your cover" | no | no | no | Rotation verdict shows accepted/penalised and reasons (`crop-desk.tsx:1922-2035`); no carried cover chips |
| Cover-path validation | partial | partial | no | "That crop is not a cover crop, so the cover path does not apply" (`language.ts:770`) |
| Rotation classification of cover mix | partial | partial | no | `LEGUMES` set includes `covermix` (`crop-plan.ts:473`) |
| Empty state / guided rye-only first cover | no | no | no | No cover-specific empty state |

## Gaps

- **No itemised service receipt.** The only "receipt" named coverage is about work-order zones (`coverage-receipt.tsx:187-211`), and carryover rows are generic money/count/state flattening (`src/_astro/src/game/carryover-plan.ts:168-214`). Neither itemises nitrogen, weed and quality effects.
- **No blend picker.** Seeding has no species multi-select, per-species rate or drill picker; the mow action merely names cover mixes (`action-catalog.ts:283-292`).
- **No "no sale" teaching.** Nothing tells a player that termination is the harvest and a cover has no price.
- **No grazing link.** The companion ribbon says "terminated or grazed" (`field-desk.tsx:489-491`) but there is no herd picker or forage-day bound.
- **No next-crop effect chips.** The rotation view shows a verdict, not inherited cover benefits.
- **Early-vs-late trade-off is absent.** The termination window is a date range (`field-pass-planner.tsx:192-198`), not a "terminate now vs wait 10 days" comparison with rye seed-set risk.

## Proposed UX

- **Cover field card.** Species chips (rye, clover, radish), a biomass bar with its text value, nitrogen-credit potential, termination window and the banner: "No elevator sale — this crop feeds the next one." Build on `CoverMixRow` (`field-pass-planner.tsx:175-201`).
- **Blend picker.** Multi-select of species with role and seed rate (lb/ac, bounded by the drill range, default label rate), a soil-goal selector ("I need nitrogen / weed suppression / compaction relief"), autumn-window date picker and a drill picker of free drills — no typed ids. Review step shows seed cost, an expected nitrogen-credit **range** and the earliest termination date on one card.
- **Termination planner.** Date, biomass, expected nitrogen credit, rye seed-set risk and conflict with the following crop's planting date; "Terminate now: about X lb N banked. Wait 10 days: more biomass, but rye may set seed and delay the next crop." Escape closes with a discard guard and returns focus to the field card (`action-dialog.tsx:264`).
- **Soil Service receipt.** An itemised card — nitrogen, quality, weed and $/ac lines with one-line explanations and where each lands — that stays inside the dialog and posts to the inbox. Use the action dialog's receipt stage (`action-dialog.tsx:1043-1082`), not the work-order `CoverageReceipt`.
- **Next-crop planner.** Inherited effects as chips on the following crop card labelled "from your rye cover" with units; build on the rotation timeline (`crop-desk.tsx:1922-2035`).
- **Empty state and AI cockpit.** "No cover yet" with a rye-only first lesson; in the cockpit show blend/seeding/termination decisions and the service-credit posting in the transcript at juice 0-1. Reuse **Records/Crop guide**, **farm map**, **field card**, **field desk**, **equipment desk**, **action dialog**, **plan tray**, **inbox**, **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish species identity and per-species seed rate on the cover stand; today only biomass, stage, credit and window are projected (`field-ops-plan.ts:190-218`).
- Publish an itemised service-credit breakdown (nitrogen, quality, weed, $/ac) and a settled-versus-range flag; `serviceCreditCents` is a single number today (`:202`).
- Publish herd forage days for a cover grazing picker and a cover-specific graze action.
- Publish carried effects on the following crop so chips can name their source and unit.
- Redaction: an unpublished biomass or credit reads "not published", never zero (`field-desk.tsx:489-491` already avoids asserting settlement before termination).

## Accessibility

- The biomass bar always shows its text value; colour is never the only signal.
- Full keyboard path through blend picker, date, confirm and receipt; Escape preserves the draft (`action-dialog.tsx:264`).
- Effect icons have text labels; the receipt reads line by line to a screen reader.
- Reduced motion removes growth animation but keeps numeric changes.
- At 360 px the blend picker and receipt read in one column with no horizontal overflow; species chips and soil-goal selector 44 px; axe clean; each effect icon's accessible name is its visible label.

## Player mental model and learnability

- **Prerequisites:** can plan a rotation and read a field card; no market knowledge needed because a cover has no sale lot.
- **Likely misconception:** every crop ends in a sale. The banner and absent Sell button make termination the harvest.
- **First success:** interseed rye in autumn, terminate in spring, read the Soil Service receipt crediting the next crop.
- **Teaching order:** what a cover is for, seeding window, biomass and nitrogen potential, termination timing, grazing, reading the receipt on the next crop.
- **Safe practice:** first cover is a guided rye-only blend with one terminate step; planner shows early-vs-late trade-offs before confirming.

## Usability risks

- **Looking for a Sell button** - prevention: no price and no sale action; recovery: explain "Cover crops don't go to the elevator — their value is credited to the soil and the next crop."
- **Terminating too late** - prevention: planner warns of rye seed-set and delayed planting; recovery: receipt shows reduced benefit and a weed-pressure chip.
- **Grazing without a herd** - prevention: action disabled with "Requires a herd" and a link; recovery: herd panel opens from the same card.
- **Nitrogen range read as settled** - prevention: label a range before seeding and a settled line on the receipt; recovery: winterkill explained in one sentence.
- **Termination dialog traps the player** - prevention: Escape with discard guard and focus return; recovery: draft keeps blend and date.

## Emotional experience and pacing

- **Before:** stewardship curiosity — farming the soil, not the elevator.
- **During:** quiet watching, a biomass bar rising over winter, a termination decision with a real trade-off.
- **After:** the small pride of a receipt that pays the next crop.
- **Peak and ending:** the Soil Service receipt is the peak; the next crop's inherited chips are the ending. Remove the idle-cover-year feeling.

## Juice and feedback moments

- **Termination posts** (level 3): receipt lands and line items tick onto the next crop's chips; reduced motion: fully posted receipt; sound: opt-in stamp.
- **Biomass grows** (level 1): bar advances with its numeric value; reduced motion: same numbers; sound: none.
- **Blocked sale attempt** (level 1): explanation card appears in place of a price; reduced motion: same; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Does a four-line receipt teach value better than a single "cover bonus" number?
- Is the early-vs-late termination trade-off concrete enough to be a real choice?
- Should grazing be offered in the first cover season, or after the first receipt?

## Acceptance criteria

- [ ] The player can explain what a cover earns without ever seeing a sale.
- [ ] The service receipt lists each effect and where it lands.
- [ ] No UI offers a Sell action for a cover lot.
- [ ] Early-vs-late termination trade-offs are previewed before confirmation.
- [ ] Grazing is discoverable with a herd and clearly disabled with a reason otherwise.
- [ ] The next crop visibly shows effects it inherited.
- [ ] The flow is keyboard-only; blend, drill, herd and implement are pickers, not typed ids.
- [ ] Seed rate and grazing days are bounded, unit-labelled and defaulted safely.
- [ ] Nitrogen credit is a labelled range before seeding and a settled line on the receipt.
- [ ] Blend picker and receipt fit 360 px without overflow and are axe clean.
- [ ] Every effect chip names its source and unit.

## Core dependencies (out of scope)

- Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality exposed by the server.
- Grazing herd interaction; a no-herd persona cannot use it.
- Residue decay and per-field-year service-credit bookkeeping.
- Publishing species identity and an itemised credit breakdown.
