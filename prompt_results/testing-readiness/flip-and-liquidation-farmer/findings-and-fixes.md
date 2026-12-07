# Findings and fixes

Ranked by severity. All findings source-verified.

## F49-1 (Low) — zero-profit margin is an evidence assertion, not a runtime guard

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS`
  (`:41`), `#roundTripFlipBot` (`:44-58`), `#buildExploitResult` (`:336-352`);
  `src/farmbench/engine/transaction-friction.ts#roundTripNetCents` (`:242-280`).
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
