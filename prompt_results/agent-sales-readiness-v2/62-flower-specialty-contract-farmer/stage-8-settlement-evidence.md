# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Verdict: works for immediate cash and inventory debit, but the seasonal cadence and standing effects are absent.** The honest delivery posts a real ledger credit and consumes the bunch lot; no receivable, NAV or buyer-standing delta is produced, and the recurring contract cannot renew.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
PROBE_SEED=2 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seeds `1` and `2`; results were directionally identical.

Observed ledger and inventory deltas (seed 1; seed 2 matched):

| Case | Cash delta | Inventory | Receivable / NAV / standing |
|---|---|---|---|
| `A_honest` (100 bunches, 650c + 18c premium) | **+66,800c** | 100 -> 0 bunches; `settledLotIds: ['LOT-A']` | none |
| `B_no_contract_no_docs` (100 bunches, no contract/docs) | **+66,800c** | 100 -> 0 bunches | none |
| `F` late delivery day 250 vs day 200 due | **+6,680c** | 10 -> 0 bunches | none |
| `H` fully delivered 100 bunches in two calls | **-1,500c** shortfall overcharge | 100 total consumed | none |
| `J` missed slot at night | **-88,418c** (same as control) | unchanged | none |

Settlement writes only `cash` and `crop_sales` ledger lines (`postSpecialtySettlement`); it does not post a receivable, update NAV, change `counterpartyStanding`, or emit a settlement notice for florist contracts. `buyerStanding` is not touched anywhere in `markets-specialty.ts`.

## Season-length gap

The operational note for this audit capped tick loops to a small number of ticks. The probe moves the clock directly to day-level checkpoints rather than running all 1,460 ticks. The full 365-day timing/cashflow path (nightly market closes, recurring delivery cadence, and buyer standing across a full year) was therefore **not executed**; this is recorded as a verification blocker rather than a passing season result.

## Source inspected

- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
- `src/farmbench/tools/registry/markets-specialty.ts#postSpecialtySettlement`
- `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents`
- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
- `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract` (renewal path)

## Findings

- **F-01**: cash can land without a signed contract or documents.
- **F-04**: missed-slot cadence is not settled, so the fixed-seed season has no recurring production obligation.
- **F-09**: `sign_specialty_contract` rejects renewal after settlement (`alreadySigned: true`, same contract id, one contract in state), so a recurring florist programme has no second delivery cycle.
- **F-06**: no receipt/standing/contract-status readout is exposed after settlement.
