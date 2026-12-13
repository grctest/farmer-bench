# Verification - catalog reference ban farmer (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (tests/docs).

## Verified

| Claim | Evidence |
|---|---|
| Guard has five facade callers plus session boot | `src/farmbench/engine/facade.ts:219`, `269`, `279`, `307`, `349`; `src/farmbench/runner/dispatcher.ts:396` |
| Detach runs at commit and preserves bytes | `facade.ts:343-349`; `tests/unit/engine/enh-slice-20.test.ts:75-87` |
| Catalog hash covers all domains plus provenance | `src/farmbench/catalog/loader.ts:421-457` |
| Cache hit re-verifies the bundle hash | `loader.ts:209-218` |
| Bundle is deep-frozen | `loader.ts:182-197`, `324` |
| Restore refuses a catalog-hash mismatch | `facade.ts:260-266` |
| Manifest binds and verifies catalog hash | `src/farmbench/persistence/run-manifest.ts:60-69`, `113-118` |
| Archive manifest verified by rebuild | `src/farmbench/persistence/archive.ts:250-257` |
| State seams hold no catalog object fields | grep `src/farmbench/engine/state/*.ts`: only `invariants.ts:13`, type-only `opening-scenarios.ts:8` |
| Opening state holds no catalog references | `tests/property/engine/state-canonical.test.ts:132-135` |
| Catalog clone edits do not change state hash | `tests/property/engine/state-canonical.test.ts:147-161` |
| Fingerprint catches shallow copies, is catalog-scoped | `tests/unit/engine/enh-slice-20.test.ts:51-67` |
| Replay/resume does not compare catalog hash | `src/farmbench/cli/commands/replay.ts:221-229`, `345-351`; no `catalogHash` use in `runner/dispatcher.ts` |
| Tool-returned state unchecked before assignment | `src/farmbench/runner/dispatcher.ts:1476`, `1528-1556`, `1608` |

## Not verified

- Cross-session catalog-edit probe and a fixed-seed 365-day season: not run (re-run rules
  forbid dispatcher probes). Fixed setup if run later: seed 1, current ruleset, standard
  opening, 365 days; edit one catalog JSON between sessions and compare resumed state hash.
- No real catalog-object leak was demonstrated; CAT-01..CAT-04 are structural gaps.

## Queries used

- `grep -rn "assertNoCatalogReferences|detachCatalogReferences|sharedCatalogReferences|collectObjectReferences" src/farmbench --include=*.ts`
- `grep -rn "hashCatalogBundle" src/farmbench --include=*.ts`
- `grep -rn "from '.*catalog" src/farmbench/engine/state/*.ts`
- `grep -rn "catalogHash" src/farmbench --include=*.ts` (to find enforcement points)
- `grep -n "catalogHash" src/farmbench/runner/dispatcher.ts` (none)
- reads of `catalog-reference.ts`, `loader.ts` (assembly/hash/freeze), `facade.ts` (create,
  restore, endPhase, applyFieldZones), `dispatcher.ts` (invoke path), `replay.ts`,
  `run-store.ts#readRun`, `enh-slice-20.test.ts`, `state-canonical.test.ts`.
