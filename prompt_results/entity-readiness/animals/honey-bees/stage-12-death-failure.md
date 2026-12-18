# Stage 12 - Death, disposal and disease failure

**Verdict: partial.** Winter loss, queenless decline and winter starvation really remove or erode colonies, winter loss is written off in the ledger and reconciled against accepted contracts, and disposal/replacement are priced. Two gaps remain: Varroa never removes a colony record (HB-15), and disposal books a write-off but charges no cash disposal fee.

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Winter loss | `bees.ts:1584-1655` - per-colony seeded roll at day 365 Night, `winterLossFraction` 30% base + feed/mite/queenless, capped 0.9 | source-verified | colonies removed, survivors stamped
| Winter loss write-off | `bees.ts:1676-1694` - losses debit / apiary credit at `valueCents` | source-verified | one balanced posting
| Contract reconciliation | `bees.ts#reconcileApiaryContractsAfterColonyLoss` (`:984-1049`) | source-verified | accepted contracts naming removed colonies are cancelled, seams released, deposit refunded once, `APIARY_CONTRACT_CANCELLED` notice beside `APIARY_WINTER_LOSS`
| Queenless decline | `bees.ts:1177-1178` 7.5%/week per tick | source-verified | population can reach 0
| Starvation | `bees-winter-storage.ts` grace 28 ticks then health/mortality | source-verified | population can reach 0
| Varroa | `bees.ts#updateColony` health only | source-verified | no removal (HB-15)
| Effective hives | `bees.ts#effectiveHives` population > 0 × health × placement | source-verified | dead/zero-health colonies contribute 0
| Pollination capacity | settlement requires live colony (population > 0, health > 0) and flowering overlap (`bees.ts:1712-1736`) | source-verified | dead colonies not paid
| Disposal | `bees.ts#disposeColony` - no cash fee, write-off only; removes colony and seam | source-verified | partial: "disposal costs real money" not met in cash
| Replacement | `manage_bees establish` 25,000¢ | source-verified | real
| Contract/colony guard | `disposeColony`/`sellHiveColony` refuse contracted colonies with `CONTRACT_REVIEW_REQUIRED` | source-verified | no dangling accepted contract from a tool
| Receivable for dead colony | no receivable seam exists for bees; settlements post cash once-keyed; settled contracts may keep departed ids by invariant design | source-hedged | no mint found

## Complete trace

- **Tool/schema.** `manage_bees action=dispose_colony|sell_hive`; winter loss is automatic.
- **Handler.** `manageBeesCore:216-252` → `disposeColony` / `sellHiveColony`.
- **Engine mutation.** Colony removal, seam removal, ledger, high-water retained.
- **Scheduler/Night caller.** Apiary Night tick: winter loss, reconciliation, contract settlement, derived standing.
- **Persisted state/invariants.** Accepted contracts need live colonies; settled contracts may keep departed ids; winter-loss year stamps; apiary ids unique.
- **Observation.** `APIARY_WINTER_LOSS`, `APIARY_CONTRACT_CANCELLED`, dead-colony alert (`apiary:dead:*`), `springSurvivors`, `winterLossAppliedYearIndex`.
- **Ledger/NAV.** Winter write-off and disposal post losses/apiary; hive sale posts cash/apiary; NAV drops with the removed colony.

## Stage findings

- **HB-15 (Medium):** a mite-crashed colony persists at 0 health and keeps its slot until the agent disposes it.
- Note: disposal has no cash cost; only the write-off and the replacement path move money.
