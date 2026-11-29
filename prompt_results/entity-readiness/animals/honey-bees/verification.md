# Verification — honey-bee colony (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every finding.
- **committed-artifact** — dated prior audit output used only for finding-ID continuity.
- **historical** — stale prior claim (none promoted here).
- **runtime-probed** — none; no runtime success or profitability claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| 25000¢/hive, 30 colonies, buy rejection | `animals.json`, `registry-livestock-sales.ts`, `registry-livestock-bees.ts` | source-verified |
| Colony dynamics | `bees.ts#updateColony/#deriveSplitReady/#deriveWinterRisk/#consumeColonyWater/#hiveMoveStress` | source-verified |
| Pollination seams | `bees.ts#pollinationFactor/#effectiveHives/#forageWeatherFactor/#apiaryBloomActive` | source-verified |
| Honey grading | `apiary-quality.ts#honeyGrade/#honeyGradeFromHiveState` | source-verified |
| Fee authorities | `apiary.json` (5000) vs `calibrated-livestock.ts` (6500–9000/7750) | source-verified (HB-05) |
| Worker binding / code / siting brief | bee action handlers, `registry-livestock-sales.ts`, apiary observation | source-verified (HB-01/03/04) |
| Invariants | `state/invariants.ts`, `state/invariants-livestock.ts#assertApiaryContracts` | source-verified (HB-02 citation) |
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified |

## Recent source changes (source-verified, not findings)

- `engine/apiary-gates.ts` (new): `splitGate`, `allocateColonyId`/high-water, `contractBloomSpray`, forage-dearth constants.
- `engine/bees.ts`: rent-out pollination income posting (`Apiary pollination income`, cash debit / custom_work credit) and bloom-spray breach basis.

## Limits

No runtime evidence; no seed-specific profitability claim; five source gaps remain current.
