# Gate 9 — Settled and durable

Verdict: **PASS with caveat (source-verified; runtime not re-probed)**. Every cash-moving perennial action posts one balanced double-entry ledger line through `postLedgerEntry`, updates `finance.cashCents` from the ledger, and is guarded by persisted state against duplicate calls. NAV reconciles the structure via one basis plus one condition write-down. The refusal NAV carry (F2) is the only valuation durability caveat.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | `establish_perennial_block`, care tools, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`; schemas as Gate 1. |
| Registration/availability | All admitted; phases M/A/E; no state predicate. |
| Handler | `establishBlock`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`. |
| Engine mutation | `state.ledger` append, `state.finance.cashCents = accountBalanceCents(ledger,'cash')`, inventory consumption, structure/block removal. |
| Scheduler/Night caller | `structuresWearNight` writes condition/resale (no ledger); all perennial cash postings are synchronous. |
| Persisted state | Ledger postings, structure condition/resale, block stamps, field harvest/removal year guards. |
| Observation/alert | `get_balance_sheet`/`get_nav_breakdown`; alerts name recovery; no settlement re-post. |
| Recovery action | N/A for settlement; replay refused by state guards. |
| Buyer/disposal gate | `sellPerennialFruitLot` and `disposePerennialFruitLot` pre-checks; removal lien guard. |
| Ledger/NAV settlement | Exactly one balanced posting per action; NAV structure basis + condition write-down; forced-liquidation structure 0.5. |
| Exact source symbols | `postLedgerEntry`, `accountBalanceCents`, `applyBlockWork`, `consumeInventoryQuantity`, `computeNav`, `structureNavBasisCents`, `structureWriteDownCents`, `FORCED_LIQUIDATION_HAIRCUTS`. |
| Evidence class | source-verified. |

## Ledger settlement per action

| Action | Journal | Amount (A = acres, cents) | Once-only guard |
|---|---|---|---|
| `establish_perennial_block` | debit `equipment`, credit `cash` | `max(1, round(A × 2_000_000 × costFactor))` | `field.perennialBlock` exists; same-year harvest/removal guard |
| `prune_perennial_block` | debit `labor`, credit `cash` | `max(1, round(A × 26_000))` | `lastPruneSeasonStartYear` equals current season |
| `thin_perennial_fruit` | debit `labor`, credit `cash` | `max(1, round(A × 28_000))` | `lastThinYearIndex === yearIndex` |
| `harvest_perennial_block` | none (inventory lot created; owner hours +3) | 0 | `lastPerennialHarvestYearIndex = yearIndex`, yield history, duplicate lot id |
| `sell_perennial_fruit` | debit `cash`, credit `crop_sales` | `lot.valueCents` (integer > 0) | lot consumed; second call `NO_SUCH_LOT` |
| paid disposal | debit `losses`, credit `cash` | `2_500` | lot consumed; second call `NO_SUCH_LOT` |
| `remove_perennial_block` | debit `cash`, credit `equipment` | carried `structure.resaleValueCents` (0 if none) | block/structure removed; `lastPerennialRemovalYearIndex`; second call refused |

- `postLedgerEntry` validates balance and safe integers; `applyBlockWork`/`establishBlock`/`removeBlock`/`sellPerennialFruitLot`/`disposePerennialFruitLot` all derive `finance.cashCents` from `accountBalanceCents(ledger, 'cash')` (`src/farmbench/engine/ledger.ts:150,418`).
- No perennial posting uses a `onceKey`; the persisted state guards above are the idempotency source, and the dispatcher's content-hash `callId` guard covers exact replay.

## NAV reconciliation

- `computeNav` structures bucket: `structureNavBasisCents` returns stamped `fullResaleValueCents` when present, otherwise `resaleValueCents`. `structureWriteDownCents` returns `resale − full` (negative), added once through `environmentalQualityBreakdown.structureConditionCents` (`scoring.ts:458-484,540-545,884-893`).
- After creation (no full basis): structures += 2,000,000, condition write-down 0 → NAV effect of establish is cash −2,000,000 + structures +2,000,000 = 0 (asset swap; no free value).
- After first monthly wear: structures += full 2,000,000, condition write-down −10,000 → 1,990,000 net.
- After removal at 70% condition: cash +1,400,000, structure removed (previously net 1,400,000), condition overlay released → NAV unchanged; the 600,000 capital loss is already reflected in the worn asset.
- Forced-liquidation: `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` values the same structure at 50% of the basis (`scoring.ts:1163-1171,1358`).

## Replay and durability

- `lastPerennialHarvestYearIndex` and `lastPerennialRemovalYearIndex` live on the field, not just the block, so remove + re-establish cannot re-harvest or duplicate the `FRUIT-<fieldId>-<year>` lot in the same year (`perennial-blocks.ts:419-424,948-955,1003-1005`).
- Duplicate care calls, harvest, sale, disposal and removal are rejected before any ledger posting; `postLedgerEntry` is called only after all guards.
- A replay with the same callId is served from the dispatcher cache; a replay with a new callId hits the state guard. Surge through monthly wear is deterministic and continuous across year boundaries (day % 30).
- Snapshot persistence: `PerennialBlockState` additions (`frostInjuryPct`, `diseasePressurePct`, `lastPruneSeasonStartYear`) are module-augmented optional fields on the persisted field state; absent keys load as undefined and neutral (`perennial-blocks.ts:40-79`).

## Caveat

- `computeNav` will carry a refused `sample` fruit lot at 65% of its grade value until disposal (F2). The lot is durable, but the valuation is not the documented "refused or unsellable inventory lots receive a persisted haircut" rule (`lat.md/scoring.md:29`). It is still settled once on disposal.

## Gate verdict

**Pass with caveat.** Ledger, cash and NAV post once and reconcile; replay and year rollover do not double-post or reset the settlement basis. The refused-sample NAV carry is a valuation defect (F2), not a double-posting defect.
