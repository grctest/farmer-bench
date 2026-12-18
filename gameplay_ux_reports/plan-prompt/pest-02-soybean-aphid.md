# Soybean aphid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-02-soybean-aphid.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Pest desk projects the aphid profile's $22/acre, 80% efficacy, 20% maximum loss, 0.18 action threshold and 420-degree-day band (`src/farmbench/engine/pests.ts:355-365`; `src/_elysia/app/src/sessions/observation.ts:4429-4515`), and the Crop protection drawer's compare view offers Spray, `Release <beneficial name>` and `Wait and re-scout` with efficacy, cost and resistance wording (`src/_astro/src/components/game/pest-desk.tsx:1390-1604`; `src/_astro/src/game/pest-plan.ts:1378-1442`). A beneficial catalogue is projected with names, targets, efficacy, cost and persistence (`src/_astro/src/game/pest-plan.ts:821-866`). The two keystones of the fantasy - a visible `spray will also reduce your beneficials by Y%` harm line and a "Beneficials are holding - wait?" suggestion - have no current projection, and the release card names ids more readily than species roles.

## What the prompt asks for

- Make aphid pressure legible early, when it is still cheap to act.
- Teach the economic threshold so "spray because bugs" becomes "spray because it pays".
- Make beneficial insects a visible, usable ally: lady beetles, lacewings, parasitic wasps, predatory mites suppress the same pressure.
- Show resistance growth from repeated same-mode sprays.
- Make an untreated outbreak reduce real soybean yield/grade and follow the lot to the buyer.
- Keep the degree-day band honest: a forecast, not a settled loss.
- Guided Farm: aphid chip, Inbox alert, beneficials tray, plan-queue chores, a suggestion card and journal.
- Manual: More Tools -> Crop protection, scout/spray forms, beneficial release, encyclopedia and field history.
- AI cockpit: pressure chart with threshold, beneficial suppression overlay, spray trace, resistance timeline and loss attribution.
- Acres bounded 1..field acres and defaulted to the whole field; species chosen from tray cards with name, what it eats and release cost.
- An in-dialog receipt with pressure before→after, beneficial count before→after, `$22 x acres` charged once and resistance delta.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is incomplete or generic; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Aphid pressure on a field card | partial | partial | no | Single live observation printed as `name (kind) · pressure vs threshold` (`field-stand-card.tsx:181-194`, `:383-391`) |
| Threshold comparison | partial | partial | no | `ThresholdMeter` uses the action threshold (`pest-desk.tsx:1535-1543`, `:1666-1719`); economic threshold only in scout result |
| `$22/acre x acres`, 80%, 20% | yes | partial | no | Compare cost/efficacy badges (`pest-desk.tsx:1345-1360`; `pest-plan.ts:1387-1440`) |
| 420-degree-day advisory | partial | partial | no | Advisory share text (`pest-desk.tsx:1557-1564`); no band/maturity |
| Beneficial lineup with roles/cost | partial | partial | no | Catalogue profiles with name, targets, efficacy, cost, persistence (`pest-plan.ts:821-866`; `pest-desk.tsx:648-787`) |
| Spray harm to beneficials (`-Y%`) | no | no | no | No harm field projected; engine suppression exists (`beneficials.ts:356-378`) but no UI line |
| "Beneficials are holding - wait?" suggestion | no | no | no | Suggestions panel is generic; no aphid-specific suggestion |
| Beneficial release applies suppression | partial | partial | no | Release option names a profile and cost (`pest-plan.ts:1418-1429`); release button prefills only `field_id` (`pest-desk.tsx:1368-1381`) |
| Resistance before a spray | partial | partial | no | Persisted factor + last mode in Review (`pest-desk.tsx:1606-1637`); no delta |
| Unscouted count "not counted" vs 0 | partial | partial | no | Pressure absent when unscouted (`pest-plan.ts:1316-1318`); no explicit count field |
| Harvest loss attribution | partial | partial | partial | Cause list with estimate loss (`pest-desk.tsx:467-472`; `harvest-attribution.ts:292-307`) |
| Loss follows lot to sale | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Receipt with pressure/beneficial before→after | no | no | no | Generic `ToolReceipt` settlement lines (`action-dialog.tsx:1082-1094`) |
| AI decision trace | no | no | partial | `scout_field`/`spray_field` grouped under pest (`decision-trace.ts:16-19`, `:175-246`) |
| Empty state | partial | no | n/a | "No standing crop has a pest profile" (`pest-desk.tsx:1404-1415`) |

## Gaps

- **Beneficial harm is invisible.** No projection of spray harm to beneficials exists; the option compare shows resistance, not `-18% of your lady beetles` (`pest-plan.ts:1378-1442`). The engine does compute suppression (`beneficials.ts:356-378`) but never publishes a harm line.
- **No "beneficials are holding" suggestion.** The prompt's stance-changing suggestion card has no counterpart; the compare states efficacy and cost neutrally.
- **The release card is id-led.** Cards print `card.id` in monospace (`pest-desk.tsx:666`) and targets as raw ids (`:675`), so species names and "what it eats" are weaker than a field guide.
- **Release does not prefill species.** The compare's Release button only adds `field_id` (`pest-desk.tsx:1368-1381`), so the species named on the card need not be the one released.
- **Degree days are a share.** Advisory text prints the threshold and accrued percentage (`pest-desk.tsx:1557-1564`) with no 420 marker or text summary.
- **Economic threshold is withheld.** "only in the scout result" (`pest-desk.tsx:1538-1543`).
- **Resistance has no preview.** Persisted factor only (`pest-desk.tsx:1606-1637`); bands hard-coded (`:1318-1322`).
- **Alert copy leaks tool names.** `scout_field then spray_field` (`pests.ts:794`) and `Open spray_field` (`game-ui.tsx:103-113`).
- **Receipt omits decision lines.** `receiptLinesFromDetails` filters to settlement keys (`settlement-preview.ts:37-49`, `:63-65`).

## Proposed UX

- **Field chip + aphid drawer:** `Aphid` chip with pressure, status word and beneficial count; drawer header with crop, stage, `Pressure 46 of 100 - treat threshold 18`.
- **Beneficials tray:** one card per species - `Lady beetle`, `Green lacewing`, `Parasitic wasp`, `Predatory mite` - each with `what it eats`, release cost, availability and a `not counted - scout to measure` state. Names, not ids.
- **Treatment compare (the peak):** Spray `$22/acre x 30 ac = $660`, `80% efficacy`, `this spray will also reduce your beneficials by Y%`, resistance up; Release named species with suppression and `no resistance cost`; Wait `$0`, `up to X bu (estimate)`.
- **"Beneficials are holding - wait?" suggestion:** appears when a beneficial profile covers the aphid and pressure is below the economic threshold; opening it lands on the drawer, never a blank form.
- **Degree-day strip:** accrued vs `420 maturity`, tagged `Advisory forecast`, with a text summary; never dollars.
- **Resistance row:** segments with `Same-mode sprays: 2 - resistance rising` and last mode/day.
- **Primary flow:** chip -> drawer -> Compare -> choose Release or Spray -> curated form with acres (1..field, default all) and species/mode prefilled -> Review repeating `Spray 30 acres - $660 - beneficials -18%, resistance +1` -> receipt with pressure and beneficial counts before→after, cash line and `Do another / Done`.
- **Failure copy:** out of stage, no cash, PHI, weather-washed, untreated outbreak, duplicate - each specific, non-destructive and pointing at the next valid action.

## Data and server needs

- Publish a beneficial-harm share per product or state plainly that it is not modelled; `beneficialCatalogue` already carries cost/efficacy/targets (`pest-plan.ts:821-866`) but no harm field.
- Prefill `beneficialId` and `beneficialName` from the chosen tray card; today only `field_id` is prefixed (`pest-desk.tsx:1368-1381`).
- Publish the economic threshold, crop value and preventable loss per acre from `pestTreatmentDecision` (`pests.ts:1055-1117`).
- Publish accrued degree days, the 420 threshold and a maturity day (`pests.ts:850`).
- Publish a resistance preview with current factor and projected factor (`pests.ts:1294`).
- Publish beneficial counts with an explicit `not counted` state; an absent count must never render as 0 (`pest-plan.ts:1316-1318` shows the pattern for pressure).
- Map alert tool names with `toolLabel` (`tool-labels.ts:60-64`); redact `enablingTool` on player surfaces.

## Accessibility

- Full keyboard path; focus moves into the drawer and returns to the chip; the action dialog traps focus and restores it (`action-dialog.tsx:264`, `:284`).
- Status uses icon + word + bar pattern; resistance uses `aria-hidden` bars plus an `sr-only` meter (`pest-desk.tsx:1744-1760`).
- Numbers in `$`, acres, `bu`, days; beneficial counts as integers; species icons carry text labels.
- Reduced motion (`global.css:216-233`) turns pressure animation into a static delta.
- At 360 px the drawer, beneficial lineup and compare stack in one column with no horizontal overflow; 44 px targets on cards and controls; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field once and understands a pest can reduce yield.
- **Likely misconception:** a spray always helps. The compare shows $22/acre, 80% efficacy and the beneficial-harm cost beside free wait and beneficial options.
- **First success:** scout a soybean field, see lady beetles in the tray, and choose release or spray with the trade-off shown.
- **Teaching order:** pressure bar and Scout -> threshold -> spray versus beneficials -> resistance.
- **Safe practice:** a rejection is specific and recoverable; a weather-washed spray is reported, not hidden.

## Usability risks

- **Knocking out the beneficials that were holding aphids** - prevention: harm line before confirm; recovery: lineup explains what each species eats.
- **Spraying when beneficial suppression is high** - prevention: the "holding - wait?" suggestion; recovery: an optional guard refuses the spray.
- **Treating the degree-day band as money** - prevention: tagged advisory; recovery: harvest attribution is the only money readout.
- **Repeated same-mode sprays without noticing resistance** - prevention: resistance meter and last-mode sentence; recovery: rotation flagged in the form.
- **A disabled release with an invisible reason** - prevention: tray card reads `unavailable - arrives day 6` or the shortfall in words; recovery: card links to spray or wait.
- **Trust risk: an unscouted beneficial count read as 0** - prevention: `not counted - scout to measure`; recovery: Scout refreshes counts and the suggestion re-evaluates.

## Emotional experience and pacing

- **Before:** curiosity and a little alarm at a canopy crawling with aphids.
- **During:** careful weighing - allies in the same rows, a cheap rescue, a long-term cost.
- **After:** pride when beneficials held the line, or a clear-eyed lesson when a spray backfired.
- **Peak and ending:** the choice in the aphid drawer is the peak; the harvest attribution beside the settled grade is the ending.
- **Feeling to remove:** reflex spraying that destroys the ally.

## Juice and feedback moments

- **Beneficial release** (level 2): suppression meter rises and aphid pressure dips; reduced motion: static delta; sound: soft chime, opt-in.
- **Spray work order** (level 2): ledger line and journal sentence post once; reduced motion: instant; sound: sprayer, opt-in.
- **Resistance meter** (level 1): segments advance with the same-mode count; reduced motion: same; sound: none.
- **Tray hover/focus** (level 1): each icon expands to "what it eats" and release cost; reduced motion: same; sound: none.

## Open questions

- Do students trust a beneficial-first strategy before they have seen a spray fail?
- Is the lady beetle's role distinct enough from the parasitic wasp without a field guide?
- What share of aphid loss should beneficials alone be able to prevent?

## Acceptance criteria

- [ ] A student can diagnose an aphid outbreak and choose spray versus beneficials without JSON.
- [ ] The threshold decision shows `$22/acre`, `80%`, `20% max loss` and the expected trade-off.
- [ ] Beneficials visibly suppress pressure and sprays visibly harm them.
- [ ] The degree-day band is labelled advisory, never as cash.
- [ ] Resistance rises after same-mode sprays and is visible before the next spray.
- [ ] Loss reaches lot grade/yield and every sale outlet.
- [ ] An unscouted count reads `not counted`, never 0; an unavailable species names its reason.
- [ ] Acres is bounded and defaults to the field; beneficial harm is a share with its base stated.
- [ ] Review repeats cost, harm and resistance before commitment; the receipt settles the same lines.
- [ ] No species id, tool name or JSON appears on the tray or receipt.
- [ ] At 360 px no horizontal overflow and axe is clean with the drawer open; a test names the beneficial-harm warning and receipt stage.

## Core dependencies (out of scope)

- Aphid pressure math, the 420-degree-day band (advisory-only) and the threshold formula are engine-owned.
- Beneficial suppression values and the shared suppression floor are engine data (`src/farmbench/engine/beneficials.ts`).
- Resistance constants and the harvest/settlement path are engine policy; the UI shows settled numbers only.
- A beneficial-harm projection requires a server change; this report does not invent a loss figure.
