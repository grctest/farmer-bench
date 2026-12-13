# Verification - prompt 56

## Mode

Source-only audit under `_rerun/RULES.md`. No app, dispatcher probe, test suite or model provider was run; runtime behavior is **not re-probed**. No source, tests, config or lat.md files were modified.

## Read

- `README.md`
- `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/scoring.md` (ecosystem bucket), `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`
- `src/farmbench/engine/ecosystem-markets.ts` (full), `src/farmbench/engine/financial-lifecycle.ts` (ecosystem block), `src/farmbench/engine/finance/lifecycle-night.ts`, `src/farmbench/engine/compliance.ts` (sweep), `src/farmbench/engine/scoring.ts` (bucket and pricer), `src/farmbench/engine/observe-views.ts` (ecosystem slice)
- `src/farmbench/tools/registry/advanced-systems.ts` (ecosystem tools)

## Not run

- `--seed 1` 365-day dispatcher probe (batch rule: no runtime probes)
- Full test suite / `lat check` chain (batch rule)

## Environment limitations

None encountered: no EIO on any read path during this prompt.
