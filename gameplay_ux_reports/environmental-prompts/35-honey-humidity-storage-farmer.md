# Honey humidity and storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/35-honey-humidity-storage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Apiary desk already publishes honey-house facts per hive: "Stored grade" with a storage-loss percent, "Honey store" temperature and relative humidity, "Buyer standing", smoke taint and a taint grade (`src/_astro/src/components/game/apiary-desk.tsx:147-196`), and the apiary projection parses a hold countdown that becomes a "Treatment withdrawal · N days left" need chip (`src/_astro/src/game/apiary-plan.ts:218-225`, `:367-380`). The Storage desk has a generic lot passport and storage hints including humidity, grade and hold flags (`src/_astro/src/components/game/storage-desk.tsx:167-226`, `:240-340`). But there is no honey-house summary, extraction planner with kg/worker-day capacity, storage-suitability comparison (humid downgrade vs cold crystallization), persistent residue-hold banner with source and release date, grade-trend wording, or a sale ticket with a storage-effect line.

## What the prompt asks for

- Honey-house card: grade, moisture, storage temperature/humidity and any residue hold on one card.
- Extraction planner with workers, equipment, kg-per-worker-day capacity and supers waiting; receipt shows kg, grade and capacity used.
- Storage suitability per store: warm/humid downgrade risk and cold crystallization risk, both named before a move.
- Persistent, focusable residue-hold banner naming the treatment, date and release, with no dismiss button; sale and processing blocked while active.
- Sale ticket with grade, moisture, price/kg, deductions and a storage-effect line.
- Grade chip as letter + word + icon; "not measured" distinct from dry honey.
- Weather strip humidity/temperature band linked to which stores it affects.
- Season recap comparing store strategies.
- Pickers for lots/stores/workers/equipment/buyers; 360 px, 44 px targets, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grade + storage climate per hive | yes | partial | partial | Stored grade/loss and temp/RH fact rows (`src/_astro/src/components/game/apiary-desk.tsx:147-169`) |
| Moisture reading + "not measured" | no | partial | no | Hive facts carry no moisture; generic storage hints show moisture when published (`src/_astro/src/components/game/storage-desk.tsx:251-253`) |
| Residue/withdrawal hold flag | partial | partial | no | Hold countdown parsed into a need chip (`src/_astro/src/game/apiary-plan.ts:218-225`, `:367-380`) |
| Persistent hold banner with source/date | no | no | no | No hold banner; hold is a chip on the hive card (`apiary-desk.tsx:254-265`) |
| Extraction planner + kg/worker-day | no | partial | no | Only generic Manage bees action (`src/_astro/src/game/action-catalog.ts:1097-1103`) |
| Storage suitability (both risks) | no | partial | no | Storage hints name heating/wet-hold gates, not crystallization (`storage-desk.tsx:295-321`) |
| Grade trend words (stable/slipping/crystallizing) | no | no | no | Stored grade is a string; no trend (`apiary-desk.tsx:147-154`) |
| Lot list with clean/condemned/in-withdrawal | no | partial | no | Generic lot passports with flags, no honey status (`storage-desk.tsx:167-226`) |
| Sale ticket with storage-effect line | no | partial | no | Settlement receipts show net/lot/day only (`src/_astro/src/components/game/market-depth.tsx:877-909`) |
| Buyer standing / channel suitability | partial | partial | no | Buyer standing fact row; grain sale gates elsewhere (`apiary-desk.tsx:171`, `storage-desk.tsx:930-947` in animals desk is the analogous gate) |
| Weather link to store climate | no | no | no | Weather strip has humidity? only apiary forage humidity (`src/_astro/src/components/game/weather-strip.tsx:103-152`) |
| Season recap of store strategies | no | no | no | Recap apiary block lists colonies/honey/withdrawals (`src/_astro/src/game/season-recap.ts:1001-1035`) |
| Empty state | yes | partial | no | Storage and hive empty copy exists (`storage-desk.tsx:173-175`; `apiary-desk.tsx:385-395`) |

## Gaps

- **No honey-house card.** Grade, moisture, climate and hold are spread across hive fact rows and a generic storage desk (`apiary-desk.tsx:147-196`; `storage-desk.tsx:240-340`).
- **Hold is a chip, not a banner.** The countdown becomes "Treatment withdrawal · N days left" in a needs list; no source treatment, release date or persistent focusable region (`apiary-plan.ts:367-380`).
- **No extraction capacity.** The single apiary action has no worker/equipment inputs or kg/worker-day readout (`action-catalog.ts:1097-1103`; `action-fields.ts:415`).
- **Crystallization is not modelled on screen.** Storage guidance covers grain heating/wet holding, not cold crystallization (`storage-desk.tsx:295-321`).
- **No grade trend or "not measured".** A missing moisture reading is simply omitted rather than shown as unknown (`apiary-desk.tsx:147-169`).
- **No storage-effect sale line.** Receipts show net and lot id, not grade/moisture/deduction rows (`market-depth.tsx:877-909`).
- **The guard read exists but is not surfaced.** `get_bee_treatment_guard` returns `condemns`, `withdrawalDaysRemaining` and `standingHit` (`src/farmbench/tools/livestock/bees.ts:23-88`) but no frontend panel presents them.
- **AI trace has no apiary domain.** Bee/storage calls fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).

## Proposed UX

- **Honey-house card** on the Apiary desk: total kg, lots by grade, average moisture, room temperature/humidity on a comfort dial, grade chip as letter + word + icon, and a persistent focusable hold banner with the treatment, source date and release date (no dismiss button).
- **Extraction planner.** Reuse the **action dialog**: hives/supers, worker and equipment pickers, kg-per-worker-day capacity, hours consumed and a preview before extract. Receipt shows kg, grade and capacity used.
- **Storage room card.** One row per store with temperature, humidity, suitability word and reason; a warm/humid store names downgrade risk, a cold store names crystallization risk. Move-to-storage takes lot and store pickers with suitability words; vent/cool controls bounded to store capability and showing target temperature/humidity.
- **Lot list.** Lot, kg, grade, status (clean / condemned / in withdrawal) and reason, with sort/filter so a held lot is never buried. "not measured" for a missing moisture reading, with a Sample action.
- **Sale flow.** Lot and buyer pickers; preview labels price an estimate; the ticket keeps grade, moisture, price/kg, deductions and the storage-effect line until dismissed.
- **Weather strip.** Weekly humidity/temperature band with uncertainty and which stores it affects.
- **Season recap.** Store strategies compared with grade preserved/downgraded, using only published outcomes.
- **Empty state.** "No honey in storage. Extraction puts honey in the house." — already present in spirit.

## Data and server needs

- Typed apiary/storage projections (desk slices are `unknown` at the wire, `src/_elysia/app/src/protocol.ts:2742`) with moisture, grade trend, storage temp/RH and hold source/release date.
- Extraction capacity (kg/worker-day), workers and equipment availability, supers waiting.
- Per-store suitability with both humid-downgrade and cold-crystallization reasons.
- Per-lot status (clean/condemned/in withdrawal) with blocking reason and end date; a typed guard read exposing condemns/standingHit/withdrawalDays is already available in the engine tool layer but not on the desk.
- Redaction: buyer/neighbour ids and treatment product internals stay behind the desk; show treatment name, date and release.

## Accessibility

- Grade never color-only: letter + word + icon; hold banner a persistent keyboard-focusable region, not a toast.
- Moisture, temperature and money with tabular figures and units; plain-language tooltips for residue hold, crystallization and moisture.
- Reduced motion: grade chip updates without flipping; sale flow 360 px with no horizontal overflow.
- Grade chip accessible name "grade B, good", matching visible letter and word; axe serious/critical clean with sale flow open.

## Player mental model and learnability

- **Prerequisites:** honey can lose grade; heat and moisture are bad; some treatments leave residues.
- **Likely misconception:** "cooler is always better." Cold slows spoilage but crystallizes honey — the storage card shows both risks.
- **First success:** moving a lot to a better store and seeing the grade trend improve.
- **Teaching order:** grade → moisture → suitability → weather link → hold → sale channel.
- **Safe practice:** Practice mode; moves reversible until sale, holds explained before they bite.

## Usability risks

- **Crystallization mistaken for spoilage** - prevention: separate words/icons with remedy; recovery: gentle warming if available.
- **Hold read as a bug** - prevention: banner names treatment/date/release; recovery: lot card repeats it.
- **Price band read as final** - prevention: label estimate until ticket; recovery: ticket reconciles.
- **Trust risk: grade drops with no cause** - prevention: lot history lists climate hours and holds; recovery: link to source.
- **Store disabled with no reason** - prevention: "full" or "too warm — downgrade risk" on the row; recovery: list what fits.
- **Missing moisture read as dry** - prevention: "not measured" and "unknown" trend; recovery: measure before sale.

## Emotional experience and pacing

- **Before:** quiet pride in a full honey house.
- **During:** caretaking — small decisions about stores, weather and holds.
- **After:** warmth of a good sale or resolve to build a better store.
- **Peak and ending:** premium grade clearing the right buyer; the season honey recap. Remove anxiety — the hold is a rule, not a punishment.

## Juice and feedback moments

- **Extraction completes** (level 2): lot fills with kg, extractor spins down; reduced motion: final kg; sound: brief hum, opt-in.
- **Grade holds through a humid week** (level 3, milestone): chip stays bright with a "held" stamp; reduced motion: static stamp; sound: soft chime, opt-in.
- **Hold released** (level 2): banner closes, lot sellable; reduced motion: static change; sound: unlock click, opt-in.

## Open questions

- Is crystallization reversible or a permanent grade cap?
- How much climate detail does a student need before the storage choice is meaningful?
- Exact release day or countdown for a hold?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Honey-house card shows grade, moisture, climate and hold status.
- [ ] Suitability warns about both humid downgrade and cold crystallization.
- [ ] Residue hold blocks sale with source and release date visible.
- [ ] Sale ticket shows how grade and storage changed price.
- [ ] Lots/stores/workers/equipment/buyers are pickers; no lot ids as labels.
- [ ] Capacity in kg/worker-day shown before extract; receipt shows kg/grade/capacity.
- [ ] 360 px, no overflow, axe clean with sale flow open.

## Core dependencies (out of scope)

- Honey grading, storage suitability, extraction capacity and residue rules are engine authority.
- Daily weather humidity/temperature come from the engine weather model; the UI displays their effect on storage.
- Buyer channels and settlement prices remain engine processes.
