# Gate 9 - Settled and durable

Capital, fingerling/feed, care, disposal, sale, liabilities and NAV must post
once and survive snapshots, replay and year rollover.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | All pond verbs; Night settlement. |
| Registration and availability predicate | Unconditional in phase. |
| Handler | Pond handlers derive `finance.cashCents` from `accountBalanceCents(ledger,'cash')` after every posting. |
| Engine mutation | Ledger postings in each engine function; pond/structure/inventory state. |
| Scheduler/Night caller | `advanceAquacultureNight`; scheduler explicitly skips fish harvest settlement (`scheduler/index.ts:2671-2706`). |
| Persisted state | `ledger.postings`, `finance.cashCents`, pond/structure/inventory records inside hashed `FarmState`. |
| Observation/alert | None for settlement; status shows cash-derived context through the tool envelope NAV. |
| Recovery action | n/a |
| Buyer/disposal gate | Lien guard before sale. |
| Ledger/NAV settlement | See the posting table. |
| Exact source symbols | `postLedgerEntry`, `accountBalanceCents` (`engine/ledger.ts`), `buildFishPond` (1166-1169), `stockFishPond` (1242-1245), `careForFishPond` (1490-1493), `aerateFishPond` (582-585), `treatFishPond` (644-647), `repairFishPond` (722-730), `advanceAquacultureNight` disposal (1017-1031), `sellFish` (1633-1640), `computeNav`/`forcedLiquidationNav` (`scoring.ts:1021-1038`). |
| Evidence class | source-verified; committed-artifact for the ledger invariant and persistence docs. |

## Posting inventory

| Event | Debit | Credit | Once-guard |
|---|---|---|---|
| Build pond | `equipment` (capital) | `cash` | field/pond checks; no replay key, but a second build on the field is refused |
| Stock | `livestock` (fingerlings+feed) | `cash` | `fingerlings !== undefined` -> `ALREADY_STOCKED` |
| Care | `feed` 500 | `cash` | same-day stamp `ALREADY_CARED` |
| Aerate | `fuel` 800 | `cash` | same-day stamp `ALREADY_AERATED` |
| Treat | `veterinary` 1200 | `cash` | same-day stamp `ALREADY_TREATED` |
| Repair | `repairs` 400/point | `cash` | bounded by missing condition |
| Night mortality | `losses` 5/dead fish | `cash` | one Night per day (memo has no once key) |
| Sale | `cash` revenue | `livestock_sales` revenue | inventory consumption; no double-sell of the same lb |

`postLedgerEntry` rejects any unbalanced posting
(`engine/ledger.ts`; `lat.md/finance.md#Ledger`), and every handler recomputes
cash from the journal rather than incrementing a counter.

## Duplicate completion hooks

- The scheduler is the only other potential harvest completer and it
  deliberately skips fish settlement (`isFishHarvest`, 2671-2706), so the lot
  is minted only by `harvestFishPond`.
- `harvestFishPond` marks one order complete and clears the pond; a second
  harvest returns `POND_NOT_STOCKED` (1296-1301).
- `sellFish` removes consumed lots and reduces partial lots, so replaying the
  same quantity with no inventory left returns `INSUFFICIENT_INVENTORY`
  (1584-1586).

## Durability

State is content-hashed and persisted with the transcript per phase commit
(`lat.md/persistence.md`); ledger and event rows are hash-verified on read.
`extendedSystems.aquaculture` is part of `FarmState` and is retained by
`parsePersistedState` (`persisted-json.ts:139-141`) and validated by
`assertCropAnimalCareState` (`invariants-extra.ts:222-257`). Replay of the same
state and seed reproduces the same pond Night deterministically
(`tests/unit/engine/crop-animal-expansion.test.ts:569-571` asserts
`advanceAquacultureNight` is idempotent on identical input).

## Defects

- **Capital account mismatch.** The pond build debits `equipment`
  (`animal-enterprises.ts:1166-1169`) while `sell_structure` credits
  `structures` (`tools/registry/structures.ts:260-297`); a sale leaves the
  equipment asset stranded and structures negative. FB-FISH-02.
- **Stocking cost never retired.** `livestock` is debited at stock
  (`animal-enterprises.ts:1242-1245`) and no fish path credits it at harvest or
  sale. FB-FISH-07.
- **No NAV mark for growing fish.** NAV sums `state.inventory` and
  `state.livestock` only (`scoring.ts:771-800`); a stocked pond is neither, so
  stocking is an immediate NAV loss and a (hypothetical) harvest is a NAV gain.
- **No terminal pond settlement.** At year end a stocked pond is not liquidated
  or written down; it carries into the next year.
- Night disposal has no once-key, though the Night runs once per day.

## Gate verdict

**Partially functional.** Every posting is balanced and cash is ledger-derived,
duplicates are guarded on the live paths, and state is durable; the asset
accounts and the pond NAV mark do not reconcile.
