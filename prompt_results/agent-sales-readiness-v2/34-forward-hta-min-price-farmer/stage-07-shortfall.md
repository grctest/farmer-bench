# Stage 7 - Shortfall

**Question:** is `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` applied as a real buyback on undelivered quantity?

**Answer:** yes as cash, but the payable and lien evidence are partly cosmetic.

## What works (source-verified)

- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`src/farmbench/engine/marketing-contracts.ts:137`) is used as an adder to the spot buyback price, scaled by buyer terms: `round(15 × (2 − termsMultiplier))` (`:1316-1324`). At neutral terms that is exactly 15 c/unit; better standing lowers it, worse standing raises it.
- `penaltyCents = round(shortfall × (spot + adder))` is posted as `marketing` debit / `accounts_payable` credit, then immediately `accounts_payable` debit / `cash` credit (`:1328-1372`). Cash really leaves; the checked-in test `tests/unit/engine/markets-finance.test.ts:314-360` covers the severe gate default (read, not run).
- A shortfall also lowers `counterpartyStanding`, records a reputation default and emits a `CONTRACT_DEFAULT` notice with the buyback id and lien id (`:1373-1448`).

## What is broken or missing for an agent

### P34-02 - The buyback payable is transient and its lien has no consumer

The `accounts_payable` pair nets to zero in the same tick, so no payable survives - the agent never sees an outstanding obligation to plan around. The scheduled `contract_buyback_lien` item (`marketing-contracts.ts:1408-1423`) is never read, settled or enforced anywhere in `src/` (single-pass reference scan: only the writer), and the notice's "sales liened" claim is not backed by `lienSaleGuard`, which reads pledged collateral applications, not scheduled items (`src/farmbench/engine/lender.ts`). The buyback is in practice a cash payment plus a dead record.

**Fix:** either leave the payable outstanding and let a settlement tool retire it (with the lien blocking sales until paid), or drop the payable/lien lines and state that the buyback is paid immediately. Do not claim a lien that no gate enforces.

### P34-05 - A shortfall does not write the buyer-default marker a checked-in test expects

`tests/unit/engine/p0-contracts-integrity.test.ts:139-170` expects `programsState.applications` to contain `buyer_default:<contract>` after a seller shortfall, but the source writes no such marker. Downstream reads of `buyer_default:` (`marketing-contracts.ts:183`, `:855-857`; `src/farmbench/engine/observe-views.ts:1461-1470`) therefore never see one.

**Fix:** decide whether a shortfall is a buyer-default event (it is the seller's shortfall, so probably not); fix the test or the write accordingly.

## Evidence

- Source symbols: `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`, `settleDueForwardContracts`, `forwardDefaultOutcome`, `lienSaleGuard`.
- Live-caller chain: `market-system.ts:551` -> `settleDueForwardContracts` -> penalty postings (`marketing-contracts.ts:1328-1372`) -> standing/reputation/notice (`:1373-1448`).
- No dispatcher probe was run.
