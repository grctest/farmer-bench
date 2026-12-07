# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Ranked Critical / High / Medium / Low. No Critical or High findings were proven.

## F18-A (Medium) — Retiring an energy enterprise leaves an unattributed decommission payable

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  (`retire_enterprise`, lines 699-771); `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents` (402-416); `#convertFieldToEnergy` (628-644)
- **Why:** Conversion credits the whole decommission liability to
  `accounts_payable`. Retirement pays only `min(liability, payableBalance, cash)`
  and then sets `energySites: []`. If cash is short, the balance stays on
  `accounts_payable`, but because the sites are gone
  `diversifiedDecommissionLiabilityCents` returns 0 and the NAV/enterprise view no
  longer attributes the obligation. The result field `unpaidDecommissionCents` is
  computed as `payableCents - cashPaidCents`, which understates the true residual
  `liabilityCents - cashPaidCents` whenever the payable account was already drawn
  down by other obligations.
- **Exact fix:** In the retirement handler, compute
  `residualCents = Math.max(0, liabilityCents - cashPaidCents)` and persist it (for
  example a `diversifiedRetiredLiabilities: [{ id, residualCents }]` field consumed
  by `diversifiedDecommissionLiabilityCents`), or keep the paid-off site records in
  a `retiredEnergySites` list that still contributes to
  `diversifiedDecommissionLiabilityCents` until fully paid. Return
  `unpaidDecommissionCents: residualCents`.
- **Positive regression:** convert a field to solar, drain cash, retire the energy
  enterprise; `get_nav_breakdown` still reports the unpaid decommission liability
  and `unpaidDecommissionCents` equals the original liability minus cash paid.
- **Negative regression:** convert, keep enough cash, retire; the payable is fully
  cleared and no residual liability remains in NAV or in the diversified state.

## F18-B (Low) — Power-export alias and canonical name return different codes for the same empty-meter condition

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  (`settlePowerExportTool`, lines 126-139)
- **Why:** `settle_power_export` (alias) maps `NO_POWER_EXPORT` to
  `NOTHING_TO_SETTLE`, while `sell_power_export` (canonical) returns
  `NO_POWER_EXPORT` for the identical engine result. An agent matching on a code
  sees two outcomes for one condition. Settlement itself is shared, so this is
  not a double-settlement risk.
- **Exact fix:** Use one code for both names (return `NO_POWER_EXPORT` from both, or
  map both to `NOTHING_TO_SETTLE`), and document the alias equivalence in the tool
  description.
- **Positive regression:** with an empty export meter, both tool names return the
  same code and no ledger posting.
- **Negative regression:** with a positive export balance, the first call settles
  and posts once; the immediate repeat returns the empty-meter code with no
  second posting.

## Re-verified non-finding

- The `sell_power_export` / `settle_power_export` pair share one settlement engine
  and ignore caller price/quantity (`ignoredArgs`), so they cannot double-settle.
