# Findings and fixes - liquidity-manager farmer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 0, Medium 2, Low 1.

## Medium

### L34-R1 - The only cash projection is payables-only (V34-03)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts:1076-1138`
  (`project_cash_flow`), `src/farmbench/engine/financial-report.ts#buildCashFlowReport`.
- **Why:** `projectedBalanceCents = cash - known payables`; `receivablesModeled`
  is false and the ledger leg is historical. Open contracts, stored-grain
  proceeds and pending credit disbursements are invisible as inflows, so an
  agent can over-borrow or panic-sell near a payable wall the farm can actually
  cover.
- **Fix:** extend the projection with scheduled inflows the state already
  knows - due credit disbursements (`CREDIT_DISBURSEMENT_KIND` items),
  contract deliveries with locked prices, and an optional conservative
  stored-inventory liquidation value - while keeping the payables-only basis
  as a labelled sub-view.
- **Positive regression:** a farm with a $50k disbursement due in 10 days and
  $30k of payables shows `projectedBalanceCents` including the inflow and
  `critical: false`, with both bases labelled.
- **Negative regression:** with no scheduled inflows the numbers equal today's
  payables-only result.

### L34-R2 - A granted lender consent is never consumed, so it suppresses the new-debt covenant marker for every later draw

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts:425-455`
  (`lender_consent:new_debt`), `src/farmbench/engine/credit.ts:937`
  (`COVENANT_NEW_DEBT_MARKER`).
- **Why:** consent is granted once into `programsState.applications` and never
  removed; `consented` is true on every subsequent `borrow_operating_line`, so
  `withCovenantMarker(...)` is skipped even after the package/breach/rating
  conditions that justified the consent have changed.
- **Fix:** make consent per-draw - e.g. store a consent stamp tied to the
  specific draw amount/day (`lender_consent:new_debt:<year>:<day>:<amount>`) and
  consume it in the same call, or re-check the published conditions on every
  draw before treating an old consent as valid.
- **Positive regression:** after one consented draw, a second draw taken during
  an open covenant breach regains the `new_debt_without_consent` marker.
- **Negative regression:** a draw with a fresh consent and no breaches carries
  no marker.

## Low

### L34-R3 - The lender and credit readouts expose different what-if surfaces (V34-02)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts:1231-1277`
  (`get_credit_status`) vs `:1448-1499` (`get_lender_status`).
- **Why:** the lender readout additionally accepts `guaranteePct`,
  `guaranteedAmountCents`, `baseRateBps`, `tierCapCents`, `filedDocuments` and
  `openBreaches`. Both label the block hypothetical (`basis`/`hypothetical`),
  but an agent cannot assume key parity and a guaranteed-rate hypothetical can
  look like an authoritative rate even though the top-level `rateBps` stays
  recorded.
- **Fix:** share one what-if argument schema between the two readouts (or
  document the lender-only keys in the tool description), and echo what-if
  keys under `ignoredArgs` whenever `whatIf` is false on both.
- **Positive regression:** every what-if key accepted by `get_lender_status`
  is either accepted or explicitly rejected with a reason by
  `get_credit_status`, and both echo `whatIf`.
- **Negative regression:** the recorded `rateBps` is unchanged by a
  `baseRateBps` hypothetical.
