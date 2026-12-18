# Stage 5 — Monetization

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Partially functional.** `sell_perennial_fruit` settles a harvested fruit lot at its engine-recorded book value, consumes the lot once, posts a balanced cash/crop-sales entry and enforces the lien gate. Rejection before bearing and after the annual harvest is handled upstream. However, three refusal codes the handler can emit are not registered in the tool result-code union, so the dispatcher reclassifies them as `HARNESS_ERROR` and records a harness fault that makes the attempt non-rankable. For the four named crops the stage is unreachable (no lot exists), so this verdict rests on the strawberry boundary path.

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `registry/perennial-blocks.ts` lines 422-440 | One `sell_perennial_fruit` entry, order 150.55, domain `field_work`, phase `M/A/E`, no hand-written schema | source-verified |
| Reachable | `sellPerennialFruitLot` lines 1125-1248 | Needs an existing lot whose `productId` is a published perennial crop, positive quantity, instant-sale basis, non-refused grade, lien release | source-verified |
| Executed | tool invoke → `sellPerennialFruitLot` | One ledger entry and one inventory consumption per successful call | source-verified |
| Effective | `lot.valueCents` is the payable price | Caller price is never read; grade/value come from the harvest lot | source-verified |
| Observable / recoverable | tool `data` and refusal codes | Success discloses basis, provisional fields; refusals are terse (no enabling tool) | source-verified |
| Settled / durable | `postLedgerEntry`; `consumeInventoryQuantity`; dispatcher idempotency | Cash and `crop_sales` post once; replay with the same args is cached in-phase and `NO_SUCH_LOT` after | source-verified |
| Repeatable | per-lot sale | A second sale of the same lot fails cleanly | source-verified |

## Trace

1. **Public tool and schema.** `sell_perennial_fruit` (registry lines 422-440): no
   `inputSchema`; generated provider schema from
   `input-schema-fallbacks.ts#fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`
   (`lotId`, `lot_id`, `inventoryLotId`, …) with the default `action`. There is **no**
   `REQUIRED_TOOL_ARGS` entry for it, so `lotId` is not declared required
   (contrast lines 588-597 for the other block tools).
2. **Registration / availability.** Unique entry; no `available` predicate; phase
   `M/A/E`; `field_work` is a dry-run domain, so `dry_run` is injected.
3. **Handler.** Reads `lotId`/`lot_id` with `stringArgAny`, calls the engine, and returns
   `{ state, code, data: { lotId } }` on failure.
4. **Engine mutation (`sellPerennialFruitLot`).**
   - `bushelOnlyLotBlock(lot)` → `FLOWER_BUNCH_ONLY` for a flower/ornamental lot (the
     canonical bushel-only gate; oilseed-style non-flower lots pass).
   - Missing/unknown/non-positive lot → `NO_SUCH_LOT`.
   - Relabelled instant-sale basis → `INSTANT_SALE_ONLY`.
   - `FRUIT_REFUSED_GRADES` (`sample`) → `QUALITY_REFUSED`.
   - `lienSaleGuard(programsState.applications, lot.id)` → `SALE_REQUIRES_LIEN_RELEASE`.
   - Price per unit is `round(value / quantity)` and revenue is exactly `lot.valueCents`;
     it posts `cash` debit / `crop_sales` credit and consumes the full lot through
     `storage-logistics.ts#consumeInventoryQuantity` (throws on unknown lot or over-draw),
     then rewrites `finance.cashCents` from the ledger balance.
5. **Scheduler / Night.** No work order. The lot sits in inventory until sold; no Night
   degradation path targets fruit ids.
6. **Persisted state and invariants.** Inventory lot removal and ledger posting; the
   `fruitSaleBasis` disclosure is an optional lot field
   (`state/storage-state.ts` line ~85). No new state.
7. **Observation / alert.** Success data carries `saleBasis`, `holdingWindow`,
   `holdingTimeDiscountCents`, grade and (for strawberry) provisional provenance. No alert
   points at the sale tool after harvest (`perennialBlockView.nextTool` becomes `end_day`).
8. **Ledger / NAV settlement.** Inventory decreases by `valueCents`, cash increases by the
   same, so NAV is unchanged at sale; revenue is realized as cash. Forced basis prices
   unsold fruit inventory at 0.85, so selling before terminal raises the forced mark.

## Monetization findings

- **PO-01 (High, harness fault from a normal refusal).** `sell_perennial_fruit` can return
  `QUALITY_REFUSED` (`FRUIT_QUALITY_REFUSAL_CODE`, engine line 298),
  `INSTANT_SALE_ONLY` (`FRUIT_INSTANT_SALE_ONLY_CODE`, line 315) and
  `FLOWER_BUNCH_ONLY` (`FRUIT_FLOWER_LOT_CODE`, line 301), but none of the three appears in
  `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS` (line 135+) or
  `#DOMAIN_REJECTION_CODES` (line 718+). `src/farmbench/runner/dispatcher.ts#invokeToolCore`
  checks `isKnownToolCode(result.code)` (lines 1575-1588); an unknown code becomes a
  `HARNESS_ERROR` envelope and `pushHarnessError` records a `HarnessFault`.
  `src/farmbench/providers/session.ts#runProviderDay` then returns
  `agent_failure / harness_error` when `session.harnessErrors.length > 0` (lines
  1358-1360), so the attempt fails and needs a same-seed replacement.
  Reachability: a `sample`-grade fruit lot is reachable (harvest grade is `sample` when
  `perennialBlockFactor < 0.7`, e.g. an unpruned block after a frost-injury stamp, an
  over-target crop load, or high disease); a flower bunch lot handed to the fruit outlet
  reaches `FLOWER_BUNCH_ONLY`. The engine's own docs describe these as ordinary outlet
  refusals, not faults.
- **PO-12 (Low).** The lien refusal here carries no `enablingTool` or reason, while
  `removeBlock` returns `enablingTool: 'pay_off_lien'` for the same class of refusal.
- **Recovery path for refused lots.** Paid disposal is reachable through
  `process_value_added_batch` (whose handler disposes a refused perennial fruit lot first:
  `tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing`, lines 39-63),
  and through donation/forced-sale disposal (`community.ts` lines 226-250,
  `market-channels.ts` lines 209-233). None of those paths is named by the
  `QUALITY_REFUSED` refusal, so an agent gets no hint.
