# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Rotation quality/yield reaches graded lots | planting, harvest, sale tools | live | quality + yield effects | scheduler/Night | lots, history | n/a | dual-basis NAV | crop-quality.ts, market-sale-paths.ts | source-verified |
| Work-order costs apply once | `createPlantingWorkOrder`, scheduler | live | costs posted once | scheduler | work-order state | n/a | ledger | scheduler/index.ts | source-verified |
| Four-season history and plans persist across years | full season | invariants validate | n/a | Night | plan/history seams | n/a | n/a | invariants-extra.ts#assertFarmPlanState, #assertTillageState | source-verified |
| Persona profitability under fixed seed | full season | no persona-pure A/B exists | n/a | n/a | n/a | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Rotation penalties reach graded lots through daily quality and biological yield; work-order costs post once and plans/histories survive year boundaries under plan/tillage invariants. The continuous-corn ceiling is not applied at harvest (R-02) and diversity has no dedicated settlement credit (R-03), so source support for the persona's economic edge is incomplete. No fixed-seed diverse-versus-tight A/B isolates rotation sequence, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial; economic viability is **not verifiable**.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
