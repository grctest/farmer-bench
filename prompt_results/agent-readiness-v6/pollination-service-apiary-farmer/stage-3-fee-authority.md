# Stage 3 - Fee authority

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | offer fee in `pollinationOffers` (`registry-apiary-contracts.ts:182-185`) | source-verified |
| Reachable | Pass | fee is computed, not accepted from args | source-verified |
| Executed | Pass | accept uses `offer.feeCentsPerHive` (`registry-apiary-contracts.ts:456`) | source-verified |
| Effective | Pass | `calibratedPollinationFeeCentsPerHive` is the catalog band midpoint (`calibrated-livestock.ts:420-426`); a seeded bid factor `0.9..1.1` modifies it (`registry-apiary-contracts.ts:178-185`) | source-verified |
| Observable/recoverable | Pass | fee and deposit exposed in `accept_contract` data (`529-535`) | source-verified |
| Settled/durable | Pass | deposit posted `cash`/`custom_work` (`490-509`) | source-verified |
| Repeatable | Pass | each offer carries its fee | source-verified |

## Trace

- **Tool/schema:** `accept_contract`.
- **Registration/availability:** `apiaryToolEntries`.
- **Handler:** `manageApiaryContracts`.
- **Engine mutation:** `feeDepositCents = round(feeCentsPerHive * colonies * POLLINATION_BOOKING_FEE_SHARE)` (`438-440`).
- **Scheduler/Night:** settlement computes delivery vs booking fee from the persisted contract fee (`bees.ts:1649-1717`).
- **Persisted state/invariants:** `contract.feeCentsPerHive`, `feePosted`, `feeDepositCents`.
- **Observation/alert:** data returns `feePosted`, `feeDepositCents`, `settlementDueDay`.
- **Ledger/NAV:** debit `cash` / credit `custom_work` (income) at accept (`490-509`).
- **Source symbols:** `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive`, `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`.
- **Evidence class:** source-verified.

Fully functional for price authority: no caller or channel argument can override the fee. The accounting of the deposit is the F100-03 defect tracked in stage 2/5.
