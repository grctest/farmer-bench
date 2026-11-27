# Stage 7: Settlement path

**Auditor question.** Call the specialty settlement tool and confirm cash/receivables reflect the gate outcome.

## Design claim

The settlement tool must post the gate-derived amount, not a caller price.

## Source-verified evidence

`tools/registry/markets-specialty.ts#settle_specialty_contract` (`:839`) is dispatcher-exposed. It uses `settledLotPriceCents` (`:1308-1328`), ignores caller `priceCentsPerUnit`, `grade`, `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged/Required`, `offTypePct`, `isolationDistanceM` (`:1344,1366-1373`), and posts through `postSpecialtySettlement` (`:1388+`) with `settlementCents`/ledger effects. Buyer standing and residue gates run before posting.

## Runtime / artifact evidence

Source-verified; committed `specialty_ip_malting_sale` scenario reports `cash` flow 46,000 but its tool codes are only `get_malting_n_guidance`, `end_phase`×2 and `sell_spot` — it does not call `settle_specialty_contract`.

## Verdict

**PARTIAL — settlement wiring is live in source, but the published scenario does not exercise it.**

## Fix

Add a mechanic scenario that signs, documents, samples and settles a specialty lot and records the tool codes.

