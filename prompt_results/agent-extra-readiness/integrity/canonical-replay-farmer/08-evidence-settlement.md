# 08 — Evidence and settlement: is a fixed-seed year bit-identical, or cosmetic?

## Contract

`lat.md/validity.md` governs whether a scored run is publishable; `lat.md/persistence.md` describes manifest/archive sealing; `lat.md/provenance-integrity.md` binds state, scores, manifests and archives into one verifiable chain.

## What was verified (`runtime-probed`, seed 1)

- Archive root round trip on a seeded run directory: `writeRunArchiveManifest` then `verifyRunArchiveManifest` → `true`; root hash `dc87d83d8b5dd86ffc7fc94f54fd4c68233d00777bcb4b7dd99eabee434d411e` over 1 entry.
- Manifest seal and re-run determinism are real, not cosmetic (stages 5 and 6): tampering fails, re-running the same seed produces byte-identical manifests and hashes.
- Committed evidence (`committed-artifact`):
  - `docs/reference/scripted-year-baseline.json` seed 1 → `outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `profitable: false`, `harvestedCropLots: 0`, `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
  - `realism/bench/bench.json` seed 1 full year (1460 ticks) → `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. Different driver, so it does not equal the scripted reference hash.

## Limitation

A live 365-day dispatcher year was not executed. One simulated day measured **15,659 ms**, so 365 days is ≈95 minutes in this environment. Year-scale claims rest on source verification plus the committed seed-1 artifacts, as instructed.

## Assessment

- **Not cosmetic:** the verification chain is enforced at state-hash, manifest, snapshot, archive and replay levels, and failures fail closed.
- **Not demonstrated at 365 days:** no live fixed-seed full-year replay/manifest comparison exists. The committed seed-1 year is a negative result (unprofitable, zero harvested lots), so "a profitable year with bit-identical replay" is unsupported by shipped evidence (finding F2).

## Fix

Commit a seed-1 canonical-replay artifact for the dispatcher year (terminal `stateHash`, manifest SHA-256, replay-frame fingerprint) and a fast `--horizon-days` harness so CI can re-derive it; or document explicitly that year-scale canonical replay is operator-verified only and cite the 365-day bench artifacts.

