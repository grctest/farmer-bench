# Honey humidity and storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/35-honey-humidity-storage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already grades honey, accumulates storage climate from the weather, prices extraction labour and capacity, and blocks sale during a residue hold, but the dashboard has no honey-house, lot, storage-room or hold surface; the only renderer of apiary data is a scalar filter that cannot display the array-shaped projection.

## What the prompt asks for

- One honey-house card showing grade, moisture, storage temperature and humidity, and any residue hold.
- Extraction limited by workers and equipment, with the kg-per-worker-day capacity shown, not hidden.
- Storage suitability before a lot goes in: warm humid storage downgrades, cold storage risks crystallization, each store shows a suitability word and the reason.
- A residue hold banner that pauses processing and sale, with the source treatment and release date, and no dismiss button.
- Sale by grade, with a ticket that shows how storage quality changed the price.
- The weather link: daily humidity and temperature drive the storage climate, shown on the honey house.
- A season recap showing whether good storage paid.
- Screens: honey-house summary, lot card, storage room card, extraction planner, hold banner, weather strip, sale ticket and an empty state.
- Manual: `get_apiary_quality`, `honey_grade`, `extraction_plan`, `dry_storage` and sale forms with lot pickers.
- AI cockpit: the apiary view with grade, storage climate, hold status, the calls made and the price delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honey-house summary: grade, moisture, climate, hold | no | partial | no | The apiary projection carries `honeyKg`, `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct` and `withdrawalActive` (`src/farmbench/engine/observe-views.ts:3742-3774`); `desks.apiary` is `unknown` (`src/_elysia/app/src/protocol.ts:936`) |
| Lot card with grade trend | no | partial | no | `get_apiary_quality` returns grade, moisture, purity, standing and extraction labour (`src/farmbench/tools/registry/foundation.ts:757-775`); the generic storage lot passport shows moisture, holding temp and RH but no grade trend or hold (`src/_astro/src/game/lot-quality.ts:389-420`) |
| Storage suitability: humid downgrade vs cold crystallization | no | partial | no | `dryStorageSuitability` and `honeyStorageTempC` exist (`src/farmbench/engine/apiary-quality.ts:246-336`); `apiaryStorageQuality` flags `crystallized` (`apiary-quality.ts:339-396`); no component reads them |
| Extraction planner: kg per worker-day, workers, equipment | no | partial | no | `HONEY_EXTRACTION_KG_PER_WORKER_DAY` is 200 (`apiary-quality.ts:17`); `apiaryExtractionLabour` prices the crew (`apiary-quality.ts:208-244`); the harvest tool gates on capacity (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:143-190`) |
| Residue hold blocks processing and sale, with source and release | partial | partial | partial | `apiarySaleBlocked` gates every honey outlet (`src/farmbench/engine/food-safety.ts:1008-1027`); `honeyTradeBlocked` returns the reason and enabling tool (`registry-apiary-harvest.ts:36-59`); the hold alert names the tick (`src/farmbench/engine/observe-alerts.ts:2544-2552`); `clear_honey_residue` exists (`src/farmbench/tools/registry/food-safety-residue-lab.ts:308-313`) |
| Sell by grade with a storage-effect line | partial | partial | partial | The lot table shows grade and moisture (`src/_astro/src/components/game/market-depth.tsx:112-150`); the buyer channel gate is engine-side (`apiary-quality.ts:963-991`); no ticket line attributes price to storage |
| Weather reflected in storage climate | no | partial | no | `advanceHoneyStorage` averages ambient humidity and temperature into the store (`apiary-quality.ts:310-336`); the Weather card shows humidity only (`src/_astro/src/components/play/weather-card.tsx:104-108`) |
| Season recap of storage strategy | no | no | no | The recap folds apiary into the herd-value estimate (`src/_astro/src/game/season-recap.ts:146-150`) and shows no honey story |
| Buyer channel refusal lists alternatives | partial | partial | no | The gate returns `BUYER_SUSPENDED`/`BUYER_CHANNEL_CAP` (`apiary-quality.ts:963-991`); a refusal surfaces as a tool code, not a list of channels |
| Accessibility: grade word + chip, units, persistent hold, reduced motion | partial | partial | no | Grades are rendered as text in the lot table (`market-depth.tsx:119,243`); there is no hold region and no honey-specific motion |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No apiary desk exists.** The Farm Office desk registry has no apiary entry (`src/_astro/src/components/game/office-dialog.tsx:191-213`), and the Animals tab only claims hive records through its kind regex (`animals-desk.tsx:45-48`).
- **The apiary projection has no renderer.** `desks.apiary` is bounded into `DeskViews` as `unknown` (`protocol.ts:936`, `src/_elysia/app/src/sessions/observation.ts:620-638`), and the only consumer, the "Apiary channel" panel, keeps scalar keys from an object (`neighbours-desk.tsx:285-291`) while the observation is an array - so it renders nothing.
- **A hive record shows no live metrics.** `liveMetricsFor` routes record kinds to `fields`, `herds`, `inventory` and similar (`src/_astro/src/game/record-context.ts:17-34`); apiary colonies match none of them and `TurnContext` has no apiary array (`protocol.ts:1195-1212`).
- **The hold is enforced but invisible.** `apiarySaleBlocked` stops the sale (`food-safety.ts:1008-1027`) yet no banner, lot badge or ticket line shows it; the alert sits in a tab that lists at most ten alerts (`journal-panel.tsx:352-358`).
- **No extraction planner.** `harvestCapacity` computes the binding line or store (`apiary-quality.ts:913-958`) but the Guided Farm has no capacity meter; `manage_bees` is only a generic specialist row built from the live tool list (`action-catalog.ts:1250-1265`).
- **No storage suitability word anywhere.** `dryStorageSuitability` returns issues and a post-days grade (`apiary-quality.ts:246-303`) that never leave the engine.
- **No weather-to-honey link** in either direction: the Weather card does not mention storage (`weather-card.tsx:71-110`) and the storage desk does not mention weather (`storage-desk.tsx:88-140`).
- **No season honey recap.** The only apiary money line is a terminal sum in the herd-value estimate (`season-recap.ts:149`).

## Proposed UX

- **Apiary desk in the Farm Office**, next to Animals, with four tabs: Colonies, Honey house, Contracts, Spray. The Honey house tab is this feature; the others serve the sibling prompts.
- **Honey-house header**: total kg, lots by grade (A/B/C/processing as chips with counts), average moisture, and a two-needle comfort dial for the room's temperature and humidity. One sentence under it: "Cool and dry holds grade; warm and damp slips it."
- **Lot cards**: grade chip (letter + word + droplet icon), moisture %, age, store name, hold flag, and a trend word ("stable", "slipping", "crystallizing") derived from the engine's storage days and suitability, never computed client-side.
- **Storage room card**: one row per store with temperature, humidity, a suitability word ("good", "drying risk", "warm and damp") and the reason. A warm humid store shows the downgrade risk; a cold store shows the crystallization risk and the warming remedy if the engine offers one.
- **Extraction planner**: honey waiting in supers, extraction capacity, kg per worker-day, workers available, booked hours and cost. Extract is a preview-then-confirm dialog with the capacity used and the labour booked.
- **Hold banner** pinned above the lots: "Residue hold: lot 3 cannot be sold until 12 Mar - from a mite treatment on 5 Feb." Focusable, no dismiss, one link to the treatment record.
- **Weather strip link**: the week's humidity and temperature band with the stores it affects, and a note when the engine has no climate data.
- **Sale ticket** adds a "Storage effect" line: grade at harvest, grade at sale, multiplier, and the net difference, labelled as settled only after the sale.
- **Empty state**: "No honey in storage. Extraction puts honey in the house; the storage card opens with the first lot."
- **Primary flow.** (1) The player notices a honey-house chip that says a lot is slipping. (2) They open the lot card and read the grade, moisture, store climate and hold. (3) They choose Move, Climate, Extract or Sell; each dialog previews the suitability change, the price band and any hold. (4) They confirm and the lot card updates with the new location and trend. (5) The journal posts the line naming the store and weather, and the hold banner updates if a hold applies.

## Data and server needs

- A typed `ApiaryDeskView` replacing `protocol.ts:936`, carrying colonies, honey lots, stores, contracts and spray notices.
- Per lot: id, kg, grade, moisture, floral purity, smoke taint, storage days, store id, stored grade, storage loss, hold state and release tick.
- Per store: temperature, humidity, suitability word, issues, crystallization flag and capacity.
- Extraction: capacity, booked capacity, kg per worker-day, labour hours and cost - the values `harvestCapacity` and `apiaryExtractionLabour` already compute (`apiary-quality.ts:208-244,913-958`).
- Publish `dryStorageSuitability` output (issues, keepability, grade after days) rather than only the folded grade (`apiary-quality.ts:246-396`).
- Surface `honeySaleBlocked` from the credentials slice (`observe-views.ts:1287-1298`) in a typed hold field with source and release date.
- Add a storage-effect line to the sale ticket projection: grade before, grade after, multiplier and net cents.

## Accessibility

- Grade is never colour alone: letter grade, a word and an icon, with the same order everywhere.
- Moisture in %, temperature in °C, humidity in %, honey in kg, money with currency, all tabular.
- The hold banner is a persistent, keyboard-focusable region with `aria-live="polite"` on its release date, never a toast.
- The comfort dial has a text equivalent ("18 °C, 62% RH - good").
- Reduced motion: the grade chip updates without flipping and the trend arrow does not animate.
- Plain-language tooltips for "residue hold", "crystallization" and "moisture", with the terms kept in the visible label.
- Keyboard path: desk tab -> lot -> action dialog -> confirm, with focus returned to the lot.

## Player mental model and learnability

- **Prerequisites:** honey can lose grade; heat and moisture are bad; some mite treatments leave residues that block sale.
- **Likely misconception:** "Cooler is always better." Cold slows spoilage but crystallizes honey, so the storage card shows both risks and the middle band.
- **First success:** moving a lot to a better store and watching the grade trend improve on the card.
- **Teaching order:** grade -> moisture -> storage suitability -> weather link -> hold -> sale channel.
- **Safe practice:** Practice mode; moves are reversible until a sale, and the hold is explained before it can bite.

## Usability risks

- **Crystallization is mistaken for spoilage** - prevention: separate words and icons for "crystallized" and "downgraded", each with its remedy; recovery: the warming action when the engine offers one.
- **The hold is read as a bug** - prevention: the banner names the treatment, the date and the release, and the lot card repeats it; recovery: the linked treatment record.
- **The price band is read as the final price** - prevention: label it an estimate until the ticket; recovery: the ticket reconciles estimate and settlement.
- **Trust risk: a grade drops with no visible cause** - prevention: the lot history lists climate hours, holds and storage days; recovery: a "why this grade" drawer showing the engine's issues list.

## Emotional experience and pacing

- **Before:** quiet pride in a full honey house.
- **During:** caretaking - small decisions about stores, weather and holds.
- **After:** either the warmth of a good sale or the resolve to build a better store.
- **Peak and ending:** the peak is a premium grade clearing the right buyer; the ending is the season honey recap. Remove anxiety: a hold is a rule, not a punishment.

## Juice and feedback moments

- **Extraction completes** (level 2): the lot card fills with kg and the extractor gauge spins down; reduced motion: the final kg appears; sound: a brief extractor hum, opt-in.
- **Grade holds through a humid week** (level 3, milestone): the grade chip stays lit and a "held" stamp lands; reduced motion: a static stamp; sound: one soft chime, opt-in.
- **Hold released** (level 2): the banner closes and the lot becomes sellable; reduced motion: the state change only; sound: one unlock click, opt-in.
- Decision surfaces stay at level 1: no motion while the player is reading the move or climate preview.

## Open questions

- Should crystallization be a reversible nuisance or a permanent grade cap?
- How much climate detail does a student need before the storage choice is meaningful?
- Should a hold show the exact release day or a countdown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The honey-house card shows grade, moisture, storage climate and hold status.
- [ ] Storage suitability warns about both humid downgrade and cold crystallization.
- [ ] A residue hold blocks sale and processing, with its source and release date visible.
- [ ] The sale ticket shows how grade and storage changed the price.
- [ ] Daily weather is reflected in the storage climate, or the card says why not.

## Core dependencies (out of scope)

- Honey grading, storage suitability, extraction capacity and residue rules are engine authority (`apiary-quality.ts:128-396,913-991`).
- Daily weather humidity and temperature come from the engine weather model; the UI only displays their effect on storage (`apiary-quality.ts:310-336`).
- Buyer channels and settlement prices remain engine processes (`apiary-quality.ts:963-991`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No apiary desk exists.** The Farm Office desk registry has no apiary entry (`src/_astro/src/components/game/office-dialog.tsx:191-213`), and the Animals tab only claims hive records through its kind regex (`animals-desk.tsx:45-48`).
  - **The apiary projection has no renderer.** `desks.apiary` is bounded into `DeskViews` as `unknown` (`protocol.ts:936`, `src/_elysia/app/src/sessions/observation.ts:620-638`), and the only consumer, the "Apiary channel" panel, keeps scalar keys from an object (`neighbours-desk.tsx:285-291`) while the observation is an array - so it renders nothing.
  - **A hive record shows no live metrics.** `liveMetricsFor` routes record kinds to `fields`, `herds`, `inventory` and similar (`src/_astro/src/game/record-context.ts:17-34`); apiary colonies match none of them and `TurnContext` has no apiary array (`protocol.ts:1195-1212`).
  - **The hold is enforced but invisible.** `apiarySaleBlocked` stops the sale (`food-safety.ts:1008-1027`) yet no banner, lot badge or ticket line shows it; the alert sits in a tab that lists at most ten alerts (`journal-panel.tsx:352-358`).
  - **No extraction planner.** `harvestCapacity` computes the binding line or store (`apiary-quality.ts:913-958`) but the Guided Farm has no capacity meter; `manage_bees` is only a generic specialist row built from the live tool list (`action-catalog.ts:1250-1265`).
  - **No storage suitability word anywhere.** `dryStorageSuitability` returns issues and a post-days grade (`apiary-quality.ts:246-303`) that never leave the engine.
  - **No weather-to-honey link** in either direction: the Weather card does not mention storage (`weather-card.tsx:71-110`) and the storage desk does not mention weather (`storage-desk.tsx:88-140`).
  - **No season honey recap.** The only apiary money line is a terminal sum in the herd-value estimate (`season-recap.ts:149`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
