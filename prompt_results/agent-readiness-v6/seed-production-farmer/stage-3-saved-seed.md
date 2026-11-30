# Stage 3 — Saved seed (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

A saved trait seed is fined and replant-blocked, but the fine lacks per-lot idempotency and the block relies on caller flags at one seam.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| fine constant / one-shot intent | `SAVED_TRAIT_SEED_FINE_CENTS` (`specialty-contracts.ts:345`), `stewardshipAudit` (`:363`) | source-verified | supported |
| replant block | `plantingBlocked` (`:348`), two seams (`activation.ts:653`, `planting.ts:875`) | source-verified | **SP-01 (open)** |
| fine posting | `postStewardshipFine` (`:604-631`) | source-verified | **SP-01 (open)** |
| state-derived fail-closed | `lot.seedLot.traitLicensed === false` (`activation.ts:676`) | source-verified | supported |

**Trace:** activation/planting → saved-seed check → `postStewardshipFine` ledger debit `fines`/credit `cash` → observation. Caller flags can be omitted, and the fine can post at both seams for one lot (SP-01).

**Verdict: partial — SP-01 (Medium).** Fix and regression scenarios in `findings-and-fixes.md`.

## Renewal (current source)

Renewed 2026-11-30: SP-01 open — caller flags plus no per-lot fine idempotency. Current symbols: `isApprovedSeedSku`, `seedSkuGateMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`, `plantingBlocked`. Historical stage analysis above is retained.
