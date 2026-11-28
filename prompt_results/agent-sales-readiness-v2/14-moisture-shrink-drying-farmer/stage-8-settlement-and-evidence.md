# Stage 8 — Settlement and evidence

Design intent: a fixed-seed 365-day year must show moisture-driven value in cash/receivables/NAV.

Current source/artifact: `docs/reference/scripted-year-baseline.json` declares `days: 365`, `seeds: ["1","2","3"]` and a `lensCounterfactuals` row `{lens: "14-moisture-shrink-drying-farmer", seed: "3", metric: "cash", deltaCents: 33482, pass: true}`. `scripts/check-reference-year.ts` enforces published pass flags. Live settlement chain is `elevator.ts:185,227,604` → `buildSettlementTicket` (`:871`) → `markets.ts:838-910`.

Verdict: **value flow is real, not cosmetic.** Evidence is **committed-artifact** plus **source-verified**; no fresh `--seed 1` dispatcher probe was run in this re-audit and the published counterfactual uses seed 3. [committed-artifact + source-verified]
