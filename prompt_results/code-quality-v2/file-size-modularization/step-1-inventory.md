# Step 1 — Inventory at/above the 1,500-line target

`scripts/check-file-length.ts:19` sets `MAX_LINES = 1500`; `:23-32` now includes `prompt_results/` in `AUDIT_OUTPUT_PREFIXES`; `:41-66` counts tracked text files with the editor convention (trailing newline not counted). A faithful reimplementation over 10,924 tracked files finds **330 oversized files**, all baselined, with **12 violations** where a file grew past its baseline. [runtime-probed (reimplementation)]

| File | Current | Baseline |
|---|---|---|
| `engine/observe-views.ts` | 3521 | 3467 |
| `tools/registry/machinery.ts` | 3164 | 3119 |
| `engine/observe.ts` | 2874 | 2805 |
| `tools/registry/finance.ts` | 2391 | 2378 |
| `engine/observe-alerts.ts` | 2383 | 2377 |
| `tools/registry/observability.ts` | 2618 | 2589 |
| `runner/dispatcher.ts` | 1741 | 1697 |
| `engine/machinery-system.ts` | 1880 | 1839 |
| `engine/state/invariants.ts` | 1552 | 1537 |
| `validity/calibration.ts` | 1599 | 1590 |
| `engine/crop-quality.ts` | 1889 | 1888 |
| `tools/registry-work-order-planting.ts` | 1593 | 1591 |

## Previously reported, now fixed

- **G-01 (audit evidence counted as source)** — `scripts/check-file-length.ts:24` now lists `prompt_results/`; the two oversized `prompt_results/agent-extra-readiness/.../evidence/probe-seed1.*` files are excluded. Does not reproduce. [source-verified]
- **G-02 (two source files 1 line past baseline)** — the specific 2375>2374 / 3467>3466 pair was rebaselined (now 2377 / 3467) and has since grown again; re-framed as 12 stale baselines. [source-verified / committed-artifact]

Largest source module remains `engine/observe-views.ts` (3521). [runtime-probed]
