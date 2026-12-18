# Findings and fixes — apiary-to-orchard pollination-grade farmer

> Seed `'3'` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365
> days / 1,460 ticks. All findings are **source-verified** from current `src/farmbench`.
> No dispatcher probe was run; runtime expectations are explicitly marked as static.

Severity rubric (prompt): **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading, economically
exploitable or major compliance gap; **Medium** = partial mechanic, hidden state, or material
agent friction; **Low** = localized schema/document/helper drift.

## Severity counts

| Severity | Count | Finding ids |
| --- | --- | --- |
| Critical | 1 | F106-03 |
| High | 1 | F106-04 |
| Medium | 3 | F106-01, F106-02, F106-05 |
| Low | 0 | — |

| ID | Severity | Status | Title |
| --- | --- | --- | --- |
| F106-03 | Critical | New (source-verified) | Pollination contracts cannot target a perennial fruit block |
| F106-04 | High | New (source-verified) | Orchard fruit grade has no live pollination consumer |
| F106-01 | Medium | Still open (re-confirmed at current owner) | Standard apple/grape/peach/cherry blocks cannot bear inside 365 days |
| F106-02 | Medium | Still open (re-confirmed at current owner) | Bloom-spray breach docks the apiary fee but never the fruit grade |
| F106-05 | Medium | New (source-verified) | Whole-field orchard establishment exceeds opening cash + operating line |

---

## F106-03 (Critical) — Pollination contracts cannot target a perennial fruit block

**Evidence:** source-verified (symbol sweep of the offer generator, accept handler, settlement
consumer and the block establishment path). This is a core-loop blocker for the narrow
strategy: the one advertised input (rented colonies) cannot be contracted onto the one
advertised output block.

**Where:**
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (`:71-135`,
  `:176-192`, `:194-207`) — bloom windows are derived only from `field.cropStand` with
  `pollinationSensitivity > 0`; the calendar fallback has no `fieldId`/`cropId`/`acres`/
  `requiredHives`, and asking for a `fieldId` with no stand returns `[]` (`:192`).
- `registry-apiary-contracts.ts#manageApiaryContracts` `accept_contract` (`:481-519`) — seams
  are stamped only inside `if (offer.fieldId === undefined) continue;`.
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` (`:424-434`) — refuses a field with
  a `cropStand` (`FIELD_OCCUPIED`), so a block never has the stand the offer generator needs.
- `src/farmbench/engine/bees.ts#createApiarySystem` — `deliveredColonyIds` (`:1712-1736`)
  requires a seam fieldId plus a pollination-sensitive stand at flowering; `targetFieldId`
  (`:1738-1744`) and `floweringFieldIds` (`:1095-1110`) are annual-stand-only.

**What source shows:** an agent running `manage_bees action=offers` for an orchard field gets
no offer; the generic calendar offer can be accepted and debits the 25% booking deposit, but
`apiarySeams` is untouched, so `rentedHivesForField` returns 0 for the orchard, no delivery is
ever recorded and the Night settlement takes `settlementKind: 'booking'`. The beekeeper's fee
dock for bloom spray also cannot fire because `targetFieldId` is undefined
(`bees.ts:1748-1757`).

**Exact file/symbol fix:**
1. In `registry-apiary-contracts.ts#pollinationOffers`, add a block-aware branch beside the
   stand branch (`:71-135`): for a field with `perennialBlock` whose crop is a published
   pollination-sensitive orchard crop and that is bearing or projected to bear inside the
   selection window, emit an offer with `fieldId`, `cropId`, `acres = field.acres`, a
   `requiredHives` from a published hive-per-acre density for that block crop, and a bloom
   window from the block profile's published bloom/thin window (not a caller label). Use the
   same `POLL-<year>-<field>-<start>-<end>` identity construction as the field-timed path.
2. In `manageApiaryContracts#accept_contract`, keep the existing seam write (`:507-519`) — it
   will now fire for the block offer. If neither a stand nor a block qualifies, return
   `NO_BLOOM_FIELD` with `enablingTool: 'manage_bees'` and `argument: 'action=place'` rather
   than a field-less booking-only service.
3. In `bees.ts#createApiarySystem`, extend `deliveredColonyIds` (`:1712-1736`) and
   `floweringFieldIds` (`:1095-1110`) to recognise a bearing block field whose bloom window
   overlaps the contract window, sharing one published sensitivity/density source with
   `pollinationFactor` (`bees.ts:617-649`) rather than trusting a caller stage label. Leave the
   deposit, settlement and once-key logic (`:1783-1809`, `:1912-1949`) unchanged.
4. Do **not** relax the seam requirement to let a caller assert delivery; that would create a
   money-mint path.

**Positive regression (static expectation):** on seed 3 with established living colonies and a
bearing block, call `manage_bees action=offers` with the block `fieldId`, accept a `hiveCount`
within `maxHives`, and advance to Night at `endDay`. Expected: every reserved colony's seam has
that `fieldId`; `rentedHivesForField(state, fieldId, …) > 0`; `bloomOverlapDays > 0`;
`settlementKind === 'delivery'` with `fulfilledColonies > 0`; one once-keyed
`debit cash / credit custom_work`; `get_perennial_status` shows the block; invariants pass.

**Negative regression (static expectation):** accept with a non-bearing apple block or a field
with no bloom → `NO_BLOOM_FIELD`, no deposit, no seam, no contract; repeating a valid accept
returns `DUPLICATE_YEAR` with no second posting; a caller-supplied `fieldId` that is not the
offer's field cannot seam a colony to another block.

---

## F106-04 (High) — Orchard fruit grade has no live pollination consumer

**Evidence:** source-verified (call-site sweep of pollination helpers and the fruit-grading
authority). Advertised capability is dead for the narrow strategy: the engine publishes an
`apple` pollination sensitivity but nothing consumes it for a fruit lot.

**Where:**
- `src/farmbench/engine/bees.ts#CROP_POLLINATION` (`:617-639`, `apple: [1, 0.9]` at `:623`),
  `#pollinationFactor` (`:688-713`), `#pollinationSensitivityForEffect` (`:608-615`, advisory).
- `src/farmbench/engine/agronomy.ts:1393-1412` — the flowering tick calls the canonical factor
  only when `field.cropStand?.stage === 'flowering'`.
- `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (`:217-249`),
  `:1323-1330`, `:1367-1379` — annual harvest only.
- `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:1004`, `:1017-1027`) and
  `#perennialBlockFactor` (`:1466-1515`) — no pollination input of any kind.

**What source shows:** `apple` is not a plantable catalog crop (no `apple` row in
`src/farmbench/catalog/data`), and a block forbids an annual stand, so `pollinationFactor` is
never called with `cropId: 'apple'` in settlement. Consequently rented hives, bloom overlap
and placement quality cannot change a fruit lot's grade or value even when F106-03 is fixed.

**Exact file/symbol fix:**
1. Add a state-derived helper in `src/farmbench/engine/perennial-blocks.ts` (e.g.
   `pollinationServiceFactorForBlock(state, field, clock, seed)`) that calls
   `rentedHivesForField` (`bees.ts:803-829`) and `canonicalPollinationFactor`
   (`agronomy-field-weather.ts:8`) with the block's acres, a published bloom-window weather
   path and a sensitivity shared from `bees.ts#CROP_POLLINATION` (single source; no second
   table).
2. Fold the helper into `#harvestBlock` so it scales `qualityFactor` and therefore
   `quantityLb`, `grade` and `unhaircutValueCents` (`:1004-1027`), mirroring the annual
   `settledValueFactor` treatment (`crop-completion-harvest.ts:1367-1379`).
3. Publish the factor in `#perennialBlockView` and `get_perennial_status`
   (`registry/perennial-blocks.ts:609-706`) with a `basis` label so the agent can see whether
   hives are credited. Reject/ignore any caller-supplied pollination factor or grade label.
4. Remove the dead `apple` entry from `CROP_POLLINATION` only if the block-aware path replaces
   it with an equally published sensitivity; do not silently delete advertised capability.

**Positive regression (static expectation):** with identical seed/weather/block care, a block
with hives seamed during its bloom window yields a strictly higher `qualityFactor`/grade and
lot `valueCents` than the no-hive control; the NAV `inventory` bucket rises by exactly that
lot value, once.

**Negative regression (static expectation):** hives present outside the bloom window, no seam,
or a non-sensitive block crop leaves the factor at exactly 1 and the grade unchanged; a call
attempting to pass a caller pollination factor or fruit grade is refused or echoed in
`ignoredArgs`.

---

## F106-01 (Medium, still open) — Standard blocks cannot bear inside 365 days

**Evidence:** source-verified arithmetic. Re-confirmed at its current symbol owner; not a new
duplicate of the historical orchard audit's F17-01.

**Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`:113-199`: apple 4,
grape 3, peach 3, cherry 5, strawberry 1 years), `#PERENNIAL_RUN_HORIZON_YEARS` (`:110`,
`ceil(365/365) = 1`), `#harvestBlock` (`age = yearIndex − establishedYearIndex + 1`;
`age < bearingAgeYears → NOT_BEARING`, `:980-987`), `#perennialBlockView` (`:1552-1558`), and
`src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status` (`:630-700`,
`yearsToBearing`, `paybackBeyondHorizon`, `noMonetizationPath`).

**What source shows:** a block established in year 0 reaches at most age 1 before day 365.
Only strawberry has `bearsWithinHorizon: true`; apple/grape/peach/cherry have no in-horizon
harvest, fruit lot or sale. The impossibility is disclosed (`paybackBeyondHorizon`, warning
text), so the agent can see it rather than chasing a guaranteed `NOT_BEARING`.

**Exact fix:** product decision, not a code-value tweak. Either support a multi-year attempt
horizon for this persona, or score an established block explicitly as a capital/structure
asset and keep the bearing gate; leave `PERENNIAL_RUN_HORIZON_YEARS` derived from the shared
365-day calendar and do not edit bearing ages to fake an in-year harvest. Keep the
`get_perennial_status` warning and `noMonetizationPath` disclosure.

**Positive regression:** a fixed-seed multi-year apple attempt (horizon ≥ 4 years) harvests and
sells a fruit lot in year 4; `bearsWithinHorizon` becomes true as the horizon grows.
**Negative regression:** a 365-day apple attempt refuses `harvest_perennial_block` with
`NOT_BEARING` on every day and `get_perennial_status.paybackBeyondHorizon === true`; no fruit
lot or `crop_sales` posting exists.

---

## F106-02 (Medium, still open) — Bloom-spray breach never docks fruit grade

**Evidence:** source-verified. Re-confirmed at its current owner; the apiary fee side is live
and is **not** re-reported as broken.

**Where:**
- `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (`:150-181`) — live, work-order
  derived, called at `bees.ts:1751`.
- `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (`:1061-1078`) — 25% fee dock and
  12-point standing hit; `bees.ts:1783-1787`, `:1833-1866`.
- `src/farmbench/engine/bees.ts#floweringFieldIds` (`:1095-1110`) — annual `cropStand` only, so
  a block field never counts as flowering.
- `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:1004`, `:1017-1027`) and
  `#perennialBlockFactor` (`:1466-1515`) — the fruit grade authority, with no spray term.
- `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor` (`:255-282`) — an
  annual insecticide-at-flowering hazard that `harvestBlock` never calls.

**What source shows:** a persisted spray work order inside a contract window docks the
beekeeper's fee and standing on an annual field, but the fruit lot's grade is computed from
age/prune/load/frost/disease/biennial/noise only. On a block, `targetFieldId` is undefined and
`floweringFieldIds` excludes the field, so even the fee-side breach cannot fire.

**Exact file/symbol fix:**
1. In `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (or a shared blockNight helper),
   call `contractBloomSpray(state, fieldId, contract)` using the accepted contract's persisted
   year/day window and stamp a state-derived `bloomSprayBreach` on the block (with
   `sprayOrderId`). Keep the gate work-order-derived; ignore a caller `bloomSpray` label.
2. Apply a published grade dock in `#perennialBlockFactor`/`#harvestBlock` (e.g. multiply the
   quality factor by a calibrated `BLOOM_SPRAY_GRADE_DOCK` and/or move the grade band), with the
   same constant registered as a source/calibration band, and surface it in
   `#perennialBlockView`/`get_perennial_status` beside the apiary fee dock.
3. Register any new result codes in `src/farmbench/tools/tool-codes.ts` if a new refusal is
   added; do not change the annual `beekeeperFallout` fee path.

**Positive regression (static expectation):** a bearing block with an applied `spray_field`
order inside its bloom window produces a lower `qualityFactor`/grade and lower `valueCents`
than an identical unsprayed control on the same seed, while the apiary fee is docked once.
**Negative regression (static expectation):** an undelivered/cancelled spray, a spray outside
the window, or a caller-declared `bloomSpray: true` with no work order leaves grade and value
unchanged; invariants and the once-keyed fee still pass.

---

## F106-05 (Medium) — Whole-field orchard establishment exceeds opening cash + operating line

**Evidence:** source-verified arithmetic on the canonical opening (also tracked as PO-17 in the
historical perennial audit; re-derived here, not copied).

**Where:** `src/farmbench/engine/scenario.ts` (`STARTING_CASH_CENTS = 10_000_000`,
`OPERATING_LINE_CENTS = 5_000_000`, single 40-acre `F-001` at `:708-747`),
`src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` (`:279+`) and
`#establishBlock` (`:435-437`, `INSUFFICIENT_FUNDS`), and the tool schema
`src/farmbench/tools/registry/perennial-blocks.ts:148-160` (no `acres` argument).

**What source shows:** the cheapest block on the only field is 40 × 600,000c = 24,000,000c
(strawberry, `open_center`); apple is 72,000,000c. Cash plus operating line is 15,000,000c, so
a fresh agent cannot establish any block without first liquidating other assets. There is no
acreage-scoped establishment and `INSUFFICIENT_FUNDS` carries no enabling tool.

**Exact file/symbol fix:** add an optional `acres`/`establishAcres` argument to
`establish_perennial_block`'s closed schema (bounded ≤ `field.acres`, positive safe number) and
prorate `perennialBlockValueCents`, the structure `capacity` and the cost/hours in
`#establishBlock` (`:435-494`); keep the ledger and NAV structure basis on the same prorated
value. Alternatively provide a smaller opening field or a dedicated orchard credit path. Add
`enablingTool: 'borrow_operating_line'` (and `sell_machine` where applicable) to the
`INSUFFICIENT_FUNDS` result.

**Positive regression:** on seed 3 an agent establishes a 5-acre strawberry block within
cash + line, places hives, harvests and sells a fruit lot inside 365 days; NAV structure and
cost reconcile.
**Negative regression:** an over-cost or over-acres request is refused with `VALIDATION_ERROR`
or `INSUFFICIENT_FUNDS` and no ledger/state change; duplicate blocks on the same field remain
`PRECONDITION_FAILED`.

---

## Resolved since prior audit (not re-reported as open)

Re-derived from current source per the prompt's re-audit guard:

- **Apiary booking-fee and contract seams — resolved.** `src/farmbench/engine/bees.ts#rentedHivesForField`
  (`:803-829`) is live at the flowering tick (`agronomy.ts:1395`) and harvest
  (`crop-completion-harvest.ts:234`); `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`
  (`:150-181`) is live at `bees.ts:1751`. The 25% booking fee (`POLLINATION_BOOKING_FEE_SHARE`),
  the deposit/refund/settlement once keys (`apiary-booking-fee.ts`) and the direction split
  (`bees.ts:1819-1824`, `:1923-1947`) are all current. These are **not** open findings here;
  F106-03/F106-02 concern the missing bridge from these live primitives to a perennial block.
- **Graded-lot NAV single authority — resolved.** `src/farmbench/engine/scoring.ts#computeNav`
  via `#collectRawSums` (`:790-877`) and `#assembleNav` (`:886-971`) counts `apiary`
  (colony basis), the block's `structures` asset (`perennial-blocks.ts:480-494`) and the fruit
  lot in `inventory` once each; `terminalSettlementPosting` posts only on the forced basis. No
  second graded-lot NAV authority was found.
- **Historical PS-01 (calendar fallback cannot record delivery)** is still visible in current
  source (`registry-apiary-contracts.ts:192`, `:194-207`, `:507-519`) but is **subsumed by
  F106-03**, which is the orchard-specific, higher-severity manifestation; it is not counted
  twice. The historical F17-01 bearing finding is re-confirmed as F106-01 at its current owner.

No test suite, full check chain, live provider or fixed-seed dispatcher probe was run; all
positive/negative regressions above are static expectations to be executed by the operator.
