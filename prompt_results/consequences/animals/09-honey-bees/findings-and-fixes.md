# Findings and fixes - honey bees

All findings **source-verified**; no runtime probe.

## Resolved since prior audit

- Mite damage gate is a single engine-owned constant shared by settlement and advisory:
  **resolved** (`bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`, used by `updateColony` and
  the apiary-quality warning).
- Colony id reuse after winter loss: **resolved** (`allocateColonyId` + persisted high-water).
- Contract reconciliation on colony loss: **resolved** (cancel, release seams, once-keyed deposit
  refund, `APIARY_CONTRACT_CANCELLED` notice).
- Hive sale gate parity: **still open** (BE-01).

## BE-01 (Medium) - Hive resale ignores buyer standing and honey withdrawal

- **Where**: `src/farmbench/engine/bees.ts#sellHiveColony` (and `#disposeColony`); public handler
  `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` (`sell_hive`).
- **Evidence**: the functions check only contract reservation, live population and distress. They
  never call `src/farmbench/engine/apiary-quality.ts#buyerChannelGate`, never read honey
  withdrawal, and never check a lien. `lat.md/livestock.md` states the hive is sold "with buyer
  standing and withdrawal gates", which the source does not implement.
- **Persisted before/after**: colony removed, `apiary` credited, cash debited - regardless of
  suspended buyer standing or an active treatment withdrawal.
- **Ledger/NAV effect**: a hive under withdrawal or a suspended buyer converts to cash.
- **Fix**: in `sellHiveColony`, resolve buyer standing and the active honey/mite withdrawal (same
  helpers as honey sale) and refuse with a coded result; add the lender lien guard used by other
  asset sales if the apiary is pledgeable.
- **Positive regression**: clean hive with good standing -> sale posts once.
  **Negative**: hive under mite withdrawal -> refused; suspended buyer -> refused or discounted; no
  cash posted.

## BE-02 (Low) - `disposeColony` credits the apiary account but reads cash balance

- **Where**: `src/farmbench/engine/bees.ts#disposeColony`.
- **Evidence**: it posts `losses` debit / `apiary` credit (no cash leg) yet recomputes
  `finance.cashCents` from the ledger; harmless but implies a cash movement that does not exist.
- **Fix**: recompute only the accounts actually posted (or drop the cash recompute).
- **Positive regression**: disposal write-off reduces apiary book value once.
