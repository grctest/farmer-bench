# Alfalfa (perennial forage) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-14-alfalfa.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Alfalfa is a real crop in the current farm: the equipment desk has a "Forage planner" with Mow / Rake / Bale buttons and a windrow list showing crop, status, rain hits, rain-risk days, moisture percent, days curing and a quality gauge (`src/_astro/src/components/game/equipment-desk.tsx:2705-2785`), the mow action explicitly names alfalfa and cover mixes (`src/_astro/src/game/action-catalog.ts:283-292`), and storage advice names the combustion risk above 18% bale moisture and heating above 30 °C (`src/_astro/src/game/lot-quality.ts:893-932`). But the perennial fantasy is not delivered: there is no four-cut calendar strip, no stand-age badge ("Year 2 of 3"), no stand review with a keep-or-rotate recommendation, no legume bonus preview, and no cure-window forecast on the cut planner. The `PerennialDesk` that exists is an orchard/vineyard block desk with prune/thin/harvest windows and vintages (`src/_astro/src/components/game/perennial-desk.tsx:197-236`), not an alfalfa stand view.

## What the prompt asks for

- Establish a perennial stand and take four cuttings (May, June, August, September) across multiple years.
- Make cut and bale decisions from an in-game cure-window forecast.
- Protect hay quality: chase US No.1 premiums, avoid rain damage and wet baling.
- Treat the stand as a living asset: correct pH, maintained P/K, trafficable ground, visible stand age.
- Learn why a legume needs no nitrogen, why wet hay is a fire risk, why alfalfa gifts the next crop.
- Guided Farm: stand field card with four-cut strip, Hay Barn card, step-by-step Cut → Cure → Bale → Store.
- Manual: crop guide, field status, cut/bale work orders, lime/fertilizer plan, hay sale, stand review.
- AI cockpit: per-cut decision log with snapshots, moisture, grades and stand-age timeline.
- Cut day is a select of forecast open days; field/cutter/crew/baler are pickers of what is free, with busy machines shown disabled and the reason in the option.
- Bale moisture read-only with a % unit; sale tonnes bounded by stored tonnes; replant seed 17.5 lb/ac; lime tonnes default to close the pH gap.
- Accessibility: keyboard field-to-confirm path, band labels/icons/pattern, tabular units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Alfalfa guide ("why alfalfa is different") | no | no | no | Crop guide is generic (`crop-desk.tsx:1690-1744`); no perennial/hay/nitrogen-fixing page |
| Four-cut calendar strip / stand-age badge | no | no | no | No "Year 2 of 3" or four-cut strip; `PerennialDesk` is orchard/vineyard windows and vintages (`perennial-desk.tsx:197-236`) |
| Cut planner with five-day cure forecast | no | no | no | Forage planner shows a cut-window line only (`equipment-desk.tsx:2728-2737`); no forecast strip or cut-now-vs-wait comparison |
| Cut / bale / store work orders | partial | partial | no | Forage planner buttons Mow / Rake / Bale (`equipment-desk.tsx:2709-2727`); mow action names alfalfa (`action-catalog.ts:283-292`) |
| Windrow card with moisture and quality | yes | yes | no | Windrow list shows moisture, days curing, quality gauge, rain hits and rain risk (`equipment-desk.tsx:2738-2785`) |
| Hay moisture bands with combustion warning | partial | partial | no | Forage guidance warns above 18% moisture and 30 °C with combustion language (`lot-quality.ts:893-932`) |
| Hay barn capacity and lot table | partial | partial | no | Storage desk lists lots with flags and a risk table (`storage-desk.tsx:167-226`, `:811-881`); no barn capacity bar |
| pH / P/K / trafficability on field card | partial | partial | no | Stand card reads pH, limeStale, trafficable, trafficabilityReason, soil water (`field-stand-card.tsx:143-160`); not shown as a stand asset strip |
| Legume nitrogen / rotation bonus | partial | partial | no | `LEGUMES` includes alfalfa (`crop-plan.ts:473`); rotation verdict shows accepted/penalised and consecutive years (`crop-desk.tsx:1922-2035`), but no +2% bonus preview |
| Sale ticket with grade and moisture discount | partial | partial | no | Lot-quality ticket shows grade discount, moisture discount and dockage (`lot-quality.ts:39-150`) |
| Stand review / rotate-or-keep | no | no | no | No stand review surface; rotation advice is a one-line verdict (`crop-desk.tsx:2022-2024`) |
| Empty state / first guided cut | no | no | no | Equipment desk says "No windrows curing. Mow alfalfa or a cover mix" (`equipment-desk.tsx:2738-2741`) |

## Gaps

- **No stand identity.** The four-cut calendar and "Year 2 of 3" badge are absent; the existing `PerennialDesk` is for orchards/vineyards (`perennial-desk.tsx:197-236`).
- **No cure-window forecast.** The forage planner shows only a cut-window line (`equipment-desk.tsx:2728-2737`) — no five-day rain/humidity outlook, no cut-today-versus-wait comparison.
- **Wet-bale consequence is a sentence, not a gate.** Forage guidance names combustion (`lot-quality.ts:901-909`), but the bale action has no read-only moisture band or red confirmation.
- **Stand asset fields are scattered.** pH, trafficability and lime staleness are read by the stand card (`field-stand-card.tsx:143-160`) but never assembled into a stand review with a rotate recommendation.
- **The legume bonus is invisible.** `crop-plan.ts:473` classifies alfalfa as a legume, but the rotation view says per-year penalty and legume N credit are "not published in this view" (`crop-desk.tsx:2027-2030`).
- **No Hay Barn capacity view** and no bounded sale/replant/lime inputs.

## Proposed UX

- **Alfalfa stand field card.** Acreage, "Year 2 of 3" stand badge, cuts remaining, four per-cut stage chips, pH chip, trafficability chip and next-cut countdown. Build on the stand card's existing pH/lime/trafficability reads (`field-stand-card.tsx:143-160`).
- **Cut planner sheet.** A select of open forecast days (never a typed date), predicted bloom date, a five-day rain/humidity strip, and "cut today vs wait two days" side by side — expected tonnes labelled an estimate, grade risk and effect on the next cut. Field, cutter, crew and baler are pickers of what is free; a busy machine stays listed, disabled, with the reason in the option (`entity-options.ts:76-138`).
- **Hay moisture meter.** Four labelled bands — too dry (<14%), ideal (14-16%), safe (15-18%), risky (>18%), hazardous (>22%) — with icon and text, never colour alone. Baling above 22% opens a red confirmation: "Spontaneous combustion risk — dry first or bale anyway"; reuse the action dialog's dirty-guard Escape and focus return (`action-dialog.tsx:264,284`).
- **Hay barn.** Capacity bar and lot table (lot, tonnes, moisture, grade, days stored, heat risk) with "check for heating"; build on the storage lot passport (`lot-quality.ts:378-552`).
- **Sale ticket and stand review.** Grade, tonnes, price, moisture discount, freight and net; at dormancy show stand age, cuts taken, average grade and a keep-or-rotate recommendation that previews the +2% quality bonus to the next crop (`crop-desk.tsx:2027-2030` names the missing ledger).
- **Guide page.** "Why alfalfa is different": perennial, nitrogen-fixing, four cuts, hay not grain. Reuse **Records/Crop guide**, **farm map**, **field card**, **equipment desk**, **storage desk**, **action dialog**, **market desk**, **plan tray**, **suggestions** and the **AI cockpit**; no new desk. In Guided Farm the first cut is a step-by-step sequence at juice 2; Manual stays level 1.

## Data and server needs

- Publish stand age/cuts remaining and the four-cut calendar in field status; the stand card currently publishes no cutting fact for alfalfa (`field-stand-card.tsx:25-30` is flower-specific).
- Publish a five-day cure forecast (rain and humidity) and cut-now-versus-wait outcome bands.
- Publish bale moisture bands and a heat/spontaneous-combustion gate so the UI can confirm, not merely advise (`lot-quality.ts:893-932` is display-only).
- Publish the legume rotation quality bonus at plan time, not only a generic verdict (`crop-desk.tsx:2027-2030`).
- Redaction: a missing moisture reading says "no reading" and blocks baling, never 0%.

## Accessibility

- Full keyboard route field card → cut planner → confirm; focus moves into the dialog and returns on close (`action-dialog.tsx:264,284`).
- Moisture bands use label, icon and pattern as well as colour; numbers use tabular figures with units (t, ac, %, $/t).
- Reduced motion disables weather-map animation and shows a text forecast summary; screen readers announce cut results and inbox receipts.
- At 360 px planner, meter and barn stack in one column with no horizontal overflow; moisture input and band chips at least 44 px; axe clean.

## Player mental model and learnability

- **Prerequisites:** can read a field card; knows hay is not grain; has seen a moisture reading on a harvested lot.
- **Likely misconception:** hay is safe once dry enough to bale. The barn shows heat risk and the meter names the hazardous band above 22%.
- **First success:** one guided cut, windrow cures, bale in the 15-18% safe band, store without a heat alert.
- **Teaching order:** four-cut calendar, curing and moisture bands, baling/storage heat, P/K and pH, stand age and the rotation bonus.
- **Safe practice:** the first cut is a guided sequence; cut-now-versus-wait shows both outcomes before the blade drops.

## Usability risks

- **Baling wet hay** - prevention: meter names the band and a red confirmation says "spontaneous combustion risk"; recovery: dry first or bale anyway with the risk recorded.
- **Cutting into a rain window** - prevention: five-day forecast on the planner; recovery: rain on the windrow shows a grade downgrade and a turn/dry option.
- **Stand-age decline mistaken for a bad year** - prevention: "Year 2 of 3" badge and per-season cut potential stay visible; recovery: stand review explains the rotate-out bonus.
- **Disabled Cut or Bale with no visible reason** - prevention: the button names the missing crew, machine or open window; recovery: links to the crew panel or next open day.
- **Missing moisture read as dry** - prevention: meter says "no reading" and blocks baling; recovery: re-test or bale-anyway with risk recorded.

## Emotional experience and pacing

- **Before:** quiet anticipation — reading the sky before the first cut.
- **During:** attentive curing with the moisture meter as the main instrument.
- **After:** satisfaction at a clean US No.1 lot, or an honest cost when rain got there first.
- **Peak and ending:** the bale coming in at the right moisture is the peak; the keep-or-rotate call is the ending. Remove the spreadsheet feeling.

## Juice and feedback moments

- **Windrow cures** (level 2): gauge eases from risky to ideal; reduced motion: numeric band; sound: none.
- **Bale formed** (level 2): windrow compresses into a bale with its record; reduced motion: bale card; sound: opt-in thump.
- **Wet-bale confirmation** (level 1): red confirmation holds the risky number and dry-first option; reduced motion: same; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Is the 14-16% ideal band narrow enough to teach judgement without feeling like a trick?
- How loud should the barn-fire consequence be before it becomes punishment?
- Do players understand stand age as an asset, or only a countdown to replant?

## Acceptance criteria

- [ ] The player can cut, bale, store and sell a hay lot without JSON or a tool name.
- [ ] The cut planner shows a cure forecast and cut-now-versus-wait comparison before commitment.
- [ ] Wet baling shows the combustion risk and requires explicit confirmation.
- [ ] Every cut produces a windrow, lot and inspectable journal/inbox entry.
- [ ] Stand age and its effect on next season's cuts are visible on the field card.
- [ ] Grade discounts appear on the sale ticket; the rotation bonus is previewed for the following crop.
- [ ] The full loop is keyboard-only; pickers, not typed ids.
- [ ] Bale moisture is bounded (8-30%) and unit-labelled; sale quantity bounded by stored lot.
- [ ] The cut planner's tonne figure is an estimate and the receipt shows settled tonnes, grade and price.
- [ ] Planner and barn fit 360 px with no horizontal overflow and no serious/critical axe violations.

## Core dependencies (out of scope)

- Per-cut GDD windows and stand-age decay in field status.
- Hay moisture, heating/combustion and rain-damage grading.
- The rotation quality bonus readable at plan time.
- A distinct forage-cutter machine scope so a combine can be rejected — a core guarantee, not a UI choice.
