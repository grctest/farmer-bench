# Verification and limits — operating line

## What was checked

- Read `src/farmbench/engine/finance.ts`, `credit.ts`, `lender.ts`, `finance/lending-night.ts`, `tools/registry/finance.ts` (borrow/repay/emergency/status entries), `tools/registry/finance-credit.ts` (request_credit wrapper, pledge/release/payoff entries), plus `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/land-water.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.
- Greps: `lienSaleGuard(` (17 non-test call sites outside the definition), `COVENANT_NEW_DEBT_MARKER`, `new_debt_without_consent`, `syncDebt(`, `debtCents` in `scoring.ts`.
- No source, tests, catalogs, configuration or `lat.md/` files were modified. Only files under `prompt_results/entity-readiness/finance/operating-line/` were written.

## What was not run

- No `bun test`, no full check chain, no model provider, no dispatcher probe. There was no explicit operator authorization for a probe, so every runtime claim is marked **not re-probed**.
- Persona record if a probe is later authorized: seed `1`, default ruleset, standard opening scenario with an operating line, horizon 365 days.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | Registry entries, engine formulas, constants, call sites, invariants |
| committed-artifact | none |
| runtime-probed | none |
| historical | none (prior audit IDs were not used to establish status) |

## Confidence

- High confidence in the structural findings (OL-A, OL-C, OL-D, OL-E, OL-F): each is a direct read of current symbols.
- Low confidence in economic viability: source arithmetic cannot establish profitability, and no fixed-seed run evidence exists here.
- OL-B is a design nuance, not proven harmful.
