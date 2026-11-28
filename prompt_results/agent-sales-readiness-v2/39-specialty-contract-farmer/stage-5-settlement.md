# Stage 5 — Settlement

**Works (source-verified).** `identityPreservedSettlementCents(...)` (`src/farmbench/engine/specialty-contracts.ts:323`) is called live by `settle_specialty_contract` at `src/farmbench/tools/registry/markets-specialty.ts:1380`. The tool re-derives identity from state (`:1177`), re-runs `specialtyIdentityGates` (`:1181`), computes the IP settlement from the programme terms, and posts cash/receivable through the shared sale writer; caller price/discount arguments are pushed to `ignoredArgs` (`:1510-1523` in the malting branch, same pattern for IP).

`SPECIALTY_PROGRAMME_TERMS` premium and `MAX_IP_PREMIUM_CENTS_PER_BU` bound the amount, so a forged or caller-supplied premium cannot mint cash. `lat.md/marketing-channels.md#Specialty contracts` documents the `quantity × premiumCentsPerBu` rule and the 500c/bu ceiling.

**runtime-probed**: seed 1 `settle_specialty_contract` with no `lotId` returned `UNKNOWN_LOT / "specialty settlement requires a lotId"` — the tool is dispatcher-reachable and fails closed before any ledger write. A full in-season settlement needs a stamped lot, which no committed scenario creates (stage 8).

**Broken / missing.** No settlement defect. The suspected "flat price regardless of documents" seam is **resolved**: gates are re-checked and the price helper has a live caller.

**Fix.** None in settlement; add reference evidence (F-03).

Grounding: `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/compliance-trade.md`, `lat.md/finance.md`.
