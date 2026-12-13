# Stage 9 - Profit, invariants and repeatability

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## No executed run

No fixed-seed 365-day year was run for this audit (source-only rules). The prompt's persona
(fixed seed, ruleset, opening scenario, horizon) is recorded as **not executed**; no
`committed-artifact` futures-specific evidence exists in the repository to reconcile against.

## Invariants

- Ledger: every futures posting (margin, fee, settlement, deposit) goes through
  `postLedgerEntry`, which requires balanced entries; the settlement helper is balanced in
  every branch (stage 3).
- Cash parity: `finance.cashCents` is re-derived from the ledger after each posting
  (`accountBalanceCents(ledger,'cash')`), and the invariant hub requires ledger cash to equal
  `finance.cashCents` (`state/invariants.ts#assertUniqueIds`/hub cross-checks).
- Margin asset: `futuresMarginAssetCents` reads the `margin` account, and `computeNav`
  includes it at par (`scoring.ts` margin bucket). No double count: the position itself is
  not separately valued in NAV.
- Notice uniqueness: `state.notices` ids must be unique. The margin liquidation notice uses
  `NOTICE-MARGIN-<position.id>` without a day or uniqueness helper, so a reused position id
  can fail this invariant (FUT-04).
- Market invariants validate prices, profiles, close history and forward contracts, but do
  **not** validate futures position ids or fields (`state/invariants.ts#assertMarket`). That
  is why the duplicate id is not caught at the phase boundary.
- Year boundary: expiry uses `expiryYearIndex` explicitly; margin call uses
  `marginCallYearIndex`; the deadline day can exceed 365 (FUT-06).

## Repeatability

- A second position cycle is structurally possible: open, mark, cure/close or expire, then
  open again. No persisted "season" counter blocks a second year.
- Persistence across a tick: positions live in `MarketState`, marked in place; expiring
  positions are removed, so standing and open positions survive the tick and year boundary
  in the same state object.
- Guard paths: insufficient funds, unknown position, invalid deposit and bushel-only crops
  fail closed without state change.

## Economics

- Technical support: partially supported (see verdict).
- Economic viability: **not established**. The instrument is a zero-sum hedge against the
  same market series minus carry and fees; whether it improves a season's outcome depends on
  the seed's price path and the agent's hedge ratio. No futures-specific reference artifact
  or counterfactual proves a positive expected effect, and one seed would not establish
  entity profitability anyway.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Balanced postings | `#futuresSettlementEntries`, `#postLedgerEntry` | source-verified |
| Margin counted in NAV | `scoring.ts` margin bucket, `#futuresMarginAssetCents` | source-verified |
| Notice uniqueness can fail on reused id | `#enforceFuturesMaintenance` notice id; `#assertUniqueIds` | source-verified (code path) |
| Futures positions are not invariant-validated | `#assertMarket` (contracts only) | source-verified |
| No futures economics evidence | no committed futures artifact found in `docs/reference` | source-verified (absence) |

## Verdict

Partially functional: settlement and NAV reconciliation are sound, repeatability is
structurally open, but identity and cure-state defects limit durability guarantees. Economics
not established.
