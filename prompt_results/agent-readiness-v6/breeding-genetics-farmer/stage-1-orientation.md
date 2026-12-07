# Stage 1 — Orientation

Goal: `get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`; verify EPDs,
pedigree depth, selection goals, inbreeding, replacement pressure, breeding state,
protocol/transfer records and paging.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `getGeneticsStatus` in `registry-livestock-depth.ts`; `get_advanced_reproduction_status` in `advancedReproductionToolEntries` |
| Reachable | Pass | phase `*`; livestock domain |
| Executed | Pass (source) | reads project the genetics ledger and advanced-reproduction seam |
| Effective | Pass (source) | replacement-rate override validated 0..1 (`lat.md/livestock-systems.md#Genetics and breeding`) |
| Observable | Pass | EPDs, pedigree, inbreeding, protocol state |
| Settled/durable | N/A | read-only |
| Repeatable | Pass | pure reads |

## Trace

- **Tool/schema:** `get_genetics` (optional replacement-rate assumptions, cursor/limit),
  `get_herd_status`, `get_advanced_reproduction_status`.
- **Registration:** `advancedSystemsToolEntries` and the livestock-depth registry.
- **Handler:** `getGeneticsStatus`, `manageLivestockDepth`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none for reads.
- **Persisted state/invariants:** `state.genetics.records`, `herd.advancedReproduction`.
- **Observation/alert:** `advancedReproductionAlerts` feeds `observe-views.ts:3407`.
- **Ledger/NAV:** none.
- **Source symbols:** `getGeneticsStatus`, `advancedReproductionAlerts`,
  `replacementPressureView`.
- **Evidence class:** source-verified.

Verdict: **fully functional (source)** for reads. Runtime: not re-probed.
