# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/21-coop-hedging-farmer.md`
- Ruleset: `realism_v1` (sole ruleset)
- Opening: canonical standard opening
- Horizon: 365 days
- Seed: fixed seed 1 designated; no run executed
- Runtime: **not re-probed**. Source-only audit with no dispatcher probe authorization. No full test suite, check chain or live model provider was run.

## Evidence classes

| Class | Use in this audit |
| --- | --- |
| `source-verified` | Every matrix row: read from current `src/farmbench` and `lat.md` in this workspace. |
| `committed-artifact` | Prior prompt notes in the prompt text (F21-01/02/03) used only as leads, then re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used to establish current status. |

## What was read

- `lat.md/` non-test sections relevant to the persona: `community-welfare`, `marketing-channels`, `enterprise-economics`, `events-markets`, `finance`, `finance-night`, `scoring`, `catalog-domains`, `state-model`, `state-seams`, `invariants`, `tool-catalog`, `tool-plumbing`, `tools`, `tool-domains`, `season-workflows`; plus `README.md`, `CHANGELOG.md` and `lat.md/lat.md`.
- Source: `engine/coop.ts`, `engine/coop-system.ts` (call/failure windows), `engine/finance/transfers-night.ts`, `engine/finance/lending-night.ts`, `engine/marketing-contracts.ts` (sign, HTA, settlement, shortfall, default), `engine/options.ts`, `engine/negotiation.ts`, `engine/reputation.ts`, `engine/market-system.ts` (futures settlement/margin), `engine/financial-lifecycle.ts`, `tools/registry/finance.ts` (co-op tools), `tools/registry/markets.ts` (contracts/futures), `tools/registry/advanced-systems.ts` (negotiation/options/roll/cancel/force-majeure), `tools/registry/community.ts`, `tools/registry/market-rhythm.ts`, `tools/registry/foundation.ts`, `engine/state/invariants.ts` (co-op), `engine/scoring.ts` (co-op NAV bucket).

## Verdict basis

- **Technical: Partially functional.** Every section-3 stage has a registered entry, a live handler, an engine mutation and (where applicable) a Night caller; two Low defects remain and no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed; persona profitability is neither claimed nor assumed.

## Limitations

- Static reading cannot prove a dispatcher path succeeds; only that the wiring exists and the guards are present.
- No state hashes, NAV figures or profit numbers are reported because none were produced.
- The two findings are source-derived defect hypotheses with exact locations; they were not reproduced at runtime.
