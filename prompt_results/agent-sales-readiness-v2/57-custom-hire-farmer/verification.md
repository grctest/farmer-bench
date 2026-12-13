# Verification - prompt 57

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed**. No source, tests, config or lat.md files were modified.

## Read

- `README.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `lat.md/machinery-labor.md`, `lat.md/enterprise-economics.md#Ancillary income`
- `src/farmbench/engine/ancillary-income.ts` (full), `src/farmbench/engine/custom-job-market.ts` (full), `src/farmbench/engine/observe-views.ts` (customHire slice), `src/farmbench/engine/community.ts` (standing helpers), `src/farmbench/engine/reputation.ts#adjustReputation`, `src/farmbench/engine/finance.ts` (custom-work helpers)
- `src/farmbench/tools/registry/finance.ts` (`post_custom_offer`, `record_ancillary_income`), `src/farmbench/tools/registry/market-channels.ts` (`quote_custom_job`, `accept_custom_job`)

## Not run

- `--seed 1` 365-day dispatcher probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
