# Gate 7 — Recoverable at real cost (sugar beet)

Verdict: **supported** with a provenance caveat.

## Trace tuple

- Public action: `protect_clamp` (manage_storage), sort, feed diversion, till.
- Handler: `tools/registry/storage.ts#protectClampPaid` (`:283-345`),
  `crop-quality.ts#protectClampLot` (`:2508-2530`).
- Engine mutation: storability +0.1 capped 0.95, `clampCondition = 'protected'`; one `storage`
  ledger debit of 1,200¢ and a cash credit; a second call returns `PRECONDITION_FAILED`.
- Bounded once-only: yes (idempotent guard).
- Residual damage: `storageLossPct`, sugar content and tare already decayed are not restored;
  only future monthly loss improves.
- Observation: storage status names the tool.
- Buyer/disposal: sorted/cull lots settle through the same grade truth.
- Ledger/NAV: cost posts once; no value mint.
- Exact symbols: `protectClampPaid`, `protectClampLot`.
- Evidence class: **source-verified**.

## Provenance caveat

`store_root_crop` already defaults `clampCondition` to `protected` for free
(`storage.ts:2841-2847`), so the paid action's unique benefit is the +0.1 storability, not the
protection label. The "paid protection changes outcome once" claim is therefore only partly true:
protection itself is free; the paid step is an incremental storability purchase. See SB-2.
No runtime re-probe.
