# Verification - 39 specialty-contract farmer

## Method

- Source-only audit of the specialty-programme settlement path. Runtime was
  **not re-probed**: no dispatcher probe, no seeded 365-day run, no live model
  provider (batch rules in `prompt_results/_rerun/RULES.md`).
- Read `README.md`, `lat.md/marketing-channels.md`,
  `lat.md/compliance-trade.md` (Specialty contracts and identity preservation)
  and `lat.md/catalog-domains.md`, plus the source files named in each stage
  document.
- Live caller chains traced:
  - `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:811`)
    -> `identityPreservedSettlementCents` (`:1384`) and
    `postSpecialtySettlement` (`:1754`).
  - `settle_specialty_contract` -> `specialtyIdentityGates` (`:1156`) ->
    `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:1198`).
  - `sample_lot` (`markets-specialty.ts:625`) -> `deriveIdentityRecord`
    (`:674`) -> `withLotIdentity`/`withFieldIdentity` (`:677-680`).
  - `specialtyMarketToolEntries` -> registry (`src/farmbench/tools/registry.ts:171`).
  - `sign_specialty_contract` -> scheduled delivery -> `namedDeadlines`
    (`src/farmbench/engine/observe-alerts.ts:577-592`).
- Every finding in `findings-and-fixes.md` cites a file/symbol pair and caller
  chain (probe findings are source-traced because no probe ran).

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- Cash/NAV totals over a 365-day season cannot be confirmed without a seeded
  run; all settlement claims are source-derived.
- The `--seed 1` probe in `07-probe.md` was not executed; its expectations are
  traced from the cited branches.
