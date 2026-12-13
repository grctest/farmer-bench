# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## FSA-01 - Medium - The insolvency settlement is not agent-operable - OPEN

- **Where:** `src/farmbench/tools/registry/finance.ts:1654-1700`
  (`get_insolvency_status` is read-only, `advisoryOnly: true`);
  `src/farmbench/season/attempt.ts#terminalSettlementPosting:155-190` is the only
  effectful caller of `terminalSettlementPayout`.
- **What:** `insolvencyRecovery`, `liquidationPriority`, `debtDischarge` and
  `terminalSettlementPayout` are reachable only through a read tool or the
  harness at season end. An agent cannot choose to file, operate or recover
  through the public surface; it can only read the projection.
- **Fix:** expose a state-bound settlement action (e.g. a `file_insolvency`
  action on a finance tool) that runs the same `terminalSettlementPayout` once
  behind a persisted once-key and posts the same ledger entries the harness
  posts, or document explicitly that the strategy is read-only for agents.
  Exact symbols: `financeToolEntries`, `terminalSettlementPosting`.
- **Positive regression:** an insolvent farm can call the action once and the
  manifest/ledger records the same payout, discharge and remaining debt as the
  read projection; a second call returns `ALREADY_SETTLED`.
- **Negative regression:** a solvent farm gets a neutral refusal and no
  posting; reads still work after the freeze.

## FSA-02 - Medium - Liquidation priority is by asset type, not secured/FSA/unsecured claims

- **Where:** `src/farmbench/engine/fsa.ts#liquidationPriority:214-226`;
  `#insolvencyRecovery:270-280`; `src/farmbench/engine/scoring.ts#terminalSettlementPayout:1748-1766`.
- **What:** the documented strategy expects claim priority (secured, FSA, then
  unsecured) derived from state. The implementation sorts asset buckets (cash,
  equipment, land, livestock, inventory) and applies them against one aggregate
  debt. There is no claim record, no secured/unsecured split and no FSA claim
  class, so FSA payment priority cannot be observed or tested.
- **Fix:** build an ordered claim list from persisted obligations (secured
  loans, FSA receivable/claims, unsecured payables) and settle it with
  `debtDischarge`; keep `liquidationPriority` as the asset-sale order or rename
  it to `assetLiquidationPriority` to avoid a false claim-priority reading.
- **Positive regression:** with a secured loan, an FSA claim and an unsecured
  payable, the settlement pays in that order and reports per-class amounts.
- **Negative regression:** a farm with one unsecured debt gets the same total
  recovery as today.

## FSA-03 - Low - Discharge is never journalized

- **Where:** `src/farmbench/engine/fsa.ts#debtDischarge`;
  `src/farmbench/season/attempt.ts#terminalSettlementPosting:165-180`.
- **What:** the terminal posting records only the payout (cash/capital_gains).
  The discharged debt remains on the run ledger after the settlement, so the
  discharge exists only in the manifest computation.
- **Fix:** include the discharge entries in the terminal posting (debit the
  liability accounts, credit the corresponding equity/gain) so the journal
  reflects the discharge.
- **Positive regression:** after settlement the liability accounts total matches
  `remainingDebtCents` and the ledger still balances.
- **Negative regression:** a holding-basis attempt posts nothing (unchanged).

## Resolved / confirmed

- `fsaElectionDayFor` has live callers (`src/farmbench/engine/fsa.ts:89`;
  `src/farmbench/engine/programs.ts:1043`;
  `src/farmbench/tools/registry/programs.ts:1227`).
- `emergencyMicroDistressReason` has a live caller
  (`src/farmbench/tools/registry/finance.ts:554`).
- The asset-class liquidation order is documented behavior, not a defect.
