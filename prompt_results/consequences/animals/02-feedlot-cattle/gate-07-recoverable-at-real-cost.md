# Gate 7 - Recoverable at real cost

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Recovery actions**: ration correction (`mix_tmr`/feed), water restore/thaw, pen thinning,
  `remove_manure` (priced by `src/farmbench/engine/grazing.ts#manureHandlingEconomics`),
  `pen_cleaning`, heat/cold mitigation, treatment with withdrawal (`recordTreatment`), vet call,
  quarantine, mortality disposal.
- **Cost authority**: feed/work-order prices from state, chore prices
  (`src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`), vet fees
  (`src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`), processor commission/yardage
  (`#AUCTION_BASE_COMMISSION_BPS` 200, `#AUCTION_YARDAGE_CENTS_PER_HEAD` 150).
- **Once-only guards**: one chore claim per phase; treatment ids; disposal keys; processor slot
  keys.
- **Residual damage**: grade, disease history, withdrawal and pen condition remain.
- **Ledger/NAV**: balanced postings for every paid action.

Result: **PASS**.
