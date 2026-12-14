# Silo heating warm wet grain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the storage desk lists lots with a heating flag and wet hours, the Night notice prices a real bushel loss, and aeration exists as an engine tool with equilibrium and fan cost; but the Bin card never names the threshold in force, never previews whether tonight's air can help, and the UI re-derives heating from its own 15.5% / 30 °C numbers instead of the engine's grain-or-oilseed gate, with no season reconciliation of loss against aeration cost.

## What the prompt asks for

- One Bin card showing lot moisture, grain temperature, ambient conditions, wet-holding hours and the heating flag, with the threshold shown and whether it is the grain or oilseed threshold.
- The nightly bushel loss posted as an itemised number with its reason, never a vague spoilage notice.
- Aeration or drying that visibly changes persisted conditions and clears the flag when it should.
- The oilseed difference taught on the card instead of learned the hard way.
- A preventive routine rewarded: check after warm humid days, run the fan before the flag appears.
- Honest previews: the moisture gap, projected flag, fan hours and cost, all labelled estimates.
- Warnings for above-threshold moisture, long wet hours, humid air that makes aeration useless, and an oilseed lot.
- Accessibility: keyboard path, flag as text plus icon plus colour, units, tabular numbers, a full-sentence inbox line, reduced motion, one-time explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card with moisture, temperature, ambient, wet hours and flag | partial | partial | partial | Lot rows carry moisture and wet hours (`protocol.ts:854-857`, `observe-views-slices.ts:199-211`); structures carry aggregate `heating`/`wetHolding` badges (`protocol.ts:828-830`, `storage-desk.tsx:349-357`); no grain temperature, ambient air or limit is typed |
| Threshold in force named (grain vs oilseed) | no | no | no | Two engine gates exist (`storage-logistics.ts:1029-1047`); the desk hardcodes 15.5% moisture and 30 °C (`storage-desk.tsx:23-24,187-204`) and never says which gate applies |
| Nightly bushel loss itemised with reason | partial | partial | partial | `SILO_HEATING` notice quotes bushels and realised cents (`market-system.ts:686-710`); the bin card shows only a `heating` badge, no bushels or reason chips |
| Aeration preview: equilibrium, hours, cost, projected flag | no | partial | partial | `manage_storage action:aerate` computes equilibrium, new moisture, fan cost and spoilage avoided (`storage.ts:1698-1742`, `drying.ts:2140-2285`); the game catalog offers only `Dry stored grain` (`action-catalog.ts:582-588`) |
| Drying batch card | partial | partial | partial | `dry-grain` opens the generic schema form with a dry-run preview (`action-dialog.tsx:136-180`); no dedicated batch card or queue view |
| Season summary: heating loss versus aeration cost | no | no | no | No component aggregates notices or fan postings; the crop desk shows only a bin strip with a heating badge (`crop-desk.tsx:1193-1219`) |
| Warnings: humid night, wet hours, oilseed threshold | partial | partial | no | Generic guidance names warm wet grain (`lot-quality.ts:662-705`); the bin-heating suggestion links to storage (`suggestions.ts:197-221`); no humidity or oilseed warning |
| Empty state and plain-language help | partial | partial | no | Storage notes exist (`storage-desk.tsx:316-318`); the glossary explains wet holding and holding window (`glossary.ts:394-406`) but not equilibrium moisture or aeration |
| Accessibility: text-plus-icon flag, units, reduced motion | partial | partial | partial | Flag badges pair word and colour (`storage-desk.tsx:349-357`); moisture units appear in the table (`storage-desk.tsx:418-423`); no ambient chips, no announcement sentence, no oilseed wording |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- The Storage hints panel re-derives heating from `moisture > 20 && temperature > 20 && hours > 24` (`storage-desk.tsx:187-204`) while the engine gate is 20/20/24 for grain and 15/15/12 for oilseed (`storage-logistics.ts:1029-1073`); an oilseed lot can heat in the engine while the UI says normal, and the UI threshold is not the engine's.
- `StorageLotView` (`protocol.ts:854-862`) omits `grainTemperatureC`, `wetHoldingLimitHours`, `oilseed` and any equilibrium field even though the engine readout computes them (`drying.ts:1727-1847`).
- The structure risk summary is an OR across lots: one `heating` badge with no lot, no bushels, no threshold and no next action.
- Aeration is not an action in the Guided Farm catalog. The only storage verb is "Dry stored grain" with a target moisture (`action-catalog.ts:582-588`), so the fan - the core mitigation - is hidden in the tool index or Manual.
- The aeration equilibrium is computed after the pass, not previewed: the player learns whether the fan could help only from the receipt (`storage.ts:1734-1740`).
- The `SILO_HEATING` notice is a single inbox line; nothing accumulates the season's heating bushels beside fan and drying cost, so the trade the prompt calls "the honest trade" is never shown.
- The humid-night refusal ("aeration will not help tonight") exists only as an engine outcome, never as a sentence on the card.
- Oilseed lots are never marked in the desk, so the lower threshold is invisible until a loss appears.

## Proposed UX

- **Bin card (Crop desk > Bins):** one card per structure with `Bin 2 · 18,400 bu stored`. A moisture gauge with the safe-storage line, `16.8%` and `+3.3 pts over safe`; `Grain 24 °C · Air 19 °C / 91% RH` chips; a wet-hours clock `31 h`; a flag pill `Heating` / `Watch` / `Clear`; and the threshold sentence `Grain threshold: over 20% moisture, 20 °C and 24 h` or `Oilseed threshold: over 15%, 15 °C and 12 h - oilseeds heat sooner`.
- **One action row:** `Run aeration`, `Dry this lot`, `Move lot`, `Sell lot`. Aeration is enabled with an air-quality dot: green when the air is drier than the lot, grey when it is not, with `Tonight's air cannot dry this lot` when humid.
- **Aeration dialog:** air temperature and RH, `The fan can bring this lot to 13.2% in 6 hours`, fan hours, cost at `$1.20/h`, and `The heating flag should clear` labelled a projection. Confirm posts the settled moisture, flag and fan cost; a humid-night refusal explains waiting or drying and offers both.
- **Night alert:** one card per bin that lost grain - `Bin 2: 3.4 bu lost to heating ($41.20). Moisture 16.8%, grain 24 °C, 31 wet hours.` - with a link to the bin and the aeration verb.
- **Season summary:** paired bars of heating bushels lost per bin against aeration and drying dollars, with the total shrink reconciled to the sale write-down as a separate line.
- **Progressive disclosure:** the card shows gauge, flag, threshold and actions; the input breakdown, equilibrium table and per-night history live in a drawer. No more than one bin card expands at a time.
- **Empty state:** `No bins are heating. Warm humid nights after a damp harvest are when this changes.`
- **Primary flow:** notice the flag after a warm humid stretch -> read the threshold and wet clock -> open aeration -> see whether tonight's air helps -> confirm with hours and cost -> watch the flag clear (or read the refusal) -> at season end read the loss-versus-cost bars.

## Data and server needs

- Extend `StorageLotView` (`protocol.ts:854-862`) with `grainTemperatureC`, `wetHoldingLimitHours`, `oilseed`, `thresholdInForce {moisturePct, temperatureC, hours}`, `equilibriumMoisturePct`, `airTemperatureC`, `relativeHumidityPct`, `nextDaySpoilagePct` and `heatingLossBuLastNight`.
- Add a structure-level `heatingLots: readonly string[]` beside `riskSummary` (`protocol.ts:828-830`) so the badge names the lots.
- Promote `aerate` into `action-catalog.ts` with a lot picker and the aeration preview fields from `aerateGrainLot` (`drying.ts:2271-2284`); keep `dry-grain` as its own verb.
- Surface `storageAirForDay` (`storage-logistics.ts:286-320`) in the preview so the humid-night verdict is visible before commitment, not only in the receipt.
- Keep the `SILO_HEATING` notice (`market-system.ts:686-710`) and add the bin id, threshold in force and a stable notice id per lot-night for the season roll-up.
- Aggregate the season summary from notices and utilities postings; do not re-derive the loss in the UI.
- Allowlist the new lot keys in the observation redaction layer (`observation.ts:308-311` pattern) so all three modes read the same values.

## Accessibility

- Keyboard path: Bins -> bin card -> Aeration -> confirm, with focus restored to the card and `Escape` closing the dialog.
- The flag is text plus icon plus colour; the threshold sentence is always visible beside the flag.
- Units are consistent and tabular: `%` moisture, `°C`, `h` wet hours, `$` cost, `bu` loss.
- Reduced motion: the flag flips instantly, counters jump to their values, and the season bars render at final width (`global.css:216-219`).
- The Night loss is announced as a full sentence in the inbox and as an `aria-live="polite"` line, not only a delta chip.
- One-time tooltips explain "wet-holding hours", "equilibrium moisture" and "aeration".

## Player mental model and learnability

- **Prerequisites:** damp grain spoils, bins can be ventilated, and a fan costs money.
- **Likely misconception:** "cold air fixes everything" or "if it is not smoking it is fine." The correction is the moisture-plus-temperature gate, the equilibrium line and the oilseed threshold.
- **First success:** running aeration on a dry night and watching `Watch` turn to `Clear` with the moisture number settling down.
- **Teaching order:** moisture -> temperature -> wet hours -> flag -> fan on a dry night -> fan on a humid night does nothing -> drying -> the oilseed threshold.
- **Safe practice:** practice mode with a small damp lot; the fan cost is small and the nightly loss is bounded.

## Usability risks

- **The fan runs on a humid night and looks broken** - prevention: the dialog states whether tonight's air can help, with the equilibrium moisture; recovery: it offers drying or waiting.
- **The heating flag is confused with the dust-fire index** - prevention: separate cards and words, with a link that explains how they relate (`infrastructure-assets.ts:2913-2943` is the related bin path); recovery: each card states its own threshold.
- **Trust risk: the nightly loss looks arbitrary** - prevention: the Night alert itemises bushels, moisture, temperature and the flag; recovery: the season summary reconciles the total against fan and drying cost.
- **The oilseed threshold is missed** - prevention: the threshold in force is always named and oilseed lots carry a badge; recovery: the card shows the lower line and the reason.
- **The UI says normal while the engine heats** - prevention: read `siloHeatingRisk` from the observation instead of recomputing it; recovery: the Night notice remains the settlement of record.

## Emotional experience and pacing

- **Before:** mild unease - warm nights after a damp harvest.
- **During:** a quiet practical routine of checking and running the fan, one decision each evening.
- **After:** relief when the flag clears; a fair, itemised sting when bushels are lost.
- **Peak and ending:** the peak is the flag clearing after a dry-night aeration; the ending is the season's loss-versus-cost bars. Remove helplessness and hidden decay.

## Juice and feedback moments

- **Heating flag clears** (level 2): the pill flips to `Clear` and the moisture number settles to its value; reduced motion: instant flip; sound: a soft fan wind-down, opt-in.
- **Night loss posts** (level 2): the bushel count on the bin card steps down to the settled value while the inbox line appears; reduced motion: final number; sound: one low muted tone, opt-in.
- **Aeration on a dry night** (level 1): the air chips turn favourable and the equilibrium line drops; reduced motion: static values; sound: none.

## Open questions

- Does the player understand "equilibrium moisture" better as a number or as "the fan can dry it to 13%"?
- How many nights of loss change behaviour - is one itemised loss enough?
- Should the oilseed threshold be taught by the first oilseed lot or by a guide card before it is stored?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Bin card shows moisture, temperature, ambient conditions, wet hours and the heating flag before the Night pass, with the threshold in force named.
- [ ] The oilseed threshold is shown distinctly for oilseed lots, and a grain lot never displays the oilseed line as if it applied.
- [ ] The nightly loss is posted once per affected lot-night as itemised bushels with a reason.
- [ ] Aeration previews whether tonight's air can help, and the settled flag state is posted afterwards.
- [ ] The season summary reconciles heating losses against aeration and drying costs.
- [ ] Where the engine publishes no value (for example a mixed-lot threshold), the card says `not available` rather than guessing.

## Core dependencies (out of scope)

- The grain and oilseed heating thresholds, the Night loss formula and the wet-holding clock are engine calibration (`storage-logistics.ts`, `drying.ts`); the UI displays them.
- Aeration equilibrium, drying capacity and lot grading are engine authority.
- Where the observation readout and the Night loss predicate use different thresholds, that is an engine consistency issue; the UI must not silently harmonise them by inventing a number.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The Storage hints panel re-derives heating from `moisture > 20 && temperature > 20 && hours > 24` (`storage-desk.tsx:187-204`) while the engine gate is 20/20/24 for grain and 15/15/12 for oilseed (`storage-logistics.ts:1029-1073`); an oilseed lot can heat in the engine while the UI says normal, and the UI threshold is not the engine's.
  - `StorageLotView` (`protocol.ts:854-862`) omits `grainTemperatureC`, `wetHoldingLimitHours`, `oilseed` and any equilibrium field even though the engine readout computes them (`drying.ts:1727-1847`).
  - The structure risk summary is an OR across lots: one `heating` badge with no lot, no bushels, no threshold and no next action.
  - Aeration is not an action in the Guided Farm catalog. The only storage verb is "Dry stored grain" with a target moisture (`action-catalog.ts:582-588`), so the fan - the core mitigation - is hidden in the tool index or Manual.
  - The aeration equilibrium is computed after the pass, not previewed: the player learns whether the fan could help only from the receipt (`storage.ts:1734-1740`).
  - The `SILO_HEATING` notice is a single inbox line; nothing accumulates the season's heating bushels beside fan and drying cost, so the trade the prompt calls "the honest trade" is never shown.
  - The humid-night refusal ("aeration will not help tonight") exists only as an engine outcome, never as a sentence on the card.
  - Oilseed lots are never marked in the desk, so the lower threshold is invisible until a loss appears.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
