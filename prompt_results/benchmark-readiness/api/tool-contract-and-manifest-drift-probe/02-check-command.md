# 2. Check command

## Contract
`bun run api:check` (the generator's `--check` branch) fails on a missing/extra/renamed export instead of trusting the file (`lat.md/api-barrels.md`).

## Evidence
- Code: `scripts/generate-api-manifest.ts` when `--check` is set compares `JSON.stringify(generated)` to the file text; on mismatch it prints added/removed names and exits 1; missing file exits 1; match prints `public API manifest matches N exports`.
- Command run: `bun run api:check` → exit 1 with `public API manifest is out of date` and the 11 added names.
- Command run: `bun run api:barrels` → exit 0, `API barrel consistency passed (1122 root, 717 engine, 205 ops exports).`.

## What works
- The check detects both added and removed exports and exits nonzero. It is not cosmetic.

## Gaps
- `--check` compares serialized text, so a cosmetic formatting change (indentation/newline) also fails; acceptable but produces a less clear message.
- `api:check` only inspects the root barrel; reciprocal drift is delegated to `api:barrels` (which passes).

## Fix
- None for the command; fix the drift (stage 1) so the check is green.

