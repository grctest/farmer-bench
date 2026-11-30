# Stage 4 — Relicensing (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

`relicense_seed` restores a legitimate purchase at a state-derived quote, ignoring caller prices.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| action exposed | `relicense_seed` in `tools/registry/inputs.ts#inputsToolEntries` (`:496-498`) | source-verified | supported |
| state-derived quote | `relicenseSeedLot` (imported `:17`, used `:560`) | source-verified | supported |
| caller price ignored | ignored-args reporting in `inputs.ts` handler | source-verified | supported |
| ledger / inventory | `postLedgerEntry`, seed lot restoration | source-verified | supported |

**Trace:** `relicense_seed` → state-derived quote → seed lot restored → ledger cash posting → observation. No caller-supplied price is applied.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: SP-03 open — `seedSkuGateMet` fails open with no programme id. Current symbols: `isApprovedSeedSku`, `seedSkuGateMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`, `plantingBlocked`. Historical stage analysis above is retained.
