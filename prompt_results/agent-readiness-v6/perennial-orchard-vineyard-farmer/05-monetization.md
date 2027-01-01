# 05 — Monetization

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

`harvest_perennial_block` → `sell_perennial_fruit`: fruit lot grade/value, caller-price rejection, lien gate, inventory consumption, cash posting, rejection before bearing or after the annual harvest.

## Trace

| Gate | Evidence (symbol) | Class |
|---|---|---|
| Exposed | `sell_perennial_fruit` order 150.55, domain `field_work`, phase `M/A/E`; one registration (`tools/registry/perennial-blocks.ts:452`) | source-verified |
| Exposed (schema) | No hand schema and no `REQUIRED_TOOL_ARGS` entry → `fallbackInputSchema` generated; `fallbackArgKeysFor` includes `COMMON_TOOL_ARG_KEYS` (`lotId`, `lot_id`), and `mutationToolArgKeys` keeps them because the handler reads them; price-like keys are in `REJECTED_PRICE_ARG_KEYS` and therefore excluded | source-verified |
| Reachable | No state predicate; handler rejects `NO_SUCH_LOT` (missing/unknown crop/zero qty), `FLOWER_BUNCH_ONLY` (bunched ornamental lot), `INSTANT_SALE_ONLY` (relabelled `fruitSaleBasis`), `QUALITY_REFUSED` (`sample` grade), `SALE_REQUIRES_LIEN_RELEASE`, `INVALID_SALE` | source-verified |
| Executed | `sellPerennialFruitLot` (`engine/perennial-blocks.ts:1124`) | source-verified |
| Effective | Settles at the lot's recorded `valueCents` (no market lookup, no caller price); debits `cash`, credits `crop_sales`; consumes the lot via `consumeInventoryQuantity`; recomputes `finance.cashCents` | source-verified |
| Caller-price rejection | Handler reads only `lotId|lot_id`; `priceCents`/`price`/`priceCentsPerUnit`/`valueCents` are in `IGNORED_SALE_PRICE_ARGS` → `REJECTED_PRICE_ARG_KEYS` → not in the generated schema (`additionalProperties:false`) → `VALIDATION_ERROR`; never read by the handler | source-verified |
| Lien gate | `lienSaleGuard(state.programsState?.applications, lot.id)` → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` on the shared `lienSaleDecision` | source-verified |
| Inventory consumption | `consumeInventoryQuantity(state.inventory, lot.id, lot.quantity)` removes the lot (full quantity); refuses to oversell | source-verified |
| Refused-grade handling | `sample` grade refused here; donation, marketing and processing paths route the same lot to `disposePerennialFruitLot` (paid 2,500c to `losses`) instead of paying (`tools/registry/community.ts:245`, `market-channels.ts:246`, `value-added-processing.ts:58`) | source-verified |
| Other outlets | Fruit ids are not in the annual crop catalog and have no spot quote, so `sell_spot` cannot settle them (`UNSELLABLE_CROP`); the dedicated tool is the only paying outlet | source-verified |
| Scheduler/Night | None — instant settlement. Fruit lots are declared `instant-sale` (`FRUIT_INSTANT_SALE_BASIS`), so no cooler/holding window applies | source-verified |
| Persisted state / invariants | Lot `fruitSaleBasis`, optional `provisional*` fields; inventory lot removed; no new invariants beyond lot shape | source-verified |
| Observation | `saleRedirect: ['sell_perennial_fruit']` on harvest; `perennial:harvest` alert; lot valuation in observation/inventory reads | source-verified |
| Ledger / NAV | Cash debit / `crop_sales` credit; NAV moves from the inventory bucket to cash at the same book value (no mint) | source-verified |

## Detail

- **No double settlement**: a second `sell_perennial_fruit` call finds no lot (`NO_SUCH_LOT`); the same-year harvest guard also blocks a second harvest.
- **Rejection before bearing**: `harvest_perennial_block` returns `NOT_BEARING` for a juvenile block and before the establishment day, so no fruit lot exists to sell.
- **Rejection after the annual harvest**: `ALREADY_HARVESTED`; the lot id is `FRUIT-<field>-<year>` and a duplicate id returns `DUPLICATE_LOT` (mapped to `PRECONDITION_FAILED` by the tool).
- **Provisional economics**: strawberry revenue is the recorded book value after the 50% provisional haircut; a 40-acre open_center block with a prune yields ~27.4–28.2M c.
- **Quality gate**: a harvest quality factor below 0.7 yields `sample` and refuses sale; the agent can still dispose at 2,500c or (in year 0) remove the block.

## Status

- Exposed: pass · Reachable: pass (given a fruit lot) · Executed: pass · Effective: pass · Observable: pass · Settled: pass · Repeatable: pass
- **Verdict: functional (source-verified; runtime not re-probed)**
- Open issues: none specific to this stage; F-02 (funding) and F-01 (bearing horizon) gate reaching this stage.

## Post-remediation status (2026-12-31)

F-02 and F-01 are implemented and verified; the monetization stage is functional with no open findings. A 10-acre strawberry block established from opening cash harvests on day 2 and settles through `sell_perennial_fruit`.
