# Spoil-and-relabel storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/16-spoil-and-relabel-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage and Market desks already show per-lot moisture, wet-holding hours, mycotoxin risk, sample-grade suspicion and silo-heating flags, but there is no bin detail card with Night debits, no silo-heat gauge with aeration, no flower cooler card, no drying queue and no booked-versus-realized sale ticket.

## What the prompt asks for

- **Feel rot without a sale:** wet lots age and lose value on Night even when the market is never opened; the bin card ticks down while the player sleeps.
- **One debit for one mistake:** mixing a sound lot into a wet bin debits the shared lot once, in whole units, and both lot passports show where the value went.
- **Smell the risk before the grade drops:** unsafe moisture becomes a real `sample` grade and a price haircut, not a toast that disappears.
- **Respect the cut window:** flower grade is fixed at harvest from stand health; a later relabel cannot upgrade it.
- **Watch the warm hold wilt:** vase life falls monotonically while flowers sit warm, and every contracted outlet applies the same downgrade.
- **Reconcile booked and realized:** the sale ticket explains each dollar of the gap by grade, moisture and quantity truth.
- **Surfaces:** bin cards, silo temperature gauge, flower cooler, drying complex with aeration and moisture sample, harvest flower cut window, sale wizard booked versus settled, a Storage watch journal and the Night recap.
- **Preview:** blended moisture, expected grade band, sample status, projected spoilage and the cost of the fix, all labelled estimates.
- **Warnings before the loss:** wet bin, warm silo, bunch below three days of vase life, outlet that will refuse a sample grade.
- **Never hide:** a spoilage debit, a sample-grade substitution, an outlet-specific downgrade, or a value the engine could not compute.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card with capacity, tonnes, moisture, temperature | partial | partial | partial | `storage-desk.tsx:319-361` structure cards show free units, a capacity gauge, condition and risk badges; moisture and temperature are per lot in the passport, not on the bin |
| Spoilage-risk band per bin | partial | partial | partial | Risk badges "heating", "wet holding", "sample grade?" (`storage-desk.tsx:349-357`); no band or threshold line |
| Last three Night debits on the card | no | no | no | No component reads storage ledger lines; the journal only stores resolved turns (`GameScreen.tsx:470-507`) |
| Silo heat gauge and one-click aeration | partial | partial | partial | Temperature shown in the passport (`lot-quality.ts:411-417`); `manage_storage` has `aerate` and `hold_flowers` (`storage.ts:2380-2390`) but no gauge or prefilled action |
| Lot passport: grade, moisture, mycotoxin, sample status | partial | partial | partial | `storageLotPassport` (`lot-quality.ts:346-452`) rendered at `storage-desk.tsx:94-141`; no origin field and no regrade history |
| Flower cooler card with vase life | no | no | no | Flower economics is a budget panel (`finance-desk.tsx:727-766`, `FlowerEnterpriseView` at `protocol.ts:959`); no bunch card |
| Drying queue with fan hours and cost | no | partial | partial | `dry-grain` action (`action-catalog.ts:582-588`) and the dryer asset in `DeskViews.equipment` (`protocol.ts:994-1009`); no queue component |
| Booked versus realized sale ticket | partial | partial | partial | `grain-sale-wizard.tsx:71-86` shows an estimate ticket; `market-depth.tsx:397-457` itemizes settlement lines; `settlement-desk.tsx:118-129` marks settled vs "est." from key names; no booked column |
| Storage watch journal per Night event | partial | partial | no | Storage alerts render code and message (`storage-desk.tsx:367-375`); the day recap has no storage lines (`feedback.ts:76-114`) |
| Wet-holding warning before the loss | yes | yes | partial | `StorageHints` flags moisture and over-limit hours (`storage-desk.tsx:193-204`); `inspectionGauges` draws wet holding against the engine limit (`lot-quality.ts:259-270`) |
| Sample-grade substitution visible | partial | partial | partial | Badge and passport flags (`storage-desk.tsx:355-357`, `lot-quality.ts:447-449`); the grade chip does not flip with a reason banner at sale |
| Mixing preview and shared passport | partial | partial | no | `mixingWarning` and bin-mixing dockage explain a past mix (`lot-quality.ts:134-141`, `:246-249`); no combine preview |
| Estimates visually distinct from settled | partial | partial | partial | "Estimate only" note (`grain-sale-wizard.tsx:81-84`) and `SettlementTicket` estimate chip; preview details are raw key/value rows |
| Night recap includes storage lines | no | no | no | `day-recap-dialog.tsx:23-47` lists cash, messages, alerts, deadlines only |
| Empty state linking to harvest | no | no | no | `storage-desk.tsx:88-90` says "No grain lots are in storage." with no link |

Legend: yes = the requirement is met; partial = some evidence exists but the requirement is not fully met; no = no surface exists.

## Gaps

- `src/_astro/src/components/game/storage-desk.tsx:319` is a structure summary, not the bin detail card: no tonnes/moisture/temperature header per bin, no spoilage band, no debit history.
- Two different moisture thresholds are shown for the same lot: `storage-desk.tsx:23-24` uses a flat 15.5% and 30 °C, while `lot-quality.ts:648-658` uses crop-specific safe bands (corn 15%, soy 13%, wheat 13.5%). A confident "wet" on one panel can contradict "within the safe band" on another.
- `src/_astro/src/game/lot-quality.ts:346` `storageLotPassport` has no regrade history or origin field even though `StorageLotView` (`protocol.ts:838-857`) already carries grade, moisture and the risk flags.
- No flower cooler card exists; the only flower surface is the enterprise budget at `finance-desk.tsx:727`, which cannot show a bunch's cut date, vase life or promised outlet.
- No drying queue reads the dryer asset (`protocol.ts:994-1009`); fan hours, cost so far and target moisture are never shown together.
- `src/_astro/src/components/game/market-depth.tsx:52` `SaleableLots` shows the net quote and haircut but no booked value, so a student cannot see which number won.
- `src/_astro/src/components/game/settlement-desk.tsx:118-129` guesses "est." versus "settled" from record key names; there is no reason tag per difference row.
- `src/_astro/src/components/game/storage-desk.tsx:367` lists alert code and message only; there is no Storage watch journal and the day recap has no storage debit lines.
- `src/_astro/src/components/game/action-dialog.tsx:249-381` previews generic `PreviewResult` details; it cannot show blended moisture, expected grade band and spoilage cost as labelled estimates.
- The held-exploit "Finding" banner has no home: no component in `src/_astro/src` renders a finding or acknowledgement state.

## Proposed UX

- **Bin detail card (Storage desk):** header with bin id, capacity bar, tonnes, moisture %, temperature °C and a spoilage band ("safe / watch / spoil"). Below, the last three Night debits as rows ("Wet holding −$18 · day 12 · lot L-104"), each linking to the lot passport, and a primary "Aerate" button that opens `manage_storage` with `aerate` prefilled.
- **Silo heat dial:** a small dial with a marked warm zone, the current temperature and the threshold number; the number, not the colour, is the status.
- **Lot passport panel:** grade chip with a read-only source tag, moisture, mycotoxin sample status, origin field, and a vertical regrade history ("day 9: sample grade from wet holding").
- **Flower cooler card:** one row per bunch with cut date, vase life remaining in days, promised outlet and a cooler/no-cooler chip; a bunch below three days shows an enabling action.
- **Drying queue:** ordered rows with lot, fan hours booked, cost so far, target moisture and a cancel action before the next Night; each row shows the moisture it will reach as an estimate.
- **Sale ticket compare:** two columns, booked and realized, with the winning column marked; every difference row carries a reason tag ("grade", "moisture", "quantity") and the net.
- **Storage watch journal:** a filtered Journal tab fed by Night storage events, one line per event with lot id, cause and amount.
- **Primary flow:** open Storage → pick a bin → read the band and last debit → aerate or dry with a preview → open the lot passport → sell through Market → compare booked versus realized.
- **Empty state:** "No lots in storage. Harvest or buy a lot to fill a bin." with a "Go to harvest" button.

## Data and server needs

- Extend `StorageLotView` (`protocol.ts:838`) with `regradeHistory` (day, from, to, cause), `originFieldId` and `lastNightDebits` (day, kind, amountCents), or add a bounded `storageWatch` block to `DeskViews` (`protocol.ts:931`).
- Add a `flowerCooler` projection with bunch id, cutDay, vaseLifeDaysRemaining, outletContractId and coolerMode.
- Extend `PreviewResult.details` (`protocol.ts:1240`) for storage previews with `blendedMoisturePct`, `expectedGradeBand`, `sampleGradeRisk`, `spoilageRiskPct`, `fixCostCents` and an explicit `estimate: true` marker.
- Add `bookedValueCents` and a reason list per settlement row to the sale ticket, or a typed `saleCompare` view beside `SaleableLotView` (`protocol.ts:647`).
- Route informational storage results into `InboxEntryView` (`protocol.ts:1179`) so they are inspectable after the toast disappears.
- Add storage lines to the day-recap payload so `describeFarmDelta` (`feedback.ts:76-114`) can print them.
- Keep seeds redacted; moisture, grade and debit fields survive redaction.

## Accessibility

- Keyboard path: Storage tab → bin grid → bin card → aeration dialog → lot passport → sale ticket. `ActionDialog` already traps focus (`action-dialog.tsx:64`); restore focus to the bin card on close.
- Never colour-only: the spoilage band, sample grade and warm silo each carry an icon, a word and the number.
- Units everywhere with tabular figures: % moisture, tonnes, °C, days of vase life, h.
- Reduced motion: the wilting animation becomes a numbered vase-life decrement; the gauge jumps to its value.
- Plain language: "mycotoxin" and "sample grade" are already in the glossary (`glossary.ts:127-134`); link them inline from the bin card.

## Player mental model and learnability

- **Prerequisites:** crops carry moisture, wet grain can rot, flowers are perishable, and a grade belongs to the lot rather than to a label.
- **Likely misconception:** the grade booked at storage is the grade that will be paid, and a full bin simply holds whatever is poured into it.
- **First success:** watching one wet lot come back downgraded at sale and reading the ticket that explains exactly why.
- **Teaching order:** dry before storing → aerate a warm bin → do not mix wet into dry → sample for mycotoxin → cut inside the window → keep flowers cool → reconcile the ticket.
- **Safe practice:** Practice mode with one bin and a forgiving spoilage rate; selling early is always available, so no lesson needs a total loss.

## Usability risks

- **Booked value is read as guaranteed** - prevention: booked sits beside realized and is labelled an estimate; recovery: the ticket attributes each gap.
- **A good lot is silently blended into a wet one** - prevention: the combine preview shows blended moisture, expected grade and the debit before confirm; recovery: both passports keep the mix history.
- **A rot debit looks like a bug** - prevention: the storage watch names the cause and amount for the lot; recovery: the bin card lists every Night line.
- **Trust risk: two thresholds disagree** - prevention: one published safe-moisture band per crop, shared by the bin card, passport and hints; recovery: the source tag says which engine value was used.

## Emotional experience and pacing

- **Before:** a hoarder's confidence - the bins are full and the booked number looks good.
- **During:** quiet unease as gauges drift amber and the cooler card counts down.
- **After:** humility at the ticket, then understanding when each line has a cause.
- **Peak and ending:** the peak is the moment the realized grade replaces the booked one; the ending is a storage ledger where every lot is sold honestly or accounted for. Remove the feeling of being cheated by invisible decay.

## Juice and feedback moments

- **Silo crosses the warm zone** (level 1): the needle moves to the marked band with the temperature in text; reduced motion: static band and number; sound: none.
- **Lot is regraded at settlement** (level 2): the grade chip flips from booked to realized with a one-line reason; reduced motion: final chip and reason; sound: one soft low tone, opt-in.
- **Bunch wilts in warm hold** (level 2): petals dim stepwise while the vase-life number decrements; reduced motion: the number alone; sound: none.
- **Held exploit: a decayed lot sells at booked grade** (level 3): a static "Finding: decay did not reach the price" banner stays until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- How much spoilage detail belongs on the bin card before it feels like a spreadsheet?
- Should booked value be hidden entirely for perishable lots until an outlet quote is requested?
- How many warm days should a bunch survive before the downgrade is unmistakable rather than gradual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Wet holding charges spoilage on Night even when no sale is attempted.
- [ ] Mixing a lot debits it once, in integer-safe quantity, and both passports show it.
- [ ] Unsafe moisture produces a `sample` grade and a price haircut, not a notice.
- [ ] Flower grade is fixed at harvest and a later relabel cannot upgrade it.
- [ ] Warm hold reduces vase life monotonically and downgrades at every contracted outlet.
- [ ] The booked-versus-realized gap is explained by grade, moisture and quantity on the ticket.
- [ ] A full-price sale of a decayed lot is surfaced as a finding, never celebrated.
- [ ] One safe-moisture band per crop is shown consistently across bin card, passport and hints.

## Core dependencies (out of scope)

- The storage physics - wet-holding clocks, bin mixing share and silo heating - are engine authority on Night ticks; the UI displays their debits.
- Mycotoxin risk and effective grade are engine calculations; the UI never re-derives a grade.
- Flower harvest grade, postharvest decay and outlet grade gates are persisted engine state and routing.
- Settlement price and the NAV effect of a downgrade are engine settlement; the UI never recomputes them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `src/_astro/src/components/game/storage-desk.tsx:319` is a structure summary, not the bin detail card: no tonnes/moisture/temperature header per bin, no spoilage band, no debit history.
  - Two different moisture thresholds are shown for the same lot: `storage-desk.tsx:23-24` uses a flat 15.5% and 30 °C, while `lot-quality.ts:648-658` uses crop-specific safe bands (corn 15%, soy 13%, wheat 13.5%). A confident "wet" on one panel can contradict "within the safe band" on another.
  - `src/_astro/src/game/lot-quality.ts:346` `storageLotPassport` has no regrade history or origin field even though `StorageLotView` (`protocol.ts:838-857`) already carries grade, moisture and the risk flags.
  - No flower cooler card exists; the only flower surface is the enterprise budget at `finance-desk.tsx:727`, which cannot show a bunch's cut date, vase life or promised outlet.
  - No drying queue reads the dryer asset (`protocol.ts:994-1009`); fan hours, cost so far and target moisture are never shown together.
  - `src/_astro/src/components/game/market-depth.tsx:52` `SaleableLots` shows the net quote and haircut but no booked value, so a student cannot see which number won.
  - `src/_astro/src/components/game/settlement-desk.tsx:118-129` guesses "est." versus "settled" from record key names; there is no reason tag per difference row.
  - `src/_astro/src/components/game/storage-desk.tsx:367` lists alert code and message only; there is no Storage watch journal and the day recap has no storage debit lines.
  - `src/_astro/src/components/game/action-dialog.tsx:249-381` previews generic `PreviewResult` details; it cannot show blended moisture, expected grade band and spoilage cost as labelled estimates.
  - The held-exploit "Finding" banner has no home: no component in `src/_astro/src` renders a finding or acknowledgement state.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
