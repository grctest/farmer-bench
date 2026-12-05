# Sprayer-hygiene farmer — FarmBench audit (prompts/36)

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | Partially functional (label gates, cleanout, drift/inspection live; hygiene coverage claims compromised) |
| Economic viability | **Not verifiable** — no re-probed 365-day persona run |
| Seed / rulesetId / opening scenario | Not re-probed (no runtime executed under hard constraints) |
| Horizon | 365 days |
| Method | Manual trace: TOOL_REGISTRY → schemas → availableToolsForState → validate/normalize → invokeTool → spray work-order gate → scheduler/completion → Night (inspection, lifecycle) → observation → ledger/NAV → invariants. No shell/tests/provider. Writes only under this folder. |

## Summary

The spray path is live end-to-end (booking label gates with a blocking taxonomy, inventory reservation check, scheduler completion consuming inventory, efficacy/resistance/carryover settlement, drift complaints, Night inspection lottery). The hygiene-specific promises are compromised in current source: pollinator notices accept invented/empty apiary ids and coverage ignores apiary identity entirely (L36-H1, ex-H-36-1 re-derived); stored-pesticide records charge full catalog price yet are never consumed by spraying and can only degrade efficacy if recorded (L36-H2, ex-H-36-2 re-derived); the severe-residue sale refusal has no live caller (L36-H3); hard label gates (PHI/REI/plant-back/buffer) are caller-forgeable via legal-context overrides (L36-H4); and the changeover gate checks only a caller-named machine, never the machine actually bound at activation (L36-M1). Per-machine contamination (ex-M-36-3) is now written on the override path and consumed, but with timing/fallback defects (L36-M5). Schema-alias items flagged historical L-36-5/L-36-7 are fixed per prompt notes and are **not** re-reported.

## Stages

| # | Stage | Verdict |
|---|---|---|
| 1 | [1-orientation.md](1-orientation.md) | Partially functional |
| 2 | [2-registration-and-loads.md](2-registration-and-loads.md) | Partially functional |
| 3 | [3-changeover.md](3-changeover.md) | Partially functional |
| 4 | [4-rinsate.md](4-rinsate.md) | Partially functional |
| 5 | [5-pollinators-and-storage.md](5-pollinators-and-storage.md) | Partially functional (coverage integrity fails) |
| 6 | [6-label-gates.md](6-label-gates.md) | Partially functional |
| 7 | [7-standing.md](7-standing.md) | Partially functional |
| 8 | [8-profit.md](8-profit.md) | Not verifiable (economic) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md). Evidence classes: source-verified / historical / committed-artifact / runtime-probed (none).
