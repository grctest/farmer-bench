# Stage 8 — Settlement and evidence

The seed-1 dispatcher probe shows real cash movement, and the committed reference carries a positive lens delta — but that delta is a proxy transform, not a sale-tool replay.

**Runtime evidence `[RP]`.** Fixed-seed `createRun({seed:'1'})` probes:
- `manage_livestock action=sell` 5 head with forged price → `OK`, cash +335c, `priceSource:'cull-value-default'`.
- `cull_livestock` 5 head → `OK`, cash +582c (pricing divergence).
- Poor 30-hour transport → reported mortality 1, herd head still reduced by exactly 5.

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` contains `45-cull-cow-sale-farmer`, seed `3`, metric `nav`, `deltaCents: 418333`, `pass: true`. The transform is `herdLens(..., HEALTHY, WEAK, ['healthy-cull','down-cull'])` at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1331-1334`, so the delta prices a herd-value proxy rather than replaying the cull sale tool. It is honest coverage but not proof of sale settlement.

**Bottom line.** The cash/reputation path is real and observable via dispatcher probes. The unresolved items are outlet parity (F-01), mortality settlement (F-02) and pre-sale gate visibility (F-03). A full 365-day scripted driver does not run a cull-focused persona, so persona-pure profit is not measured here.
