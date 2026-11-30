# Stage 9 — Operating cost and labour

**Stage verdict:** Not wired
**Findings:** F-C4
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Cost aggregator | `flower-enterprise.ts#coolerCostCents 50-54` | source-verified |
| No posting caller | `grep: no `Flower cooler` ledger posting outside builder` | source-verified |

## Complete trace

- **Exposed:** budget view only
- **Reachable:** n/a
- **Executed:** no energy/labour ledger caller
- **Effective:** no recurring cost
- **Observable:** budget reports posted costs only
- **Settled:** n/a
- **Repeatable:** n/a

## Fix / next step

Post energy/handling cost from persisted setpoints on live ticks with a unique memo.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Not functional — F-C4 no recurring energy/handling cost poster**. Current authority/authorities: `flower-enterprise.ts#coolerCostCents (no recurring poster)`. No dispatcher probe, live provider, `bun test` or full suite was run.
