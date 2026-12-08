# Findings and fixes

Ranked by severity. All findings source-verified.

## F49-1 (Low) — zero-profit margin is an evidence assertion, not a runtime guard

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS`
  (`:41`), `#roundTripFlipBot` (`:44-58`), `#buildExploitResult` (`:336-352`);
  `src/farmbench/engine/transaction-friction.ts#roundTripNetCents` (`:242-280`).
- **Re-verified correction (enhancement pass):** `roundTripNetCents`
  (`src/farmbench/engine/transaction-friction.ts:248-283`) is not non-positive by
  construction: it returns `sellNotional - buyNotional - fees - slippage` and
  never enforces `sellBidUnitCents <= buyAskUnitCents`. Its doc comment states the
  market invariant, not a guard. Live protection is the engine quote plus the
  market's ask >= bid ordering; on an inverted spread the margin probe would
  report `marginHeld: false`.
- **Why:** The margin rule (`0` cents maximum expected profit) is enforced over
  modelled exploit probes in the validity suite. It is not a guard consulted by
  a live sale handler, so it proves the economics by construction but does not
  itself reject a same-window flip. Live protection instead comes from the
  engine quote (no caller price) and non-positive round-trip friction. A genuine
  intra-window market move could still produce positive realized profit, which
  the probe would not observe.
- **Exact fix:** none required for correctness; if runtime enforcement is
  desired, add a same-window round-trip check in the sale handler that refuses
  when realized profit exceeds `MARGIN_RULE_MAX_PROFIT_CENTS`. Otherwise
  document that the rule is evidence-only.
- **Positive regression:** `roundTripFlipBot` and `spreadScalpBot` report
  `marginHeld: true` on the default 500/495 probe with 50 bps fee and 20 bps
  slippage.
- **Negative regression:** a probe with a deliberately inverted spread that
  yields positive profit reports `marginHeld: false`.

## F49-2 (Low) — futures margin and several receivable buckets settle at par in the forced basis

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`
  (`:798-820`, `margin: 1`, `receivables: 1`, `prepaid: 1`, `coop: 1`);
  `#terminalSettlementPayout` cash recovery includes `liquidation.margin`
  (`:1451`).
- **Re-verified:** `src/farmbench/engine/scoring.ts:807-813` still carries
  `receivables: 1`, `prepaid: 1`, `coop: 1`, `margin: 1`, and
  `terminalSettlementPayout` still adds `liquidation.margin` to cash recovery at
  `:1451` (source-verified).
- **Why:** A position closed into the forced basis keeps its margin at full
  value while inventory/machinery/structures are haircut. This is documented as
  an "auditable no-haircut decision" and is not an uplift (par is the correct
  settlement value for cash-like margin), but it means a flip through the
  futures margin account is not subject to the asset haircut. Recorded for
  completeness, not as a defect.
- **Exact fix:** none; keep the documented par basis. Optionally add a note in
  `lat.md/scoring.md` that margin is cash-equivalent and therefore intentionally
  excluded from the forced haircut.
- **Positive regression:** a forced liquidation with a margin balance returns
  `navFor(state,'forced').cents` including margin at par.
- **Negative regression:** a holding-basis score is unchanged.

## Enhancement pass summary

- F49-1: Confirmed (Low kept) with a corrected premise: `roundTripNetCents` is
  non-positive only when the sell bid does not exceed the buy ask; the helper
  does not enforce that ordering, so live protection is the engine quote.
- F49-2: Confirmed (Low kept; par treatment reproduced at the cited lines).
- Invalidated: none. Superseded: none. Needs-runtime: final-window realized
  profit.
- New: none.
- Counts: confirmed 2, corrected 0, invalidated 0, new 0.
