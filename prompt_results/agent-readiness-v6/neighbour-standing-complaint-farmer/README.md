# Neighbour-standing complaint farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: farm beside sensitive
neighbours, manage spray drift and complaints, community standing, a donation
outlet and shared-equipment access. Runtime behavior was **not re-probed**; every
claim is **source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-112` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Opening scenario: standard opening farm
- Horizon: 365 days / four phases per day

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-risk.md](01-risk.md) | Risk | Fully functional |
| [02-complaint.md](02-complaint.md) | Complaint | Partially functional |
| [03-sale-block.md](03-sale-block.md) | Sale block | Fully functional |
| [04-donation.md](04-donation.md) | Donation | Partially functional |
| [05-recovery.md](05-recovery.md) | Recovery | Partially functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | F112-01 (Medium); F112-02, F112-03 (Low) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Overall verdict

**Partially functional.** Drift risk, the sale block and the donation receipt
chain are live and state-derived. The complaint record is a counter plus a
notice rather than a durable per-complaint entity, the response path trusts a
caller-chosen complaint kind for its restoration amount, and the risk readout
does not price an adequate spray buffer.

## Prior finding (NSC-01)

The prompt records NSC-01 open: `deliver_to_coop` called `neighbourSaleBlock`
without the persisted lot. Current source at
`src/farmbench/tools/registry/community.ts:583-588` passes
`lot.productId, lot, context?.seed`, so the reported defect no longer
reproduces. It is recorded as resolved, not re-reported.
