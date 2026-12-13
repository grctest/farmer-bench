# Gate 9 — Settled and durable

**Verdict: pass (source-verified).**

| Event | Ledger legs | Once-key / guard | Source |
|---|---|---|---|
| Feed consumption | feed debit / inventory credit | consumed value per tick | `livestock-tick.ts#finalizeHerdTick` |
| Swine manure handling | labor debit / cash credit `1c/head` | posted once per Night tick | `livestock-tick.ts`:1672-1697 |
| Manure compliance penalty | fines debit / cash credit | penalty key per due year | `compliance.ts#sweepMmpDeadlines` |
| Vet / treatment | veterinary debit / cash credit | treatment record | `livestock-health.ts#recordTreatment` |
| Product sale | cash debit; sales credit; book-value exit | lot quantity removed exactly | `registry-livestock-sales.ts#sellLivestockProduct` |
| Live/cull/auction | cash debit; sales credit; `livestockSaleBookValueEntries` | movement row | `registry-livestock-depth.ts`; `livestock-value.ts` |
| Nightly mortality | `livestockWriteOffEntries` | before/after value in the tick wrapper | `livestock.ts`:554-568, :651-661 |
| Disposal | veterinary debit / cash credit | paired death/disposal | `predation.ts#chooseDisposalMethod` |
| Evasion fine | fines debit / cash+payable credit | once-keyed on movement id | `livestock-sale-gate#postEvasionFine` |

Durability: ledger rows persist across snapshots and year rollover; no swine-specific year reset exists. The only bookkeeping seam found is shared with sheep: tool-path copper deaths in `applyCopperPoisoning` reduce herd value with no write-off (reported canonically as F-01 in `06-sheep`); for swine the same applies if a swine herd were dosed from `mineral-mix`, though `assessCopperPoisoning` returns clean for non-sheep, so swine copper deaths are not reachable and the seam does not bite swine. Evidence class: source-verified; replay not executed.
