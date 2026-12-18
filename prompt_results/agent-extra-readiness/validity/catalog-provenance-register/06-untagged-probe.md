# Stage 6 - Untagged probe

**Stage question:** inject an untagged price constant - is it blocked from reaching
the run or published run?

Per the runner brief, this is answered statically instead of executing a probe:
the probe would be "add one price constant with no register row and run `--seed 1`".
The static equivalent is to show the code path that would (not) notice it.

## What the probe would do

1. Add a price constant, e.g. a new `EXCHANGE_FEE_BPS`-style literal in
   `src/farmbench/engine/markets.ts`, or a new product price in
   `src/farmbench/catalog/data/products/*.json`.
2. Build the bundle for seed 1 and run the season.
3. Observe whether any register, hash check or gate rejects it.

## Static result: nothing blocks it

- **No catalog -> register check.** `buildCatalogBundle`
  (`src/farmbench/catalog/loader.ts:357-369`) only validates the register against
  itself and cross-references between catalog tables
  (`validateCrossReferences`, 473-495). No function in `src/` reads both a
  catalog table and `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` to compare ids; grep
  for `constantId` in `src/farmbench/catalog/data/**` finds nothing.
- **Engine constants are outside the bundle entirely.** `hashCatalogBundle`
  hashes catalog tables; `EXCHANGE_FEE_BPS` (`src/farmbench/engine/markets.ts:165`),
  `AUCTION_COMMISSION_RATE` (`src/farmbench/engine/machinery.ts:1820`),
  `FUTURES_INITIAL_MARGIN_RATE` / `FUTURES_MAINTENANCE_MARGIN_RATE` and the
  carry/convergence constants (`markets.ts:129-158`),
  `MALTING_PREMIUM_CENTS_PER_BU` / `MAX_IP_PREMIUM_CENTS_PER_BU`
  (`src/farmbench/engine/market-sale-paths.ts:721-723`) and the spot sale fee /
  slippage (`src/farmbench/engine/transaction-friction.ts`) are not catalog data
  and not in any register (grep of `src/farmbench/catalog/{source,provisional}-register.ts`
  for `exchange-fee`, `futures-margin`, `maintenance-margin`, `auction-commission`,
  `malting`, `ip-premium`, `spot-sale-fee`, `slippage-bps` returns zero matches).
  They have live settlement callers: `markets.ts:179` (exchange fee),
  `machinery.ts:2118` (auction commission),
  `src/farmbench/tools/registry/logistics.ts:1852` and
  `markets-specialty.ts:1529` (malting premium), `markets-specialty.ts:1356`
  (IP premium cap).
- **The register projection cannot see an untagged id.** `catalogProvenanceConstantIds`
  (`src/farmbench/validity/catalog-provenance.ts:147-155`) is
  `SOURCE_REGISTER ∪ PROVISIONAL_REGISTER ∪ REQUIRED_SOURCE_CONSTANT_IDS`. At load
  `REQUIRED_SOURCE_CONSTANT_IDS ⊆ SOURCE_REGISTER` is enforced
  (`src/farmbench/catalog/source-register.ts:1656-1688`), so the union is exactly
  the source register (94 ids today). `counts.untagged` is therefore structurally
  0 and the `'untagged'` tag (line 112) is unreachable through the projection. An
  untagged constant is invisible by construction.
- **No publication check.** `evaluatePublicationGate`
  (`src/farmbench/validity/publish-gate.ts:63-149`) consults only the gate report,
  verifier results, evidence completeness and the strict profile. It imports no
  catalog module.

## Already-present untagged constants (not hypothetical)

The register covers a sample, not the set. Examples with live price effect and no
row (see list above): exchange fee, futures initial/maintenance margin, carry and
convergence, auction commission and transport, malting/IP premiums, spot fee and
slippage. The 94-row register is smaller than the number of price literals in the
engine, and nothing enumerates them.

## Evidence chain

`markets.ts:165 EXCHANGE_FEE_BPS` → `markets.ts:179` (fee on notional) is a live
settlement path; `SOURCE_REGISTER` contains no matching id; `hashCatalogProvenance`
does not include engine files; `catalogProvenanceRegister` would never list it.

## Fixes

- Build the constant inventory (stage 3) from the engine and catalog modules and
  make `catalogProvenanceConstantIds` read it, so an untagged constant appears as
  `untagged` instead of disappearing.
- Add a load-time failure (or, at minimum, a published advisory list) for
  inventory ids without a register row or an explicit exclusion.
- For every register row, record the `{ file, symbol }` that implements it and
  assert the symbol exists (phantoms fail).
