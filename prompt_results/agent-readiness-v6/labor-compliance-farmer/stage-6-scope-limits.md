# Stage 6: Scope limits — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — the full-working-age assumption is explicit; no child-labour duty exists or is hidden.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Full working age assumption | tool description `compliance.ts:816` ("Everyone is assumed of full working age, so there are no child-labour filings") | source-verified | pass |
| No hidden child-labour requirement | symbol search for `child_labour`/`childLabour` across `src/farmbench` returned no matches | source-verified | pass |
| Minimum-wage/guest-worker still visible | `LABOUR_FILING_REQUIREMENTS` `labour-compliance.ts:51-73`, status `compliance.ts:879` | source-verified | pass |
| No caller-created age exemption | filing tool validates against published ids only `compliance.ts:820-822` | source-verified | pass |
