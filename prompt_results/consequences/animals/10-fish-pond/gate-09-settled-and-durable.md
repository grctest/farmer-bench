# Gate 9 — Settled and durable

**Verdict: partially functional.** Every fish action posts integer cents through the shared ledger and survives snapshots; one accounting mismatch (equipment vs structures), a non-idempotent Night disposal, and the structure-sale bypass remain.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | all fish tools + Night system |
| Registration and availability predicate | `TOOL_REGISTRY` |
| Handler | `crop-animal-expansion.ts` |
| Engine mutation | `postLedgerEntry` in build/stock/care/aerate/treat/repair/disposal/sale |
| Scheduler/Night caller | `systems.ts#createAquacultureSystem` |
| Persisted state | `ledger`, `finance.cashCents`, `inventory`, `ponds[]`, `structures[]` |
| Observation/alert | ledger-derived cash in `finance`; notices |
| Recovery action | repair/aerate/treat/care; sell |
| Buyer/disposal gate | sale + disposal |
| Ledger/NAV settlement | details below |
| Exact source symbol | `animal-enterprises.ts`; `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` |
| Evidence class | `source-verified` |

## Ledger postings (source-verified, exact)

| Event | Debit | Credit | Amount |
|---|---|---|---|
| build pond | `equipment` (F-03; should be `structures`) | `cash` | `round(acres * 400,000)` |
| stock | `livestock` | `cash` | `fingerlings * (200 + 100)` |
| care | `feed` | `cash` | `round(500 * (over?1.5 : under?0.75 : 1))` |
| aerate | `fuel` | `cash` | 800 |
| treat | `veterinary` | `cash` | 1,200 |
| repair | `repairs` | `cash` | `restore * pondRepairCentsPerPoint` |
| Night mortality | `losses` | `cash` | `deaths * 5` |
| sale | `cash` | `livestock_sales` | realized revenue |

## NAV treatment

- `computeNav` prices `inventory` at `lot.valueCents`, `structures` at `fullResaleValueCents`, and applies `pondStructureConditionCents` (`resale - full`) through `environmentalQualityBreakdown`.
- The `livestock` ledger account is **not** part of NAV's `livestock` bucket (`scoring.ts` sums `state.livestock[].valueCents`, not the account); stocking therefore lowers cash without adding a NAV asset until harvest.
- Harvest mints a lot at `valueCents`; NAV rises by the lot value; sale converts the lot to cash (NAV neutral aside from realized price).
- Structure wear (F-02) drives `environmentalQuality` down by up to the full pond basis.
- `sell_structure` credits `structures` with `bookValueCents = min(costBasisCents ?? 0, structures balance) = 0` (no `costBasisCents` stamped) and books full proceeds as gain (F-03).

## Idempotency / replay

- Same-day care/aerate/treat are guarded (`ALREADY_CARED`/`ALREADY_AERATED`/`ALREADY_TREATED`).
- Same-day repair is not guarded but is priced per restored point (no duplicate value).
- `harvestFishPond` requires an active order and a stocked pond; a second call finds `POND_NOT_STOCKED`.
- `sellFish` is not once-keyed in the engine; the dispatcher's idempotency key is the replay guard for identical calls.
- **Night disposal posts once per Night call with no once-key** - replaying the same Night would post again.
- `sell_structure` on a stocked pond posts structure proceeds with no fish disposal entry (F-01).

## Durability

Ponds, structures, inventory and ledger are plain `FarmState` fields; snapshots/JSON round-trips preserve them; no year-end pass resets them.
