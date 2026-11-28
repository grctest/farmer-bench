# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Service/assist/neonatal costs reach cash | breeding/neonatal tools | live | ledger post once | Night | herd seam | n/a | dual-basis NAV | ledger.ts, scoring.ts#scoreFarmRun | source-verified |
| Surviving head, growth and sale receipts drive herd NAV | sale tools, growth | live | herd value + cash | Night | herd/cohort seams | n/a | NAV once | livestock-growth.ts, zone-observability.ts#livestockNavValueCents | source-verified |
| Year-boundary births and cohort consistency persist | full season | invariants validate | n/a | Night | herd seam | n/a | n/a | invariants-livestock.ts#assertLivestock | source-verified |
| Persona profitability under fixed seed | full season | no persona-pure A/B exists | n/a | n/a | n/a | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Breeding, assist and neonatal costs post through the ledger; surviving head count, growth and sale receipts feed herd NAV and forced-liquidation value, reconciled once by scoring. Herd/cohort seams survive ticks, phases and year boundaries under livestock invariants. No fixed-seed managed-versus-neglected A/B isolates reproductive outcome, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial; economic viability is **not verifiable**.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
