# Stage 7 - Observation and alerts

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Surfaces

1. `get_contract_terms` (`registry/quotes.ts`): per-contract terms, per-crop spot and offer,
   fee bands, roll enabling tool, and a force-majeure `claim` derived from persisted state.
2. `get_contract_settlement` (`registry/quotes.ts`): settlement lines (variant, price,
   delivered/gross/shrink/drying/shortfall, receivable, status).
3. `namedDeadlines` (`observe-alerts.ts`): delivery and deferred-payment deadlines with
   enabling tools, at absolute-ordinal precision across the year boundary.
4. `registry/finance.ts` deadline lines: `contract_delivery:<id>` (current year) and
   `contract_appeal:<notice>`.
5. Notices: `CONTRACT_DEFAULT`, `CONTRACT_BUYER_BLOCKED`, `BUYER_DEFAULT`,
   `BUYER_DEFAULT_WRITE_OFF`, `COLLECTION_PENDING`, `CONTRACT_CANCELLED`,
   `FORCE_MAJEURE_RELIEF`, `FORCE_MAJEURE_RECONCILIATION`.
6. Observation views: contract deadlines and market-sale-path standing are projected by
   `observe-views.ts` from persisted state.

## Disclosure quality

- Next payment/deadline: yes (delivery and deferred payment, plus the margin-free forward has
  no other deadline).
- Collateral status: the forward contract itself has no collateral; the delivery path reports
  lien-blocked quantities in the shortfall notice.
- Next enabling tool: `get_contract_terms` points at roll; the contract-level deadlines point
  at `schedule_delivery`/`get_contract_settlement`; a default notice points at the appeal
  where one exists.
- Hidden state: none found for the contract record itself. The one misleading read is the
  band-blacklist case, where the block notice points at `get_market_standing` because
  appeal is not accepted for a band blacklist.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Terms/settlement readouts | `registry/quotes.ts#getContractTerms`, `#getContractSettlement` | source-verified |
| Deadline wall across years | `observe-alerts.ts#namedDeadlines` | source-verified |
| Force majeure claim from state | `getContractTerms` (`state.forceMajeure`, inspection notice, window) | source-verified |
| Block notice names an enabling tool | `buyer-standing.ts#buyerStandingBlock` | source-verified |

## Verdict

Fully functional for observation of persisted terms and deadlines; FWD-02 is resolved.
