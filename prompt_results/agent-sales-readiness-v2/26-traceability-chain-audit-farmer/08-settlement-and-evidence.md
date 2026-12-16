# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** The mechanic is reachable: duties can be completed and audited within a season, and the report feeds real gates (`community.ts:382`), verification telemetry (`verification.ts:855`) and conduct scoring (`conduct.ts:352`).
- **source-verified** The value lands as *avoided rejection* (honey/finished-good neighbour sales, livestock product sales, processing) rather than as a price premium; an accepted sale then posts ordinary cash.
- **committed-artifact** `lat.md/compliance-trade.md#Chain audit and verification` documents the lifecycle-chain audit as an evidence system with `chainAuditReport`/`recordChainAudit` and the standing-neutral verification rule; `lat.md/finance.md:89` lists verification settlement dedupe.

## What is missing for an evidence claim

- **source-verified** No chain-audit value reaches buyer standing or price. The mechanic is a gate and a telemetry input, not a priced premium.
- **source-verified** No runtime probe was run in this session, so end-to-end cash is established by source tracing only.

Verdict: functional but narrow; not cosmetic at the neighbour/honey outlet, cosmetic at commodity outlets.
