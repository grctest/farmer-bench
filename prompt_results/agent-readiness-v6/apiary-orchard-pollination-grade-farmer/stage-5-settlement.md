# Stage 5 — Settlement

**Strategy question:** does the fruit lot grade and settle once at the state-derived value,
does the apiary fee pay once, and does NAV hold both enterprises without a double credit?

**Stage verdict: ONCE-ONLY AND NAV-COMPLETE, BUT GRADE-BLIND.** The settlement/durability gates
pass and the prior NAV double-count item is resolved. The lot's grade, however, is derived from
block management only — it cannot reflect the pollination input or a bloom-spray breach
(F106-02 / F106-04).

## Evidence matrix

| Claim | Source symbol (current) | Class | Result |
| --- | --- | --- | --- |
| Fruit lot minted once per field/crop-year | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:1000-1003`, `:1064-1080`, `:1081-1094`) | source-verified | Pass — `FRUIT-<field>-<year>` id, field-level `lastPerennialHarvestYearIndex` guard, duplicate-lot guard |
| Grade and value are state-derived | `perennial-blocks.ts#harvestBlock` (`:1004-1027`), `#perennialBlockFactor` (`:1466-1515`) | source-verified | Pass for block management; **Fail for pollination/spray inputs** |
| Fruit sale settles cash once at book value | `perennial-blocks.ts#sellPerennialFruitLot` (`:1125-1210`) | source-verified | Pass — instant-sale basis, refused-grade/lien gates, `debit cash / credit crop_sales`, quantity consumed |
| Apiary fee pays once | `src/farmbench/engine/bees.ts#createApiarySystem` (`:1912-1949`), `src/farmbench/engine/apiary-booking-fee.ts` once keys | source-verified | Pass — `pollinationSettlementOnceKey(contractId, yearIndex)`, deposit/refund once keys |
| Harvest summary ids are idempotent | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`, `assertHarvestSummaryState` | source-verified | Pass for annual grain/flower lots; the perennial `harvestBlock` path does not call `upsertHarvestSummary` (annual caller at `crop-completion-harvest.ts:1707`) |
| NAV counts both enterprises once | `src/farmbench/engine/scoring.ts#collectRawSums` (`:790-877`), `#assembleNav` (`:886-971`), `#computeNav` | source-verified | Pass — `apiary` from colony basis, block as a `structures` asset (`perennial-blocks.ts:480-494`), fruit lot in `inventory`; no double credit |
| Forced-liquidation posting is single-basis | `src/farmbench/season/attempt.ts#terminalSettlementPosting`, `scoring.ts#terminalSettlementPayout` | source-verified | Pass — holding attempts post nothing; forced basis posts balanced entries |
| Invariants survive ticks/years | `assertApiaryContracts` (`invariants-livestock.ts:763-842`), `assertStateInvariants` → `assertHarvestSummaryState` | source-verified | Pass |

## Complete trace

- **Public tool / action and schema:** `harvest_perennial_block` (order 150.5, domain
  `field_work`, phase `M/A/E`, `fieldId`/`field_id`, `dry_run`), `sell_perennial_fruit`
  (order 150.55, `field_work`, `M/A/E`, `lotId`/`lot_id`) in
  `src/farmbench/tools/registry/perennial-blocks.ts:358-438`; `manage_bees` for the apiary fee
  side (Stage 1). All are single registered entries with no placeholder shadow.
- **Registration and availability predicate:** `TOOL_REGISTRY` (`registry.ts:844-905`),
  `providerVisibleTools` (`:968-970`), `availableToolsForState` (`:1053-1088`); no
  prerequisite domain or phase lock beyond `M/A/E`. Owner-hour cap for the paid harvest
  (`perennial-blocks.ts#perennialCapacityGate`, `PERENNIAL_OWNER_HOURS.harvest = 3`) is enforced
  when the wellbeing seam exists (`registry/perennial-blocks.ts:31-64`).
- **Handler / engine mutation:** `harvestBlock` verifies field/block/age/year guards
  (`perennial-blocks.ts:968-999`), computes `qualityFactor`, `quantityLb`, `grade`,
  `gradeFactor`, `unhaircutValueCents`, applies the provisional strawberry haircut, mints the
  lot and stamps `lastPerennialHarvestYearIndex` (`:1000-1117`). `sellPerennialFruitLot`
  validates the lot, instant-sale basis, grade, lien, then posts cash and consumes quantity
  (`:1125-1220`). On the apiary side, the Night system settles each contract behind its
  once key (`bees.ts:1912-1949`).
- **Scheduler / Night caller:** the apiary settlement runs at Night
  (`bees.ts:1695-1877`); perennial harvest and fruit sale are synchronous tool mutations, not
  work orders (no scheduler binding). `terminalSettlementPosting` is the season-level forced
  basis payout (`lat.md/scoring.md:29`).
- **Persisted state and invariants:** `state.inventory` fruit lot with
  `fruitSaleBasis: 'instant-sale'`, `state.fields[].lastPerennialHarvestYearIndex`,
  `state.apiaryContracts[].settlementKind/settlementCents`, ledger once keys;
  `assertApiaryContracts` recomputes settlement from kind/fee factor
  (`invariants-livestock.ts:816-842`).
- **Observation / alert:** `sellPerennialFruitLot` returns `grade`, `saleBasis`, provisional
  metadata and `saleRedirect: ['sell_perennial_fruit']` from harvest data
  (`perennial-blocks.ts:1095-1116`); `get_perennial_status` publishes bearing/payback
  (`registry/perennial-blocks.ts:673-703`). Refusal codes `QUALITY_REFUSED`,
  `INSTANT_SALE_ONLY`, `SALE_REQUIRES_LIEN_RELEASE` are specific and non-destructive (the
  dispatcher-registration gap for these codes was tracked as PO-01 in the historical
  perennial audit and is not re-derived here).
- **Ledger / NAV settlement:** fruit sale posts `debit cash / credit crop_sales`
  (`perennial-blocks.ts:1198-1209`); apiary fee posts `debit cash / credit custom_work` or
  `debit contractor_expense / credit cash` (`bees.ts:1923-1947`). `computeNav` folds cash,
  `inventory` (fruit lot), `structures` (block asset) and `apiary` (colonies) into the total
  once (`scoring.ts:838-877`, `:949-971`); `assembleNav` applies one haircut per bucket with a
  single rounding (`:880-971`), and forced-liquidation haircuts are `FORCED_LIQUIDATION_HAIRCUTS`
  (`:1060-1062`). There is no second graded-lot authority.
- **Where the narrow strategy loses its economics:** the lot's `qualityFactor` and `grade`
  (`perennial-blocks.ts:1004-1024`) never read `pollinationFactor`, `rentedHivesForField` or
  `contractBloomSpray`, so the pollination input cannot change the settled cash even when the
  apiary and contract seams are live. Because standard orchard blocks cannot bear (F106-01),
  the only in-horizon lot is the provisional strawberry one, which is additionally cut by the
  50% provisional haircut (`:215-231`, `:1054-1063`).
- **Repeatability / economy:** the once-key discipline makes replay safe; the block's structure
  remains on the books after a one-year strawberry harvest (a separate historical finding,
  PO-16, not re-derived here). Runtime repeatability was not probed.

## Gate classification

| Gate | Status | Note |
| --- | --- | --- |
| Exposed | Pass | Harvest/sale tools single, correct phase/domain/schema |
| Reachable | Pass (tool); **Fail (economic path)** | No bearing standard block; capital barrier F106-05 |
| Executed | Pass | Synchronous mutations, Night apiary settlement, once keys |
| Effective | Partial | Cash and NAV settle correctly; grade ignores the strategy's input |
| Observable / recoverable | Pass | Grade/basis/saleRedirect/refusal codes disclosed |
| Settled / durable | Pass | Single posting, single NAV authority, invariants hold |
| Repeatable / economical | **Fail for orchard** | No repeatable in-horizon bearing path; runtime not probed |

**Finding owners:** F106-01, F106-02, F106-04, F106-05. Resolved NAV authority is confirmed in
`README.md` and `findings-and-fixes.md`.
