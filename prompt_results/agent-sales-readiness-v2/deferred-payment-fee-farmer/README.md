# Deferred-payment-fee farmer

Narrow sales lens: the published deferred-payment storage-fee schedule is charged once
from state, cannot be waived by the caller, and lands in cash beside any buyer-default
haircut.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe, harness run, test
suite or live model provider was used. Every claim is **source-verified**; runtime
behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the deferred-pay contract is real: signing persists a contract
  with a payment year/day, delivery books the crop sale into `receivables`, and the
  Evening market tick pays the receivable into cash once and closes it. Delivery and
  collection share one persisted contract record.
- **Economic result:** delayed settlement has no price. `deferredPayStorageFeeCents` has
  no caller anywhere in `src/`, so the published storage fee is never charged, never
  disclosed in settlement, and cannot be waived because it does not exist. The
  buyer-default haircut is also unreachable: no production workflow writes the
  `buyer_default:<contractId>` marker (the `lat.md` doc admits this). The deferred
  payment is plain spot, paid up to a year later.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-fee-authority.md](stage-2-fee-authority.md) | Fee authority |
| [stage-3-receivable-recognition.md](stage-3-receivable-recognition.md) | Receivable recognition |
| [stage-4-default.md](stage-4-default.md) | Default |
| [stage-5-collection.md](stage-5-collection.md) | Collection |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/marketing-channels.md#Forward contracts and collections`
- `lat.md/enterprise-economics.md#Chains and sale paths`
- `lat.md/finance-night.md`
- `lat.md/finance.md#Ledger`
- `lat.md/scoring.md`

## Finding counts

Critical 0 · High 2 · Medium 3 · Low 2

Central symbols: `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents`,
`src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT`,
`#settleDueForwardContracts`.
