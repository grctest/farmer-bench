# Gate 7 — Recoverable at real cost (potato)

Verdict: **supported** for clamp protection, sorting, feed diversion and plow; **partial** for
re-cure.

## Trace tuple

- Public action: `manage_storage` protect_clamp, dry/aerate; re-dig; sort; divert to feed; till.
- Handler: `tools/registry/storage.ts#protectClampPaid` (`PROTECT_CLAMP_COST_CENTS = 1,200`),
  `crop-quality.ts#protectClampLot`, `#advanceStoredCropQuality`, plow via
  `crop-operations.ts#applyFieldOperationCompletion`.
- Engine mutation: storability +0.1 capped 0.95, `clampCondition = 'protected'`, paid once
  (`PRECONDITION_FAILED` on a second call); monthly loss falls; `storageLossPct` never falls.
- Residual damage: rot already accrued and grade already dropped are not reversed; `storageLossPct`
  is monotone.
- Bounded once-only: the protect action is idempotent and ledger-posts one `storage` debit.
- Observation: storage status names the enabling tool.
- Buyer/disposal: cull/feed diversion goes through the ordinary sale/refusal truth.
- Ledger/NAV: 1,200¢ cash out; no value mint.
- Exact symbols: `protectClampPaid`, `protectClampLot`.
- Evidence class: **source-verified**.

## Caveats

- There is no separate paid re-cure action for potato; cure is derived at harvest from soil
  temperature/delay/blight. "Re-cure" is therefore not reachable as a distinct tool action.
- Protection improves future decay only; it does not restore the premium.
- No runtime re-probe.
