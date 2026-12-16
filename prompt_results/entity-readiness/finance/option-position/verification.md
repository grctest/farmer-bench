# Verification and limits — option position

## Checked

- `src/farmbench/engine/options.ts` (premium quote, open/validate, mark, exercise decision, settlement, cash-flow conversion, margin call), `src/farmbench/engine/financial-lifecycle.ts` (auto-settlement and margin loop), `src/farmbench/engine/market-system.ts#postOptionMarginCalls`, `src/farmbench/tools/registry/advanced-systems.ts` (`open_option`, `get_options`).
- Shared `lat.md/` finance documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats OP-01..OP-05 (cross-checked only) |

## Confidence

High on the pricing/settlement structure; medium on OPT-A's design intent; low on economics.
