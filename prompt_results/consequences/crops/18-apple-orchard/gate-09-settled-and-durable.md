# Gate 09 — Settled and durable

**Verdict: Pass.** Care, harvest, sale, disposal and removal post exactly once through
`postLedgerEntry`, cash is always recomputed from the ledger, and state guards make duplicate calls
no-ops or coded refusals. No `onceKey` is used by the perennial postings, so durability relies on the
state guards (which are sufficient) and on the dispatcher's idempotency key for replay.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | all mutation tools in Gate 01; `end_day`/`end_phase` for tick advance. |
| Registration / availability predicate | perennial group `M/A/E`; dry-run wrapping where applicable. |
| Handler | returns replacement state; dispatcher commits after validation and idempotency (`lat.md/tools.md#Dispatcher sessions`). |
| Engine mutation | `postLedgerEntry` balanced entries; block/lot/structure writes. |
| Scheduler / Night caller | Night wear writes structures once per 30-day night; no duplicate ledger posting from Night for perennials. |
| Persisted state | ledger postings with sequence ids, cash balance, block/history/structure/inventory state. |
| Observation / alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, `get_perennial_status`. |
| Recovery action | n/a for settlement. |
| Buyer / disposal gate | see Gate 08; refusal paths post no cash. |
| Ledger / NAV settlement | `computeNav`/`forcedLiquidationNav`, dual bases via `scoreFarmRun`. |
| Exact source symbol | `postLedgerEntry:150–234`, `validatePostingEntries:664`, `accountBalanceCents:418`, `consumeInventoryQuantity:873`, `computeNav:1032`, `forcedLiquidationNav:1242`, `scoreFarmRun:1291`. |
| Evidence class | source-verified. |

## Postings and once-only reconciliation

| Action | Balanced posting | Duplicate/replay behaviour |
|---|---|---|
| Establish | `equipment` debit / `cash` credit `perennialBlockValueCents` | second call on same field `PRECONDITION_FAILED` (`field.perennialBlock !== undefined`); also refused when `lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex === yearIndex` |
| Prune | `labor` debit / `cash` credit `acres × pruneCost` | same dormancy season `PRECONDITION_FAILED` |
| Thin | `labor` debit / `cash` credit `acres × thinCost` | same year `PRECONDITION_FAILED` |
| Harvest | **no ledger posting**; book-value lot minted | `ALREADY_HARVESTED`, `DUPLICATE_LOT` (tool maps to `PRECONDITION_FAILED`) |
| Sale | `cash` debit / `crop_sales` credit `lot.valueCents` | second call `NO_SUCH_LOT`; no double posting |
| Disposal | `losses` debit / `cash` credit 2,500¢ | second call `NO_SUCH_LOT`; only one charge |
| Removal | `cash` debit / `equipment` credit `salvageValueCents` when >0 | second call `NO_PERENNIAL_BLOCK`/`UNKNOWN_STRUCTURE`; same-year harvested establishment block gets `sameYearRemovalChargeCents = carriedSalvage` so salvage 0 and no posting |

`postLedgerEntry` rejects unbalanced postings, unknown/duplicate accounts and non-positive/non-safe
integer amounts (`validatePostingEntries:664–683`), so the zero-salvage removal correctly skips a
posting rather than throwing. A closed ledger with a watermark rejects later postings at or before
the closed tick; the perennial postings do not bypass it.

## Snapshot / replay / year rollover assertions (static)

- Ledger journals carry monotonically assigned `POST-<sequence>` ids and per-entry amounts; a snapshot
  restores them verbatim, and `computeNav` recomputes from restored state (no in-memory cache).
- `scoreFarmRun` computes opening holding and forced bases and terminal basis from the same state
  fold; identical states produce identical breakdowns, so replay cannot select a different basis.
- At year rollover, `lastPerennialHarvestYearIndex` on the field survives block removal/replant and
  prevents a second harvest/sale in the same year; `yieldHistory` stays ≤4.
- F1 is the only settlement-durability defect: a laundered lot is settled once, but for the wrong
  (inflated) value; F13 destroys a pledged lot without clearing the lien. Both are valuation/truth
  failures rather than double-posting failures.

Positive regression (P2): prune → thin → harvest → sell → remove yields exactly four ledger lines
(establish, prune, thin, sale; plus one removal salvage if positive) and one structure/basis release,
with final cash reconciling to `accountBalanceCents(ledger,'cash')`.
Negative regression (N7/N8): a repeated `sell_perennial_fruit` returns `NO_SUCH_LOT`; a repeated
`remove_perennial_block` returns `NO_PERENNIAL_BLOCK`; neither changes cash, NAV or postings. A
duplicated `process_harvest_lot` is refused with `ALREADY_GRADED`, so the laundering path itself
posts at most one premium per raw lot.
