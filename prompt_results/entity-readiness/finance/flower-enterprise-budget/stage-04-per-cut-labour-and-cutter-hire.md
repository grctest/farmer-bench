# Stage 04 — Per-cut labour and cutter hire

Verify each cut books crew hours and machine hire once into the enterprise ledger. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Labour | labor-system.ts `dailyLaborCycle`, labor.ts `settleWorkerPay`/`ownerLaborCostCents` | source-verified | live generic |
| Hire | equipment-acquisition.ts `leaseMachineCostCents` | source-verified | live |
| Cut link | no cut-keyed hours/hire accumulator in flower-contract.ts | source-verified | absent |
| Work order | cut consumes no attributed labour/hire cost | source-verified | FBE-04 |

## End-to-end trace

- **Exposed**: scheduler/work-order and labour tools
- **Reachable**: work order must bind resources
- **Executed**: labour/hire costs post generically
- **Effective**: cannot attribute to a cut for margin
- **Observable**: hours visible but not by cut
- **Settled / durable**: ledger posts once
- **Repeatable**: unbound work order posts no cost

## Verdict

Partially functional — the mechanic is live but not cut-attributed. Finding: FBE-04 (Medium).
