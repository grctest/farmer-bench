# Stage 5 — Profit

Does a fixed-seed wet spell show a real work-window and yield cost versus an
open outlet?

## Evidence matrix

| Capability | Status | Source | Evidence class |
| --- | --- | --- | --- |
| Drainage reaches work windows | Yes | `agronomy.ts:1412-1416`; `work-windows.ts` | source-verified |
| Drainage reaches yield stress | Yes (waterlogging relief) | `tile-drainage.ts:293-330` → `agronomy.ts` waterlogging factor | source-verified |
| Drainage reaches NAV | Indirect via yield/value and costs | `scoring.ts#computeNav` | source-verified |
| Fixed-seed open-vs-retained counterfactual | Not found | repo-wide | source-verified (absence) |
| Runtime-probed comparison | Not run | fixed setup | not re-probed |

## Per-stage trace

- **Tool/schema:** `sell_*`, work scheduling.
- **Registration/availability:** market/work tools.
- **Handler:** yield stress + work windows.
- **Engine mutation:** soil water, trafficable, stand stress.
- **Scheduler/Night caller:** agronomy and market Night.
- **Persisted state/invariants:** soil water bounded.
- **Observation/alert:** field view.
- **Ledger/NAV:** yield × price → NAV.
- **Source symbol:** `computeNav` (`src/farmbench/engine/scoring.ts`).
- **Evidence class:** source-verified path; economics not re-probed.

## Assessment

The causal path exists, but the size of the work-window/yield cost of retention
versus an open outlet cannot be shown without running paired seasons. Verdict:
not verifiable. FB-CD-02.
