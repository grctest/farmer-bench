# Verification and limits — collateral and lien release

## Checked

- `src/farmbench/engine/lender.ts` (covenants, thresholds, check day, guarantee fee, lien guard/status, pledge/payoff/release, rollover, covenant evaluation), `src/farmbench/engine/credit.ts` (marker helpers, standing factor), `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/finance-credit.ts` (pledge/release/payoff and aliases), `src/farmbench/tools/registry/finance.ts` (`get_lender_status`, what-if), `src/farmbench/tools/input-schema-fallbacks.ts`.
- Greps: `lienSaleGuard(` (17 non-test call sites outside the definition), `COVENANT_COLLATERAL_SALE_MARKER`, `collateral_sold_without_consent`.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes LIEN-01..LIEN-04 (cross-checked) |

## Confidence

High on LIEN-A (direct refusal-branch reads); high on LIEN-B (no clearing path in grep); low on economics.
