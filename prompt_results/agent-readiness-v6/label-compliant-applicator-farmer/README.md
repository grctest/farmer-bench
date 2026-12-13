# Label-compliant applicator farmer - agent-readiness audit

Persona: a label lawyer whose edge is legality - rate, crop, stage, buffer, drift, pollinator, re-entry and resistance checked before any application leaves the tank.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, opening fleet, layer herd `H-001`, 40-acre starting lease).
- Seed: none fixed - no runtime probe was run. Claims are **source-verified** unless marked; runtime **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: the label table, the pure checker, the whole-field and zoned gates, REI activation, PHI harvest pricing, drift complaints, resistance and settlement are all wired. But the buffer gate can be switched off by a caller-supplied `bufferM` (LA-1), the effective policy is strict-by-default while the published policy says otherwise (LA-2), per-zone stage checks use the field stage (LA-3), and the annual-rate cap can be beaten by booking two orders before either completes (LA-4).
- Economic viability: **not established** - no fixed-seed 365-day run. Source arithmetic: label cuts are mostly priced or refused without a direct cash fine at booking; the persona's edge is avoiding the priced consequences (sample-grade harvest, drift standing, resistance), which a run must measure.

## Document index

| Document | Stage |
| --- | --- |
| `01-orientation.md` | 1 Orientation |
| `02-label-table.md` | 2 Label table |
| `03-gate-checks.md` | 3 Gate checks |
| `04-zone-blocks.md` | 4 Zone blocks |
| `05-rejection-taxonomy.md` | 5 Rejection taxonomy |
| `06-consequences.md` | 6 Consequences |
| `07-profit-and-repeatability.md` | 7 Profit and repeatability |
| `findings-and-fixes.md` | all |
| `verification.md` | all |

## Re-audit guard

- L-01 (High, prior: strict policy not derived) - **confirmed resolved at current source**: `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy` reads `legal.labelPolicy`, then `runConfig.labelPolicy`, and ORs a per-call `strict` flag. New observation: with nothing configured it returns **true**, so standard runs are strict by default - the opposite of the documented opt-in (LA-2).
- L-02 (High, prior: numeric caller values override state-derived `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`) - **partially reproduced**: `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` now prefers the derived value for those four and uses the caller value only as a fallback. However `bufferM` is still caller-only with no engine floor, and the `spray_field` provider schema admits it (LA-1).
