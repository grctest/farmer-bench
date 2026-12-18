# Gate 9 — Settled and durable (cherry)

Verdict: **Pass.** Each action posts at most one balanced ledger entry, and the block/lot/structure mutations survive snapshots, replay and year rollover by construction. Evidence: source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | all seven block tools |
| Registration/availability predicate | no gate; `M/A/E` |
| Handler | `perennialBlockToolEntries` |
| Engine mutation | `establishBlock`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock` |
| Scheduler/Night caller | none for postings; Night frost stamp posts nothing |
| Persisted state | ledger postings, `finance.cashCents`, block, structure, inventory, field stamps |
| Observation/alert | NAV and cash derive from the persisted ledger |
| Recovery action | paid actions above |
| Buyer/disposal gate | grade/lien guards |
| Ledger/NAV settlement | `postLedgerEntry` (balanced, monotonic `POST-` id) + `accountBalanceCents` (`ledger.ts`); `computeNav`/`forcedLiquidationNav` |
| Exact source symbol | `postLedgerEntry`, `accountBalanceCents`; `perennial-blocks.ts:467-499, 624-644, 1198-1225, 1286-1317, 1417-1450` |
| Evidence class | source-verified |

## Posting reconciliation

| Action | Debit | Credit | Cash derivation |
|---|---|---|---|
| Establish | `equipment` cost | `cash` cost | `accountBalanceCents(ledger,'cash')` (`:497`) |
| Prune / thin | `labor` cost | `cash` cost | same (`:640`) |
| Harvest | none | none | n/a |
| Sell | `cash` revenue | `crop_sales` revenue | same (`:1223`) |
| Dispose | `losses` 2,500 | `cash` 2,500 | same (`:1307`) |
| Remove | `cash` salvage | `equipment` salvage (skipped when 0) | same (`:1448`) |

Invariants that make this durable:

- `postLedgerEntry` rejects an unbalanced or closed-ledger posting, so a partial entry cannot commit.
- The harvest/sale/removal guards read persisted state (`lastPerennialHarvestYearIndex`, the real
  `yieldHistory` year, the lot id, the structure id), so a replay of the same call in the same year
  is refused before a second mutation.
- Inventory consumption is all-or-nothing for the fruit lot; the lot id is year-scoped
  (`FRUIT-<fieldId>-<year>`), so a carried-over year cannot collide.
- `assertStateInvariants` runs at the Night close/snapshot boundary and validates the block shape
  (`invariants-extra.ts:530-547`), ledger balance and cash equality.
- No cherry settlement writes a receivable, payable or scheduled item, so there is no second
  liability to duplicate.

## Residual observations

- The `equipment` account keeps the establishment debit after removal; removal credits only the worn
  salvage. That is a real book loss carried in the ledger, not a cash mint or double count (NAV reads
  the structure, not the equipment account).
- `harvestBlock` posts no harvest cost; owner hours are the only charge (`PERENNIAL_OWNER_HOURS`).
- The only durability gap is the unpersisted skipped-year marker (C5): it is absent, not duplicated.
