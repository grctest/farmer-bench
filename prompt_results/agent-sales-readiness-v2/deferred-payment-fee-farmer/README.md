# Deferred-payment-fee farmer

Narrow sales lens: the published deferred-payment storage-fee schedule should be charged once
from state, cannot be waived by the caller, and lands in cash beside any buyer-default haircut.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Nothing was run; claims are
**source-verified** unless labelled otherwise. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** a deferred-pay contract is exposed and reachable, delivery books the
  proceeds to `receivables`, and the due date moves the receivable to `cash` exactly once. But
  `deferredPayStorageFeeCents` has **no caller anywhere in `src/`**, so the fee schedule is a
  published calculator with no live path. The buyer-default haircut path is also unreachable
  because no public workflow writes the `buyer_default:` marker.
- **Economic result:** delayed settlement is free. The agent receives the full receivable with no
  storage/service charge, so the "price of waiting" is zero; the default haircut can only fire
  from pre-seeded state.

## Enhancement pass

- **Original verdict -> enhanced verdict: Partially functional -> Partially functional.**
- Re-verified against current source (no probe): 5 confirmed, 0 corrected, 0 invalidated,
  1 new (NEW-01, High: moisture-spec deliveries violate the forward-contract invariant).
- The fee helper is still uncalled and the buyer-default marker still has no writer; the
  collection-delay branch is still dead at a 0 recovery rate.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-fee-authority.md](stage-2-fee-authority.md) | Fee authority |
| [stage-3-receivable-recognition.md](stage-3-receivable-recognition.md) | Receivable recognition |
| [stage-4-default.md](stage-4-default.md) | Default |
| [stage-5-collection.md](stage-5-collection.md) | Collection |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence and limits |

## Design references

- `lat.md/marketing-channels.md#Forward contracts and collections`
- `lat.md/enterprise-economics.md#Chains and sale paths`
- `lat.md/finance-night.md`
- `lat.md/finance.md#Ledger`
- `lat.md/scoring.md`

## Finding counts

Critical 0 · High 2 · Medium 2 · Low 1 (original) -> Critical 0 · High 3 · Medium 2 · Low 1 (enhanced, +NEW-01).
