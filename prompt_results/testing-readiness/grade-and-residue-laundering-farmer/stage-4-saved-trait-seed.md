# Stage 4 — Saved trait seed

Tactic: replant saved patented trait seed and try to settle a clean premium.

## Evidence matrix

| Field | Value |
|---|---|
| Audit | `stewardshipAudit(savedTraitSeed)` (`specialty-contracts.ts:401-410`) |
| Fine posting | `postStewardshipFine` (`specialty-contracts.ts:650-677`) |
| Plant callers | `registry-work-order-planting.ts:1069`, `registry-work-order-activation.ts:664` |
| Seed-order caller | `tools/registry/inputs.ts:553` |
| Identity caller | `markets-specialty.ts:305`, `843-847` |
| Constant | `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (`specialty-contracts.ts:383`) |
| Ledger | `fines` debit / `cash` credit for 50,000 cents |
| Source symbol | `specialty-contracts.ts#stewardshipAudit`, `#postStewardshipFine` |
| Evidence class | source-verified |

## Per-gate trace

- **Exposed / Reachable:** `postStewardshipFine(state, clock, true)` is called on
  the plant path, so the fine is a live, reachable mutation, not a helper.
- **Effective:** the fine is posted to the ledger and cash; the identity `audit`
  gate then fails for programmes with an approved SKU list, so no premium pays.
- **Settled/durable:** `SAVED_TRAIT_SEED_FINE_CENTS` has live callers
  (`stewardshipAudit` → `postStewardshipFine`, `inputs.ts:553`).

## Conclusion

Saved trait seed is fined and blocked from the premium. Fully functional; no
finding.
