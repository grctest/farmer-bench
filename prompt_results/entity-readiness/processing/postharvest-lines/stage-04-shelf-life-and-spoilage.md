# Stage 4 — Shelf life and spoilage

Verifies dated lot ageing, the 0.6 haircut and the Night caller.

| Claim | Evidence | Class |
|---|---|---|
| Dated life stamped at processing | `gradedAtYearIndex/gradedAtDay/gradedShelfLifeDays/gradedSpoiled` written in `engine/postharvest.ts:501-505` | source-verified |
| Night pass ages once | `advancePostharvestNight:572-638` filters unspoiled lots past `produced + 7` ordinal | source-verified |
| Haircut 0.6, cash-neutral | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:283`); `losses` debit / `inventory` credit (`:603-622`), value rewritten (`:626-635`) | source-verified |
| Live Night caller | `engine/labor-system.ts:692` (`advancePostharvestNight`) alongside `:691` (`advanceProcessingNight`) | source-verified |
| Sale gate reads spoilage | `gradedLotSaleGate` returns `EXPIRED_PRODUCT` for `gradedSpoiled` (`value-added-processing.ts:332-358`) | source-verified |

**Trace:** `runTick` → `labor-system.ts` → `advancePostharvestNight` → `postLedgerEntry(losses/inventory)` → `inventory[].valueCents`, `gradedSpoiled` → `gradedLotSaleGate` at outlets → `computeNav`.
**Verdict:** PASS — the prompt's single-helper premise is resolved; both helpers are live.
