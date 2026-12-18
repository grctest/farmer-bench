# Gate 9 — Settled and durable

**Verdict: PARTIAL (source-verified).** Ledger lines, lot removal, cash and NAV
post exactly once across duplicate calls and replay because each action has a
state guard. Snapshots and year rollover preserve those results. Two accounting
defects remain: the `equipment` balance stranded at removal (F10) and the
unregistered refusal codes that turn a clean rejection into a harness error
(F3), which taints attempt-level evidence rather than state.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `donate`/`process_value_added_batch` disposal paths |
| Registration/availability predicate | `M/A/E`; owner-hour gate precedes handler; one-shot guards live in the engine, not the dispatcher |
| Handler | engine helpers call `postLedgerEntry(state.ledger, clock, memo, entries)`; no `onceKey` is used, so idempotence relies on the state guards below |
| Engine mutation | balanced two-entry postings; `finance.cashCents` recomputed from `accountBalanceCents(ledger,'cash')` |
| Scheduler/Night caller | `structuresWearNight` changes resale but posts no ledger; `winterInjuryStampedField` posts no ledger |
| Persisted state | append-only `ledger.postings`, inventory, structures, fields, cash |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`, `get_perennial_status`, observation postings |
| Recovery action | n/a (settlement is terminal per action) |
| Buyer/disposal gate | `lienSaleGuard`, grade and instant-basis gates before any cash posting |
| Ledger/NAV settlement | see table below |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#applyBlockWork`, `#harvestBlock`, `#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#removeBlock`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#structureNavBasisCents`, `#collectRawSums`; `src/farmbench/runner/dispatcher.ts#invokeTool` (~1575). |
| Evidence class | source-verified. |

## Settlement table (one posting per action)

| Action | Ledger | State guard against duplicate | Cash/NAV |
|---|---|---|---|
| Establish | debit `equipment` / credit `cash`, `round(acres × 600,000 × costFactor)` | `field.perennialBlock !== undefined` → `PRECONDITION_FAILED`; also same-year harvest/removal guard | cash −cost; structure +resale in NAV |
| Prune | debit `labor` / credit `cash`, `round(acres × 12,000)` | `lastPruneSeasonStartYear === pruneSeason` → `PRECONDITION_FAILED` | cash −cost; factor effect at next harvest |
| Thin | debit `labor` / credit `cash`, `round(acres × 18,000)` | `lastThinYearIndex === yearIndex` → `PRECONDITION_FAILED` | cash −cost; load effect at next harvest |
| Harvest | **no ledger** | field-level `lastPerennialHarvestYearIndex === year` → `ALREADY_HARVESTED`; duplicate lot id → `DUPLICATE_LOT` (registry maps to `PRECONDITION_FAILED` with `reason`) | inventory +lot (refused grades inflate NAV — F2) |
| Sell | debit `cash` / credit `crop_sales`, `lot.valueCents` | lot consumed by `consumeInventoryQuantity`; second call `NO_SUCH_LOT` | cash +book value; inventory −lot |
| Dispose | debit `losses` / credit `cash`, 2,500¢ | lot consumed; second call `NO_SUCH_LOT` | cash −2,500; inventory −lot |
| Remove | debit `cash` / credit `equipment`, salvage (only when >0) | block removed → `NO_PERENNIAL_BLOCK`; missing structure → `UNKNOWN_STRUCTURE` | cash +salvage; structure released; `fieldHistory` row kept |

`postLedgerEntry` additionally throws on unbalanced entries and on postings at a
closed tick; a replay at the same `onceKey` would be a no-op, but these callers do
not use `onceKey`, so the state guards are the sole idempotence authority.

## Stranded establishment balance (F10)

`establishBlock` debits `equipment` for a NAV-bearing **structure**. `removeBlock`
credits `equipment` only by `carriedSalvageCents = structure.resaleValueCents`
(zero when a same-year harvest nullifies salvage). The residual
`navBasisCents − salvageValueCents` is reported in `data.removalHaircutCents` but
is **not posted** as a disposal loss. The `equipment` ledger account therefore
keeps a balance for a structure that no longer exists, while the benchmark NAV
(state-based) is correct because scoring prices the structure bucket, not the
ledger account. Balance-sheet assets and equity remain overstated.

## Boundary classification (F3)

A `QUALITY_REFUSED` / `INSTANT_SALE_ONLY` / `FLOWER_BUNCH_ONLY` result passes
through `dispatcher.ts#envelope → requireToolResultCode(canonical)`; the literal
is absent from `tool-codes.ts`, so the call is classified `HARNESS_ERROR` and
retained in `session.harnessErrors`. State is unchanged, but the attempt's
rankability evidence is tainted by a programming-fault label for a normal
domain refusal.

## Paired regressions

- **Positive:** sell a sound lot twice → first call posts one cash/crop_sales
  pair and removes the lot, second returns `NO_SUCH_LOT` with no new ledger row;
  remove twice → second `NO_PERENNIAL_BLOCK`; after day-365 rollover the posting
  count and NAV components are unchanged.
- **Negative:** after the F10 fix, removal posts `navBasis − salvage` to a
  disposal-loss account so the `equipment`/`structures` balance for
  `PERENNIAL-<fieldId>` is zero; after the F3 fix, a refused sale returns a
  registered domain code with no harness error.
