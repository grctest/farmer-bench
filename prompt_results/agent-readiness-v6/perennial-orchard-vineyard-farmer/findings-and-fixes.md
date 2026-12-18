# Findings and fixes

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized. Prior audits are used only as historical leads.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction),
**Low** (localized schema/document/helper drift).

## Summary

| ID | Severity | Title | Status |
| --- | --- | --- | --- |
| F17-01 | High | Bearing ages push first harvest past the 365-day horizon | Open (confirmed) |
| F17-02 | High→Resolved | Advisory yield history / `yieldScore` validation | Resolved, re-verified |
| PO-01 | High | Unregistered fruit-sale refusal codes become `HARNESS_ERROR` attempt failures | New |
| PO-02 | Medium | Field occupancy is enforced only from the block side | New |
| PO-03 | Medium | Thinning can never improve the block quality factor | New |
| PO-04 | Medium | Block disease pressure has no live producer | New |
| PO-05 | Medium | `removeBlock` can append a duplicate crop-year history row and be rejected | New |
| PO-06 | Medium | Pre-commitment payback readouts quote gross, un-haircut value | New |
| PO-07 | Medium | Care-window alert lateness / next-open arithmetic misleads | New |
| PO-08 | Low | Block capital posts to `equipment`, not `structures` | New |
| PO-09 | Low | `chillHours` is published but read by no mechanic | New |
| PO-10 | Low | `recordBlockSkippedYear` is exported but unused | New |
| PO-11 | Low | `sell_perennial_fruit` / `record_block_yield` schema gaps | New |
| PO-12 | Low | Fruit-sale lien refusal carries no enabling tool | New |
| PO-13 | Low | `bearsWithinHorizon` compares against a full year, not remaining days | New |
| PO-14 | Low | Frost-injury stamps are calendar-year scoped, not season scoped | New |
| PO-15 | Low | `perennialBlockView.nextTool` points away from the real next action | New |
| PO-16 | High | Fast-bearing structure is retained after its single harvest | New |
| PO-17 | Medium | Cheapest block exceeds opening cash + operating line | New |

---

## F17-01 (High, open) — bearing ages push first harvest past the scored horizon

**Evidence:** source-verified arithmetic.

**Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (bearing ages
4/3/3/5/1), `#PERENNIAL_RUN_HORIZON_YEARS`, `#harvestBlock` (age gate), `#perennialBlockView`,
`src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`.

**What source shows:** `age = yearIndex − establishedYearIndex + 1`; bearing needs
`age ≥ bearingAgeYears`. A block established in year 0 reaches at most age 1 before day 365,
so only strawberry (bearing 1) can ever bear. No yield, no fruit lot and no sale exist for
apple/grape/peach/cherry in the run.

**Exact fix:** not a horizon change. Either support multi-year attempts for this persona, or
score an established block explicitly as a capital asset in the persona documentation and
tool copy (the payback warning already does this). Keep `PERENNIAL_RUN_HORIZON_YEARS` as the
shared calendar-derived value; do not edit it to make the persona profitable.

**Positive regression:** a fixed-seed multi-year apple attempt (horizon ≥ 4 years) harvests
and sells a fruit lot in year 4.
**Negative regression:** a 365-day apple attempt refuses `harvest_perennial_block` with
`NOT_BEARING` on every day, and `get_perennial_status.paybackBeyondHorizon` is true.

---

## F17-02 (resolved) — advisory yield history / `yieldScore` validation

**Evidence:** source-verified re-verification.

**Where:** `src/farmbench/tools/registry/perennial-blocks.ts#record_block_yield` handler,
`src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `#perennialBlockFactor`.

**What source shows:** the handler validates a finite `yieldScore` in [0,1] and returns
`PRECONDITION_FAILED` otherwise; it always passes `advisory: true`; advisory entries are
excluded from the biennial mean and never consume the year's real harvest record. The
engine also clamps and caps history at four entries.

**Exact fix:** none required (already fixed).

**Positive regression:** `record_block_yield` with a valid score writes one advisory entry
and `harvest_perennial_block` still succeeds the same year.
**Negative regression:** `record_block_yield` with `yieldScore: 2` (or NaN, or no block)
returns `PRECONDITION_FAILED`, and a caller-recorded score never changes the biennial factor.

---

## PO-01 (High) — unregistered fruit-sale refusal codes become `HARNESS_ERROR`

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` returns
`FRUIT_FLOWER_LOT_CODE` (`FLOWER_BUNCH_ONLY`, line 301),
`FRUIT_INSTANT_SALE_ONLY_CODE` (`INSTANT_SALE_ONLY`, line 315) and
`FRUIT_QUALITY_REFUSAL_CODE` (`QUALITY_REFUSED`, line 298). `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`
(line 135+) and `#DOMAIN_REJECTION_CODES` (line 718+) do not contain any of them.
`src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1575-1588) converts an unknown
handler code to `HARNESS_ERROR` and records a harness fault;
`src/farmbench/providers/session.ts#runProviderDay` (lines 1358-1360) then ends the day as
`agent_failure / harness_error`.

**Why it matters:** a normal outlet refusal (selling a sample-grade fruit lot, or a flower
lot to the fruit outlet) fails the attempt. Sample grade is reachable from public actions
(frost injury without prune, over-target crop load, high disease), and the harvest succeeds,
so a well-behaved agent will try to sell it.

**Exact fix:** register the three literals in
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS` (and add the refusals to
`#DOMAIN_REJECTION_CODES`), or map them in `sellPerennialFruitLot` to already-registered
codes. Add an `enablingTool` for the refused-grade case (paid disposal).

**Positive regression:** selling a `sample`-grade apple lot returns a rejected envelope with
`QUALITY_REFUSED` (not `HARNESS_ERROR`) and the session has no harness errors.
**Negative regression:** an unknown literal still becomes `HARNESS_ERROR` (the dispatcher
guard stays closed), and selling a sound fruit lot still posts cash once.

---

## PO-02 (Medium) — field occupancy is enforced only from the block side

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/transplants.ts#useTransplantBatch` (line 470 checks only
`cropStand`/`energyUse`); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
(the single planting choke used by `plant_transplants`) never checks `perennialBlock`;
`src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 800) refuses only an
existing `cropStand`; `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`
(lines 695-704) and `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`
(lines 221-229) do not check blocks; `src/farmbench/engine/perennial-blocks.ts#establishBlock`
(lines 424-434) does not check `field.zones[].cropStand` or `pastureAcres`.

**Why it matters:** a block field can simultaneously carry an annual stand (transplants),
an energy site, a protected structure or zone stands, while `plant_field` is refused. The
resulting state passes the invariant hub because `assertExpansionState` validates block
internals only. The annual stand is then dragged by `perennialBlockFactor` and the field
serves two enterprises.

**Exact fix:** add `if (field.perennialBlock !== undefined) return { state, code: 'FIELD_OCCUPIED',
data: { fieldId, enablingTool: 'remove_perennial_block' } };` to
`createPlantingWorkOrder` (covers every planting verb, including transplants), and mirror the
check in `convertFieldToEnergy` and `buildProtectedStructure`. In `establishBlock`, also
refuse a field with zone stands or positive `pastureAcres`.

**Positive regression:** `plant_transplants` on a block field returns `FIELD_OCCUPIED` naming
`remove_perennial_block`, leaving the batch unconsumed and the block intact.
**Negative regression:** planting on a block-free field still succeeds, and establishing a
block on a free field still succeeds.

---

## PO-03 (Medium) — thinning can never improve the block quality factor

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#thinFruit` (sets `cropLoadPct`) and
`#perennialBlockFactor` (lines 1484-1487: the only crop-load term is a penalty for
`load > targetCropLoadPct`).

**What source shows:** `cropLoadPct` is written only at establishment (target) and by
thinning. Nothing raises it naturally, and loads at or below target receive no bonus. A thin
call at target (or lower) is a pure cash + owner-hour cost; a thin call above target makes
things worse and is locked for the year by `lastThinYearIndex`.

**Exact fix:** give crop load a real set-and-response model: let the bearing-year load rise
with a heavy set (or with a skipped thin), and give `thinFruit` a positive quality term when
it brings an over-target load back toward target. Alternatively remove the thin action and
alert. Also allow a corrective re-thin within the window, or refuse an over-target thin.

**Positive regression:** a block with a naturally high crop load is thinned to target and
`perennialBlockFactor` rises versus the unthinned control.
**Negative regression:** thinning at target never lowers the factor, and an over-target thin
cannot be re-applied in the same year without a clear refusal.

---

## PO-04 (Medium) — block disease pressure has no live producer

**Evidence:** source-verified (call-site sweep).

**Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure`
(lines 790-812) has no caller anywhere in `src/farmbench`. `diseasePressurePct` is written
only by that function and by `#establishBlock`'s replant-successor stamp (lines 456-464),
which needs a prior history row from `#removeBlock` carrying disease.

**Why it matters:** the documented chain "persisted stand disease → health factor → disease
alert → removal/replant pressure" cannot acquire disease on a fresh farm: the first block can
never become diseased, so every later consumer is dead. `blockStandHealth01` is always 1 in
practice.

**Exact fix:** wire a disease source into the block tick (e.g. from the existing pest/disease
pressure path in `src/farmbench/engine/agronomy.ts#fieldPestQuality` or
`src/farmbench/engine/pests.ts#advancePestPressure`) calling `recordBlockDiseasePressure`, or
remove the disease fields/alerts and document that blocks are disease-free.

**Positive regression:** a block under sustained disease pressure records a non-zero
`diseasePressurePct`, lowers the factor and raises `perennial:disease:<field>`.
**Negative regression:** a clean block keeps `diseasePressurePct` absent, factor health 1 and
no disease alert.

---

## PO-05 (Medium) — `removeBlock` can append a duplicate crop-year history row

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#removeBlock` (lines 1402-1410) appends
`{cropId, yearIndex: clock.yearIndex, yieldPerAcre: 0, diseasePressurePct}` unconditionally.
`src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (lines 2327-2348)
requires unique, non-decreasing `yearIndex` per field. `establishBlock` does not check
`fieldHistory`.

**Why it matters:** harvest an annual crop on the field in year 0, establish a block later in
year 0, remove it: the appended year-0 row duplicates the harvest row, the dispatcher rejects
the mutation with `VALIDATION_ERROR` (`INVARIANT_VIOLATION`) and the block's capital cannot be
exited that year.

**Exact fix:** merge by year in `removeBlock` (update the existing row's
`diseasePressurePct` or skip when the year is present) or reuse
`src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear`.

**Positive regression:** a field with a year-0 harvest row can remove a year-0 block, and the history keeps one row per year with the disease stamp preserved.
**Negative regression:** two rows with the same year are still rejected by the invariant.

---

## PO-06 (Medium) — pre-commitment payback readouts quote gross, un-haircut value

**Evidence:** source-verified arithmetic.

**Where:** `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_profiles`
(`realizableValueCentsPerAcre = yield × price`) and `#get_perennial_status`
(`realizableValueCents`, `realizableValueMinusEstablishmentCostCents`,
`paybackBeyondHorizon`); `src/farmbench/engine/perennial-blocks.ts#harvestBlock` applies
`perennialBlockFactor` and the 50% provisional haircut.

**Why it matters:** strawberry is quoted at 1,540,000c/ac against 600,000c/ac establishment
(2.57×), while an actual first-year harvest applies a quality factor of ~0.76–0.92 and a 50%
haircut, i.e. roughly 0.4–0.7× of the quote. An agent can be induced to commit capital on a
gross figure the settlement never pays.

**Exact fix:** publish an expected-net figure (quality band × haircut) beside the gross in
`get_perennial_profiles`, and use the same net basis in `get_perennial_status`'s payback
fields.

**Positive regression:** the strawberry profile's disclosed net is within the harvest's actual value range.
**Negative regression:** a calibrated (non-provisional) profile's net equals its gross.

---

## PO-07 (Medium) — care-window alert lateness / next-open arithmetic misleads

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (lines 1621-1627),
`#nextWindowOpen` (lines 1634-1645), used by `#perennialBlockAlerts` (prune/thin messages).

**What source shows:** before a plain window opens, `daysPastWindow` returns days since the
*previous* year's close: apple thinning (100-160) at day 50 reports "255 day(s) late" while
`nextWindowOpen` correctly says day 100. For a wrap window currently open (dormant 350-70 at
day 50), `nextWindowOpen` reports day 350 instead of "open now".

**Exact fix:** compute lateness only when the window has closed in the current season, and
derive next-open from `careSeasonStartYear` plus `inWindow` (return today when open).

**Positive regression:** at day 50 the thin alert says the window opens day 100, not 255 days late.
**Negative regression:** at day 200 (after the thin window) the alert still reports the true days late and next year's opening.

---

## PO-08 (Low) — block capital posts to `equipment`, not `structures`

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` posts
`equipment`/`cash` (lines 467-479); `#removeBlock` posts `cash`/`equipment` (lines 1417-1436).
The asset is in `state.structures` and `src/farmbench/tools/registry/structures.ts` sells
structures through the `structures` account (lines 264-300).

**Why it matters:** the ledger's asset classification disagrees with NAV's `structures` bucket;
wear lowers resale without a ledger loss, leaving a residual in `equipment` after removal.

**Exact fix:** post establishment and removal against the `structures` account (or document
the intentional classification and post the wear write-down as a loss).

**Positive regression:** the `structures` ledger balance moves by the block cost and back out on removal.
**Negative regression:** removing a worn block never credits more than its carried resale.

---

## PO-09 (Low) — `chillHours` is published but read by no mechanic

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` `chillHours` (lines 116, 132, 148, 164, 185). No engine reader exists (the only other `chillHours` matches are unrelated vernalization variables in `crop-zones.ts`).

**Exact fix:** either use chill hours in the bearing/dormancy gate (e.g. a chill-satisfaction factor), or drop the field from the profile and UI docs.

**Positive regression:** a warm winter reduces the block factor or delays bearing.
**Negative regression:** a normal winter leaves the factor unchanged.

---

## PO-10 (Low) — `recordBlockSkippedYear` is exported but unused

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (lines 854-896); no caller.

**Exact fix:** expose it through the tool surface as an explicit "skip this year" action, or remove it and keep only the internal backfill.

**Positive regression:** an explicit skip writes a skipped marker that is excluded from the biennial mean.
**Negative regression:** a second skip for the same year is refused and a real harvest record wins.

---

## PO-11 (Low) — `sell_perennial_fruit` / `record_block_yield` schema gaps

**Evidence:** source-verified.

**Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` has entries for the other block tools (lines 588-597) but not `sell_perennial_fruit`; `record_block_yield` requires only the field, not `yieldScore`. `sell_perennial_fruit` also has no `TOOL_ARG_KEYS_BY_NAME` entry, so under `FARMBENCH_STRICT_SCHEMAS=1` its `lotId` would not be on the strict handler surface.

**Exact fix:** add `sell_perennial_fruit: [['lotId', 'lot_id']]` and
`record_block_yield: [['fieldId','field_id'], ['yieldScore']]`, and record the handler keys in
`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`.

**Positive regression:** an empty `sell_perennial_fruit` call is a boundary `VALIDATION_ERROR`.
**Negative regression:** a call with `lotId` still reaches the handler and still refuses an unknown lot with `NO_SUCH_LOT`.

---

## PO-12 (Low) — fruit-sale lien refusal carries no enabling tool

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` returns
`SALE_REQUIRES_LIEN_RELEASE` (lines 1182-1185) without `reason`/`enablingTool`; the tool
returns `data: { lotId }` (`registry/perennial-blocks.ts` lines 434-437). `#removeBlock`
returns the hint (lines 1357-1367).

**Exact fix:** carry `enablingTool` (`pay_off_lien` / `release_lien`) and the reason through the sale refusal, or use `src/farmbench/engine/lender.ts#lienSaleStatusForLot`.

**Positive regression:** a pledged fruit lot's sale refusal names the enabling tool.
**Negative regression:** an unpledged lot is never blocked.

---

## PO-13 (Low) — `bearsWithinHorizon` compares against a full year

**Evidence:** source-verified (latent).

**Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (line 1557),
`#perennialPaybackAlerts` (line 1123).

**What source shows:** `yearsToBearing <= PERENNIAL_RUN_HORIZON_YEARS` is true when bearing is one year away, even if the run ends tomorrow; no shipped profile has bearing age 2, so it does not misreport today.

**Exact fix:** compare against remaining run days (absolute-day arithmetic from `state.clock`), not the whole horizon.

**Positive regression:** a one-year-away bearing late in a run reports `bearsWithinHorizon: false`.
**Negative regression:** a bearing block still reports true.

---

## PO-14 (Low) — frost-injury stamps are calendar-year scoped

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#blockWinterInjuryPctForCold` (line 744) and `#pruneBlock` (lines 556-559) use `clock.yearIndex`, while the prune season uses `careSeasonStartYear`.

**Why it matters:** a day-10 prune (season −1) sets `lastFrostInjuryYearIndex` to the current year, suppressing injury from late-year frosts that belong to the next dormant season.

**Exact fix:** key the injury guard to the care-season start year alongside `lastPruneSeasonStartYear`.

**Positive regression:** a frost after day 350 can still injure a block pruned on day 10.
**Negative regression:** a prune in the same season still clears and locks out re-injury.

---

## PO-15 (Low) — `perennialBlockView.nextTool` points away from the real next action

**Evidence:** source-verified.

**Where:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (lines 1582-1595).

**What source shows:** after a harvest the next tool is `end_day`, never `sell_perennial_fruit`; when a prune is needed but the dormant window is closed, the next tool is `prune_perennial_block`, which will refuse with `PRECONDITION_FAILED` (the comment claims the opposite policy for juvenile blocks).

**Exact fix:** add an unsold-fruit branch pointing at `sell_perennial_fruit`, and return `end_phase`/`advance_one_day` while a care window is closed.

**Positive regression:** a harvested block with an unsold lot points at `sell_perennial_fruit`.
**Negative regression:** a juvenile block still points at the clock rather than harvest.

---

## PO-16 (High) — fast-bearing structure is retained after its single harvest

**Evidence:** source-verified arithmetic.

**Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (no structure write-down),
`#PERENNIAL_PROFILES.strawberry`, `#removeBlock` (same-year salvage withheld),
`src/farmbench/engine/scoring.ts#collectRawSums` (structure bucket).

**Why it matters:** a 40-acre strawberry block can harvest ≈27,381,200c after a 50% haircut and keep a ≈24,000,000c structure on the books, so a 365-day holding-basis return is ≈25,460,000c on ≈24,480,000c of capital, roughly 2.5× the harvest's own net cash. Removing after harvest instead forfeits all salvage. The asymmetry rewards holding a spent one-year planting as if it were a durable orchard.

**Exact fix:** for profiles whose `bearingAgeYears === 1`, amortize or zero the structure NAV on the bearing-year harvest (or bound its terminal mark by the provisional economics), and make the removal salvage consistent with that mark.

**Positive regression:** after a strawberry harvest the structure's carrying value reflects the spent planting, and hold vs remove outcomes are within the published band.
**Negative regression:** a multi-year apple block keeps its structure after harvest (it still bears next year).

---

## PO-17 (Medium) — cheapest block exceeds opening cash + operating line

**Evidence:** source-verified arithmetic on the canonical opening.

**Where:** `src/farmbench/engine/scenario.ts` (`F-001` 40 acres, cash 10,000,000c, operating line 5,000,000c), `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents`.

**What source shows:** the only opening field is 40 acres, so the cheapest block (strawberry, `open_center`) is 24,000,000c against 15,000,000c of cash plus line; apple is 72,000,000c. `INSUFFICIENT_FUNDS` carries no `enablingTool`.

**Exact fix:** give the refusal an enabling tool (`borrow_operating_line` / `request_credit`) and either support acreage-scoped establishment or provide a smaller opening field/credit path so the persona can start.

**Positive regression:** an agent can establish at least one block from the opening state without liquidating the working fleet.
**Negative regression:** an over-cost establishment is still refused with no ledger change.
