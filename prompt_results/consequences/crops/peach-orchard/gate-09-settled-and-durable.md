# Gate 9 — Settled and durable

**Verdict: PARTIAL.** Cash and lot settlement post once under persisted guards and survive replay;
the capital basis on the `equipment` account is never written down, and no peach sale exists in the
365-day horizon to exercise the sale settlement end to end.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | Establish/care/harvest/sell/remove tools (gate 1). |
| Registration / availability predicate | As gate 1. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts`. |
| Engine mutation | `postLedgerEntry` callers in `establishBlock`, `applyBlockWork`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`; inventory consume/append. |
| Scheduler / Night caller | Structure wear changes resale without a ledger write; no Night sale or care. |
| Persisted state | Ledger postings, `finance.cashCents` recomputed by `accountBalanceCents`, block/structure/lot state. |
| Observation / alert | Postings appear in observation postings; NAV reads structure and lot. |
| Recovery action | Retry is refused by the guards (see below). |
| Buyer / disposal gate | Sale/disposal gates as gate 8. |
| Ledger / NAV settlement | Balanced double-entry postings; NAV is recomputed from state, not from the ledger. |
| Exact source symbols | `postLedgerEntry`, `accountBalanceCents`, `assertLedgerBalanced`, `consumeInventoryQuantity`, `removeBlock`, `applyStructureConditionWrite`, `structuresWearNight`. |
| Evidence class | source-verified. |

## Once-only behavior

| Retry | Guard | Result |
|---|---|---|
| Second establish | `field.perennialBlock !== undefined` | `PRECONDITION_FAILED`, no posting |
| Second prune in a season | `lastPruneSeasonStartYear` match | `PRECONDITION_FAILED`, no posting |
| Second thin in a year | `lastThinYearIndex === yearIndex` | `PRECONDITION_FAILED`, no posting |
| Second harvest in a year | `lastPerennialHarvestYearIndex`, history entry | `ALREADY_HARVESTED`, no lot |
| Duplicate lot id | `inventory.some(id === FRUIT-...)` | `DUPLICATE_LOT` → handler maps to `PRECONDITION_FAILED` |
| Second sale | lot consumed | `NO_SUCH_LOT`, no cash |
| Second removal | block gone | `NO_PERENNIAL_BLOCK`, no salvage |
| Replay of a committed call | dispatcher idempotency key | cached envelope, no re-invoke |

The perennial postings pass **no** `onceKey`; safety rests on the persisted state guards above. For
the peach action set those guards are sufficient because each action advances a persisted stamp that
the next call checks.

## Durability

- `postLedgerEntry` validates the chart accounts, requires debits = credits and appends a monotonic
  `POST-` sequence that is not derived from journal length; `assertLedgerBalanced` runs on the result.
- `finance.cashCents` is recomputed from the posted ledger in every perennial handler, so cash and
  journal cannot diverge within the action.
- Snapshots persist the whole state and the ledger row by row with hashes (see persistence docs), so a
  restored run keeps block fields and postings.

## Gaps

- **P13 (Medium)** The `equipment` account is debited 60,000,000¢ at establishment. Nothing writes
  that basis down as the structure wears, and removal credits only salvage. After removal the
  equipment account still carries `navBasis − salvage` although the block and structure are gone;
  the balance sheet and NAV disagree, and the disposal loss is never recognized. `sell_structure` on
  other structures has the same pattern, but the peach block makes it concrete.
- **No in-horizon peach settlement.** In a 365-day run there is no harvest or sale; the only peach
  settlements are establishment, care and removal. The sale posting is source-verified but not
  runtime-exercised.
- **Refused lot durability** is the Gate 8 problem: the lot persists, so its unsaleable value also
  persists across snapshots.

## Gate-specific finding

- **P13 (Medium)** unposted capital basis on wear/removal.
