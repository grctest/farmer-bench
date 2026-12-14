# Hay windrow weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/56-hay-windrow-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine cures windrows under real weather, refuses wet bales and caps combustion loss, and storage guidance explains moisture risk, but the dashboard never shows a curing windrow: the forage-lot projection is keyed wrong, and there is no bale dialog with a threshold, provenance or capacity.

## What the prompt asks for

- A windrow card: moisture against the safe threshold, drying trend, rain risk band and the age of the reading.
- A cut preview with weather-derived starting moisture, field and crop, and what the cut commits.
- A bale dialog: moisture vs threshold, storage lot and free capacity, provenance to be recorded, and the expected loss if refused.
- A hay storage card: lots with moisture, quantity, spoilage, combustion risk, and the feed budget beside them.
- A combustion alert naming the lot, the causing moisture, the capped loss and what remains.
- Honest refusals: too wet, storage full, a moisture label that cannot be overwritten, and "dry-down unavailable" instead of a guessed number.
- Night-pass receipts: the cure runs without the player and the morning card shows moisture change and spoilage charges.
- A season recap comparing early, on-time and late bales.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Windrow moisture, trend, rain risk | no | no | no | Windrows exist in engine state `forage.ts:205-217`; no windrow is projected `observe.ts`/`observation.ts` |
| Cut preview with weather moisture | partial | partial | no | Cut verbs exist as work orders `registry-work-order-forage.ts:31`; harvest `use:"forage"` `field-work.ts:650`; no preview of starting moisture |
| Bale dialog with threshold/capacity/provenance | no | partial | no | Baling is a work order `registry-work-order-forage.ts:31`; storage intake is capacity-gated `storage.ts:148-230`; no dialog |
| Hay storage lots | no | no | no | Forage lots are projected `protocol.ts:1138-1150`; the projection is keyed `id` but filtered on `lotId` `observation.ts:770-790`, so the card always shows the empty state `equipment-desk.tsx:1492-1494` |
| Moisture guidance and spoilage | partial | partial | no | `lot-quality.ts:757-796`, `storage-desk.tsx:157-235`; only for lots that reach the storage desk |
| Combustion alert with capped loss | partial | no | no | Engine cap and event `forage.ts:153-159`, `forage.ts:731-800`; `combustionRiskPct` in `ForageLotView` `protocol.ts:1148`; no alert panel |
| Honest refusals | partial | partial | no | `WET_BALING_COMBUSTION_RISK` and `PREREQUISITE` codes `forage.ts:922-928`; codes are explained generically `language.ts:32-38` |
| Night cure receipt | no | no | no | Night pass exists `forage.ts:679-800`; day recap shows only aggregate cash/alert deltas `feedback.ts:76-105` |
| Season recap bale timing | no | no | no | No forage rows `season-recap.ts:19-40` |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- The forage-lot view is empty by construction: `FORAGE_LOT_KEYS` keeps the engine's `id` (`observation.ts:770-782`) while `ForageLotView` declares `lotId` (`protocol.ts:1138-1150`) and `list` filters on `entry.lotId` (`observation.ts:171-180`). The Equipment desk therefore always says "No baled forage on hand" (`equipment-desk.tsx:1492-1494`).
- Curing windrows are never projected, even though they carry moisture, quality, rain hits and status (`forage.ts:205-217`) and advance from daily weather (`forage.ts:568-600`).
- There is no bale dialog: the safe threshold, free storage capacity and the provenance stamp are decided entirely inside `baleForage` (`forage.ts:907-960`) and shown only as a tool result.
- The moisture glossary is grain-oriented (`glossary.ts:88-95`); curing, windrow, provenance and combustion have no plain-language entries.
- The weather strip that would show the rain band exists only in Manual (`weather-card.tsx:74-107`); the Guided Farm top bar shows high/low/rain for today only (`farm-summary.tsx:83-88`).
- Combustion is a notice and a silent lot change (`forage.ts:782-798`); the player sees no lot card heating, no capped-loss line and no remaining quantity.
- No feed budget beside the hay storage, and no season recap of bale timing even though early-cut/rain pricing is already state-derived (`forage.ts:944-960`).

## Proposed UX

Primary flow on the Forage section of the Equipment (or Crop) desk:

1. **Windrow card** per cut: `F-3 · alfalfa · 22% moisture (threshold 18%)`, a trend line `drying -3%/day` with an arrow and words, a rain band `0.6 mm tonight`, and `read 4 h ago`. The reading age is always visible because one stale value should not be trusted all day.
2. **Cut action** with a preview: field, crop, the weather-derived starting moisture labeled `estimate`, expected dry-down days, and the feed budget impact. Confirm commits the windrow and posts it to the card stack.
3. **Bale dialog**: `Moisture 17% - safe`, storage lot picker with `free 240 bales`, the provenance line `F-3 · cut day 120 · baler #2`, and if refused `Too wet: 22% > 18%. Expected loss if forced: none - the windrow keeps curing`. No force option; the refusal is a teaching line with the next check time.
4. **Hay storage card**: one row per lot with moisture, quantity, quality, spoilage trend, combustion risk band as icon + text + percent, and the feed budget beside it. A risky lot carries `Heating - open or spread`.
5. **Combustion alert**: `Lot H-12 heated at 24% moisture: 180 kg lost (cap 20%), 620 kg remain.` posted as an alert and a journal line.
6. **Morning receipt**: after the Night pass, a compact card `Overnight cure: F-3 22% -> 19%; H-12 spoilage -8 kg` instead of only a cash delta.
7. **Empty state**: "No hay in storage. The first cut window is on the weather strip - check the drying trend before you cut."

Progressive disclosure: one windrow and one dry day first; the rain band and bale threshold second; combustion and multi-lot storage later.

## Data and server needs

- Fix the forage-lot projection: map the engine `id` to `lotId` (or change `ForageLotView` and the filter), and add `storageId`, `testedRfv` and `foragePriceFactor` so provenance and sale-side truth are visible.
- Project curing windrows (fieldId, cropId, cut day, cut acres, moisture, quality, rain hits, status) into the Equipment desk view.
- Expose the safe moisture band per crop (`forage.ts:83-90`) and the storage free capacity beside the bale verb.
- A bale preview endpoint returning moisture now, threshold, free capacity, provenance and expected outcome before commit; the baling itself stays engine authority.
- Combustion and spoilage notices surfaced as typed alerts with lot, loss and remaining quantity; a morning cure receipt line.
- Season recap rows for bales by timing (early, on-time, late, rained-on) from the persisted price factor.

## Accessibility

- Moisture is a number with `%` and a threshold line, never a colour band; the trend is an arrow with text.
- Combustion risk is icon + text + number; the storage list works without the barn illustration.
- Keyboard path: windrow card -> bale dialog -> storage lot -> confirm, with focus restored to the windrow.
- Reduced motion: the moisture number steps to its value instead of animating a gauge.
- Plain copy for curing, windrow, provenance and combustion, explained on first use.
- Sound is opt-in; the combustion warning has a text equivalent.

## Player mental model and learnability

- **Prerequisites:** hay must dry before baling, and wet hay heats in storage.
- **Likely misconception:** "Hay that looks dry is safe" or "rain only matters at cutting." The windrow card shows moisture as a number and the storage card shows what a damp lot does overnight.
- **First success:** baling at the right moisture and seeing a clean lot with provenance in the barn.
- **Teaching order:** cut -> cure -> moisture -> bale -> storage -> spoilage or combustion.
- **Safe practice:** a small practice windrow with a dry forecast and a generous storage lot.

## Usability risks

- **One moisture reading is trusted for the whole day** - prevention: the card shows the reading's age and the trend; recovery: the bale dialog re-reads the current value.
- **Wet hay is baled to save time** - prevention: the refusal states the threshold and what the windrow will do instead; recovery: the windrow keeps curing.
- **Storage overflow is discovered at bale time** - prevention: free capacity is in the bale dialog; recovery: free a lot or sell.
- **Trust risk: a lot's moisture label is assumed editable** - prevention: provenance is shown as recorded at bale time; recovery: the receipt is the truth.

## Emotional experience and pacing

- **Before:** opportunity - the grass is ready and the forecast has a gap.
- **During:** sky-watching tension as moisture falls slowly and the rain band moves.
- **After:** satisfaction from a barn of good hay, or the sting of a hot bale with a clear cause.
- **Peak and ending:** the peak is baling just before the rain; the ending is the winter feed budget. Remove spreadsheet fatigue - few numbers, each deciding something.

## Juice and feedback moments

- **Overnight cure** (level 1): the moisture value falls with a short tick and the trend updates; reduced motion: final number; sound: none.
- **A bale is minted** (level 2): the lot appears with its provenance stamp and moisture; reduced motion: static lot; sound: one soft bale drop, opt-in.
- **Combustion alert** (level 2): the lot card heats with an amber warning and the capped loss; reduced motion: static card; sound: one low warning note, opt-in.

## Open questions

- How many windrows can a player track before the forage desk becomes a list?
- Should spoilage be visible before a lot is opened, or discovered on use?
- How harsh should a wet-bale combustion be for a first-time student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Windrow moisture and its trend are visible before cutting and baling.
- [ ] The bale action refuses wet hay with a plain reason.
- [ ] Storage capacity and lot provenance are shown in the bale dialog.
- [ ] Spoilage and combustion are attributed to a lot and its moisture.
- [ ] A moisture label cannot be forged or overwritten.

## Core dependencies (out of scope)

- Drying physics, the maximum drying air temperature, spoilage and the combustion cap are engine-owned (`forage.ts`, `forage-constants.ts`); the UI displays their results.
- Seeded daily weather drives windrow moisture; the UI shows the weather-derived value and never accepts a caller-declared label.
- Storage capacity, lot provenance and the ordinary hay lot are engine authority; the UI reflects them.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The forage-lot view is empty by construction: `FORAGE_LOT_KEYS` keeps the engine's `id` (`observation.ts:770-782`) while `ForageLotView` declares `lotId` (`protocol.ts:1138-1150`) and `list` filters on `entry.lotId` (`observation.ts:171-180`). The Equipment desk therefore always says "No baled forage on hand" (`equipment-desk.tsx:1492-1494`).
  - Curing windrows are never projected, even though they carry moisture, quality, rain hits and status (`forage.ts:205-217`) and advance from daily weather (`forage.ts:568-600`).
  - There is no bale dialog: the safe threshold, free storage capacity and the provenance stamp are decided entirely inside `baleForage` (`forage.ts:907-960`) and shown only as a tool result.
  - The moisture glossary is grain-oriented (`glossary.ts:88-95`); curing, windrow, provenance and combustion have no plain-language entries.
  - The weather strip that would show the rain band exists only in Manual (`weather-card.tsx:74-107`); the Guided Farm top bar shows high/low/rain for today only (`farm-summary.tsx:83-88`). - likely addressed - verify (matches delivered: weather strip)
  - Combustion is a notice and a silent lot change (`forage.ts:782-798`); the player sees no lot card heating, no capped-loss line and no remaining quantity.
  - No feed budget beside the hay storage, and no season recap of bale timing even though early-cut/rain pricing is already state-derived (`forage.ts:944-960`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
