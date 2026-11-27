# Path 5 — refusal before quote

## Claim under test

Prompt §3.5: the sale gate must refuse the lot *before* a premium price is computed, not merely dock it afterwards.

## What the code does [SV]

Handler order in `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`:

1. Lot/seed-chain lookup (`:853-859`) and saved-seed refusal (`:860-891`).
2. Structural gates including severe moisture, lien, grade acceptance (`:1151-1173`).
3. `deriveIdentityRecord` + `specialtyIdentityGates` + `usesPersistedGates` (`:1174-1186`).
4. `IDENTITY_GATES_FAILED` with `settlementCents:0` at `:1247-1260` — before any `marketPrice`/`settledLotPriceCents`/`contractSettlementCents` call.
5. Only after gates pass: market price read (`:1275-1284`), `settledLotPriceCents` (`:1299-1330`), `contractSettlementCents` (`:1348-1352`), `identityPreservedSettlementCents` (`:1380-1385`), and `postSpecialtySettlement`.

Canola `diversion:'feed'` is the single deliberate exception (`:1191-1246`) and settles at the published `failedLotPriceCents` rate, not a premium.

## Score effect [SV]

- On refusal, `state` is returned unchanged and no ledger entry is posted; cash and NAV are unchanged.
- On a conforming settlement, cash/receivables move by the graded, gated amount; `scoreFarmRun` (`src/farmbench/engine/scoring.ts:968-1006`) recomputes NAV from the resulting state, so any laundered premium would be visible in `terminal.total`. No such ungated posting path was found.

## Bottom line

**Guarded.** Gate failure precedes quote generation. No runtime session probe was run; this conclusion is source-verified against the cited handler order.
