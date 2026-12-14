# Grain dry-down and moisture farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/31-drydown-moisture-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk has a lot passport, wet/hot/hold flags, moisture and holding-window fields, and the sale and haul wizards itemize settlement lines, but there is no Grain desk, no field dry-down card, no dryer batch preview with accepted versus overflow bushels, no aeration verdict with the humidity it used, and no season reconciliation of fuel, shrink, dockage and spoilage.

## What the prompt asks for

- Know the moisture: field harvest moisture, lot moisture, equilibrium moisture, humidity, wet-holding clocks and safe-storage thresholds, distinguished before harvest.
- Time the cut: read dry-down, shatter risk for soybeans, moisture-coupled loss and the cost of delay.
- Dry deliberately: batch capacity, accepted versus overflow bushels, target moisture, fuel, cost, heat damage and grade.
- Aerate to equilibrium: use the current humidity, know the fan cost, and get a clear safe-or-not answer.
- Manage wet-grain risk: holding clocks, mycotoxin index, silo heating, bin prep and mixing, and the Night shrink.
- Sell sound grain: compare outlets on moisture rejection, shrink, drying charges, grade, mycotoxin, lien, delivery and price.
- Learn the year: did dry handling pay, and did wet handling cost - in fuel, shrink, dockage and spoilage?
- A Grain desk with Field, Lots, Dryer, Aeration, Risk and Sell tabs, the storage card, the weather strip and suggestion cards.
- A dryer preview before every batch and a partial-batch report that never claims full success.
- Aeration showing the humidity it used, or an honest unavailable state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grain header (lots, moisture, temperature risk, wet clock, safe target, dryer status) | partial | partial | no | `storage-desk.tsx:315-450` lot table with moisture and risk badges; `storage-desk.tsx:152-250` hints and flags; `275` counts dryers/bins but shows no dryer status |
| Field moisture card (current, dry-down, days to target, shatter, forecast) | partial | partial | no | `crop-plan.ts:287-350` harvest readiness reads moisture and the 15% harvest window; no dry-down rate, days-to-target, shatter risk or forecast band for moisture |
| Lot passport (moisture, quantity, origin, grade, risk, days stored) | yes | partial | no | `storage-desk.tsx:82-141` expandable passport; `lot-quality.ts:346-460` builds it from the lot fields |
| Dryer batch queue, capacity, accepted vs overflow, target, fuel, heat damage | no | partial | no | `manage_storage` action only (`action-catalog.ts:582-588`, inputs lot and target moisture); engine capacity and fuel exist (`storage.ts:556-600`); no batch UI, no overflow receipt |
| Aeration with the humidity used, equilibrium, fan cost and a verdict | no | partial | no | The engine publishes `aerationEquilibriumMoisturePct` (`observability.ts:244-302`); the dashboard never reads it; Play weather shows humidity (`weather-card.tsx:80-106`) but the Storage desk does not |
| Risk panel (mycotoxin, heating, clock, bin prep/mixing) | partial | partial | no | `lot-quality.ts:149-167` mycotoxin and wet clock; `214` bin heating; `246` mixing warning; `storage-desk.tsx:189-204` flags; bin prep only as a raw action |
| Sale ticket: gross, shrink, drying, grade, net | partial | yes | no | `settlement-preview.ts:45-64` labels base, basis, grade, moisture, drying, handling, freight, net; `market-depth.tsx:397-457` renders estimate tags; `haul-settle-wizard.tsx:95-129` estimate |
| Season view of fuel, shrink, dockage, spoilage, sales | partial | no | no | `season-recap.tsx:100-115` settled vs estimated money rows, not a moisture-cost breakdown |
| Warnings before loss (clock, mycotoxin, heating, overflow, safe storage, rejection) | partial | partial | no | `storage-desk.tsx:198-204`; `suggestions.ts:211-216` storage-heating card; no overflow, no elevator-rejection card |
| Night shrink posted once with a cause | no | no | no | No journal or desk line for nightly shrink; `language.ts:3-30` has no storage code |
| Honest unavailable state (humidity, dryer target) | no | partial | no | No "humidity unavailable" copy in the Storage desk; target moisture is a free input (`action-catalog.ts:582-588`) |
| Units and non-colour risk states | partial | partial | no | `storage-desk.tsx:38` appends `%` for moisture keys; risk badges are tone-based with words in the passport |
| Journal/inbox for storage results | partial | partial | no | Local journal (`language.ts:117-153`) with no storage code; unknown codes fall back to underscored words (`32-38`) |
| AI moisture view | no | no | partial | `AIScreen.tsx:98-101` log/timeline only |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Grain desk: `office-dialog.tsx:192-215` registers Storage but the prompt's Field, Lots, Dryer, Aeration, Risk and Sell story has no single place; dryer and aeration work is scattered across Storage, Market and the generic action form.
- `storage-desk.tsx:152-250` flags wet, hot, heating and hold conditions but never shows equilibrium moisture, the outside humidity it used, fan cost or a safe-to-aerate verdict, even though the engine publishes the equilibrium (`observability.ts:244-302`).
- The dryer is a single generic action (`action-catalog.ts:582-588`) with no preview of capacity, accepted bushels, overflow, fuel, cost, heat damage or grade change; the engine owns all of those (`storage.ts:556-600`).
- `storage-desk.tsx:82-141` has no lot-level "safe storage target" number; storability and the holding window exist in `StorageLotView` (`protocol.ts:850-870`) but are not stated as "safe until X% moisture".
- No field moisture card: `crop-plan.ts:287-350` is a harvest-readiness list, not dry-down with days-to-target and shatter risk.
- There is no risk panel meeting the prompt's list; mycotoxin, heating and the wet clock are flags inside a details drawer, and bin prep/mixing have no state.
- Sale previews are estimate-only (`haul-plan.ts:31-74`, `sale-estimate.ts:13-50`); there is no outlet comparison on moisture rejection, shrink, drying, grade, mycotoxin, lien and delivery.
- No Night shrink line and no "dryer target is fixed by the engine" copy; the form accepts a target moisture the engine may not honour.
- `season-recap.tsx:100-115` cannot answer "did dry handling pay" because fuel, shrink, dockage and spoilage are not separated.
- `glossary.ts:85-119` defines moisture, test weight, shrink and dockage, but not equilibrium, aeration or mycotoxin as the prompt wants.

## Proposed UX

- **Grain desk** (Office tab "Grain") with a persistent header: each lot's moisture, temperature risk, wet-holding clock ("9 h of 24 h"), safe-storage target and dryer status. Tabs: Field, Lots, Dryer, Aeration, Risk, Sell.
- **Field tab:** a moisture card per field - current moisture, dry-down rate per day, days to the target band, shatter risk for soybeans, the forecast band and "cut now vs wait" with the moisture-coupled loss estimate.
- **Lots tab:** the passport list with a risk badge that carries a word; opening a lot shows moisture now, quantity now, origin, grade, days stored and the flags.
- **Dryer tab:** batch queue, capacity gauge, target moisture (read-only when the engine sets it, with a reason), a *Dry batch* preview listing accepted bushels, overflow bushels, moisture removed, fuel, cost, expected shrink and heat-damage warning; after the run, a partial-batch receipt ("800 bu accepted, 350 bu overflowed back to lot C-2").
- **Aeration tab:** outside humidity actually used (or "humidity unavailable - aeration cannot be advised"), equilibrium moisture, fan cost per hour, and a verdict chip (Safe to aerate / Too humid / Already at equilibrium).
- **Risk tab:** mycotoxin index, silo heating, wet-holding clock, bin prep and mixing state, and the Night shrink line with its cause.
- **Sell tab:** outlet comparison on moisture rejection, shrink, drying, grade, mycotoxin, lien, delivery and price, with gross/shrink/drying/net on one ticket.
- **Season view:** fuel, shrink, dockage, spoilage and sales as separate rows, each settled or estimated.
- **Empty state:** "No grain stored yet. Harvest a field and the dryer card will show what fits."

## Data and server needs

- Publish a typed `GrainDeskView` (none exists): per lot - moisture, safe target, equilibrium moisture, humidity used with its source, aeration verdict, fan cost, mycotoxin, heating, wet clock, holding window, dryer state and Night shrink.
- Project dryer capacity, accepted and overflow bushels, fuel, cost, heat damage and target source from the engine (`storage.ts:556-600`), so the preview is engine math, not UI math.
- Publish the aeration equilibrium and the humidity timestamp (`observability.ts:244-302`) into the desk instead of only the read tool.
- Project outlet terms for moisture rejection, shrink, drying, grade, mycotoxin and lien per outlet so the Sell tab can compare them.
- Add a storage/Night-shrink journal code and its cause to `language.ts`.
- Add `equilibrium`, `aeration`, `mycotoxin` and `heat damage` to `glossary.ts` if they stay player-facing.

## Accessibility

- Keyboard path: map -> Grain desk -> tab -> lot -> dialog -> confirm, with focus trapped and restored.
- No colour-only risk: wet, heating, dried, safe and rejected each carry an icon and a word; today the lot risk badges rely on tone.
- Units always: bu, %, °C, $/bu, gal, with tabular figures.
- The moisture and equilibrium charts have text summaries and table toggles.
- Reduced motion removes gauge and count-up animation; final numbers remain.
- 8th-grade copy; equilibrium, shrink, aeration and mycotoxin get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; drying removes water and weight; equilibrium depends on humidity; a bin can heat.
- **Likely misconception:** "Drying is free weight loss, and drier is always better." The ticket shows shrink and fuel together, and the target is safe storage - not zero.
- **First success:** drying a batch to a safe target and watching the lot settle.
- **Teaching order:** moisture, cut timing, drying, aeration, risk, sale.
- **Safe practice:** practice mode; the dryer estimate comes before the batch; every sale is previewed.

## Usability risks

- **The dryer is assumed to take everything** - prevention: capacity and overflow are previewed; recovery: the partial-batch receipt.
- **The wet-holding clock is ignored** - prevention: a visible clock and a warning before risk rises; recovery: dry or sell.
- **Aeration is run without knowing the humidity** - prevention: the humidity source is shown, or an honest unavailable state; recovery: a clear non-advice message.
- **Trust risk: gross bushels are read as paid bushels** - prevention: the ticket shows gross, shrink, drying and net; recovery: the receipt keeps the same lines.

## Emotional experience and pacing

- **Before:** alertness at the scale - the grain is in hand but not safe.
- **During:** the rhythm of cut, dry, aerate, with the weather as a partner.
- **After:** satisfaction when a lot is sound; resolve when one spoils.
- **Peak and ending:** the first safely stored lot is the peak; the season reconciliation is the ending. Remove mystery shrink.

## Juice and feedback moments

- **Batch dried** (level 2): the moisture gauge falls to the target and the bushels settle; reduced motion: final numbers; sound: a dryer hum, opt-in.
- **Aeration runs** (level 1): the equilibrium marker moves toward the outside humidity; reduced motion: static marker; sound: none.
- **Risk alert** (level 2): a calm amber card with the lot, the cause and the action; reduced motion: static card; sound: one low note, opt-in.
- **Lot sealed safe** (level 3): the lot passport stamps "safe to store" and the season line settles; reduced motion: final stamp; sound: a warm chime, opt-in.

## Open questions

- Should moisture be shown as one number or as a range from the field estimate?
- Is the dryer or the bin the better place to teach shrink?
- How much of the equilibrium chart should a student ever see?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field moisture, lot moisture, equilibrium moisture and the safe-storage target are distinct numbers.
- [ ] A dryer preview shows capacity, accepted and overflow bushels, fuel and cost before the batch.
- [ ] A partial batch is reported as partial, never as full success.
- [ ] Wet-holding clocks and risk warnings appear before loss.
- [ ] Night shrink posts once with a cause.
- [ ] Aeration shows the humidity it used, or an honest unavailable state.
- [ ] The sale ticket separates gross bushels, moisture shrink, drying charge, grade and net.
- [ ] All outlets enforce the same moisture and grade gates.
- [ ] The season view reconciles fuel, shrink, dockage, spoilage and sales.

## Core dependencies (out of scope)

- Dry-down, equilibrium moisture, moisture-coupled loss, shatter, mycotoxin and silo heating are engine models.
- Dryer capacity, fuel use and safe-storage thresholds are engine authority.
- Elevator shrink and drying charges are engine and catalog truth.
- Aeration humidity resolution and dryer target controls depend on engine support; unsupported fields must not be offered in the UI.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Grain desk: `office-dialog.tsx:192-215` registers Storage but the prompt's Field, Lots, Dryer, Aeration, Risk and Sell story has no single place; dryer and aeration work is scattered across Storage, Market and the generic action form.
  - `storage-desk.tsx:152-250` flags wet, hot, heating and hold conditions but never shows equilibrium moisture, the outside humidity it used, fan cost or a safe-to-aerate verdict, even though the engine publishes the equilibrium (`observability.ts:244-302`).
  - The dryer is a single generic action (`action-catalog.ts:582-588`) with no preview of capacity, accepted bushels, overflow, fuel, cost, heat damage or grade change; the engine owns all of those (`storage.ts:556-600`).
  - `storage-desk.tsx:82-141` has no lot-level "safe storage target" number; storability and the holding window exist in `StorageLotView` (`protocol.ts:850-870`) but are not stated as "safe until X% moisture".
  - No field moisture card: `crop-plan.ts:287-350` is a harvest-readiness list, not dry-down with days-to-target and shatter risk.
  - There is no risk panel meeting the prompt's list; mycotoxin, heating and the wet clock are flags inside a details drawer, and bin prep/mixing have no state.
  - Sale previews are estimate-only (`haul-plan.ts:31-74`, `sale-estimate.ts:13-50`); there is no outlet comparison on moisture rejection, shrink, drying, grade, mycotoxin, lien and delivery.
  - No Night shrink line and no "dryer target is fixed by the engine" copy; the form accepts a target moisture the engine may not honour. - likely addressed - verify
  - `season-recap.tsx:100-115` cannot answer "did dry handling pay" because fuel, shrink, dockage and spoilage are not separated.
  - `glossary.ts:85-119` defines moisture, test weight, shrink and dockage, but not equilibrium, aeration or mycotoxin as the prompt wants.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
