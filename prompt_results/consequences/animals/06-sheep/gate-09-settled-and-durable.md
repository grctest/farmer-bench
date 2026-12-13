# Gate 9 — Settled and durable

**Verdict: partial (source-verified).** Cash legs are posted once and survive replay; one
book-value leg is missing on the tool-path copper death.

## Settlement inventory

| Event | Ledger legs | Once-key / guard | Source |
|---|---|---|---|
| Feed consumption | feed debit / inventory credit | per-tick consumed value | `livestock-tick.ts#finalizeHerdTick` |
| Winter top-up | feed debit / inventory credit at consumption | consumed only | `livestock-tick.ts`:1357-1368; `livestock-nutrition.ts#topUpWinterReserve` |
| Chore / shearing fee | labor (or professional_fees) debit / cash credit | same-phase chore guard; shear year guard | `species-husbandry.ts#performSpeciesChore`; `care.ts#recordCareTask` |
| Minerals | inventory lot consumed; vet debit / cash credit on copper poisoning | copper dose stamp `lot:year-day`; deficiency flags state-derived | `registry-livestock-followups.ts#mineralsFollowup` |
| Drench / footbath / FEC / fly | veterinary debit / cash credit | treatment record + withdrawal | `registry-livestock-parasites.ts` |
| Product sale | cash debit; livestock_sales credit; lot book value removed | lot quantity removed exactly | `registry-livestock-sales.ts#sellLivestockProduct` |
| Live/cull sale | cash debit; sales credit; `livestockSaleBookValueEntries` | movement row recorded | `registry-livestock-depth.ts`:455-475; `livestock-value.ts#livestockSaleBookValueEntries` |
| Nightly mortality | `livestockWriteOffEntries` (losses debit / livestock credit) | computed from before/after herd value in the tick wrapper | `livestock.ts`:554-568, :651-661 |
| Predation disposal | veterinary debit / cash credit | paired death/disposal | `predation.ts#chooseDisposalMethod` |
| Evasion fine | fines debit / cash + payable credit | `postOnceKeyedLedgerEntry` with movement once-key | `livestock-sale-gate.ts#postEvasionFine` |
| Depopulation indemnity | payable/cash per plan | plan-derived | `livestock-reportable.ts#depopulationPlan` |
| Dumped milk (dairy only) | losses / livestock_sales | Night dump only | `livestock-tick.ts#finalizeHerdTick` |

## Durability

- Ledger entries are journal rows; replay of a tool call is guarded by the same once-keys
  or by state stamps (dose stamp, treatment record, movement id, lot-id), so a retry after a
  crash does not double-post.
- Year rollover does not reset herd value or ledger accounts; pension-style resets do not
  exist for livestock.

## Gap

`livestock-nutrition.ts#applyCopperPoisoning` reduces `herd.head` and `herd.valueCents`
directly (herd-level and per-head branches) but posts no `livestockWriteOffEntries`; the vet
cost posted by `mineralsFollowup` is the only ledger leg. Because the Night mortality
wrapper (`livestock.ts`:554-568) only sees value changes that happen inside the tick, a
copper death at the tool path leaves the `livestock` asset account overstated relative to
persisted herd value, and no invariant reconciles the two (`state/invariants.ts:1138` only
asserts double-entry balance). See finding F-01.

Evidence class: source-verified; no runtime probe or replay was executed.
