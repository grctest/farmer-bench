# Stage 7: profit and repeatability

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Non-blocking label cuts reach cash via violations | `spray_field` | `applySprayLabelChecks` records violations | priced spray standing / compliance | Night inspection | violation seam | warnings | ledger / NAV effect | recordViolation, scoreFarmRun | source-verified |
| PHI/REI handling changes harvest timing and stand | `spray_field`, harvest tools | REI stamp blocks entry; PHI blocks harvest booking | harvest gate + REI consequence | scheduler completion | `field.rei`, plant-back stamps | deadline alerts | graded lot value | checkStandardSprayBlocks, harvest.ts | source-verified |
| Second cycle / year boundary persists stamps | tool surface | persisted stamps read across ticks | n/a | Night passes | invariants validate stamps | n/a | n/a | assertStateInvariants, invariants-foundation.ts | source-verified |
| Persona profitability under fixed seed | full season | no persona-pure A/B exists | n/a | n/a | n/a | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

The label gate has live economic consequences: priced standing after complaints, compliance violations, REI/PHI booking blocks, and harvest-timing effects all reach cash and NAV through the normal ledger/scoring path. Stamps persist across ticks and year boundaries under the invariants hub. However, no fixed-seed, persona-pure run isolates label discipline from the scripted reference, and the committed reference reports seeds 1–3 unprofitable. Technical support and economic viability are reported separately: the gate is technically live, but persona profitability is **not verifiable** from a source-only audit.

## Stage findings

- No new finding: economic viability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact** (dated evidence, not proof of today's runtime). No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
