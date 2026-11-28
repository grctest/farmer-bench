# Multi-enterprise pivot farmer — audit index

**Verdict: PARTIAL.** A seeded pivot through concrete tools genuinely grows active domains,
holds the tick-system set fixed structurally, and re-baselines the whole-farm plan. Three
coverage gaps remain: `buy_land` cannot grow `activeDomains`, the capability map has no
`bees`/`farm` row, and set-equality is skipped when a caller passes explicit systems.

Scope: concrete-tool pivots (livestock, bees, machinery, land), active-domain growth,
system-set invariance, plan re-baselining. Home life/succession and unrelated tech trees
out of scope.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` dispatcher probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Works |
| 2 Plan baseline | `02-plan-baseline.md` | Works |
| 3 Pivot via real tools | `03-pivot-via-real-tools.md` | Partial (land) |
| 4 Domain growth | `04-domain-growth.md` | Partial (bees row) |
| 5 System-set invariance | `05-system-set-invariance.md` | Partial (explicit systems) |
| 6 State validity | `06-state-validity.md` | Works |
| 7 Re-baselining | `07-re-baselining.md` | Works |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Partial |

Ranked findings and exact fixes: `findings-and-fixes.md`.
