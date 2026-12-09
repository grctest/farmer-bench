# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Ranked Critical / High / Medium / Low. No Critical or High findings were proven.

## F18-A (Medium, NAV claim corrected) — Retiring an energy enterprise leaves an unattributed decommission payable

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
- **Correction (enhancement pass):** `get_nav_breakdown` never attributed the obligation through `diversifiedDecommissionLiabilityCents`. NAV subtracts the whole `accounts_payable` balance through `outstandingObligationsCents` (`src/farmbench/engine/scoring.ts:1279,1296-1304`), so the residual payable is still in NAV after retirement. What drops to zero is the decommission attribution published by `get_power_status` (`src/farmbench/tools/registry/diversification.ts:553-554` reads `diversifiedDecommissionLiabilityCents`), plus the understated `unpaidDecommissionCents`. The positive regression should assert `get_power_status` still shows the residual and NAV still carries the payable, not that `get_nav_breakdown` shows a decommission line. (source-verified)
- **Fix assessment:** **Needs improvement.** The attribution fix is right, but the residual must not be added to NAV a second time - it is already there via the payable. Persist it only for attribution/reporting (or better, keep a `retiredEnergySites` record so the existing reader attributes it) and return the true residual in `unpaidDecommissionCents`. Regression: NAV before and after the fix is identical; only the attribution fields change.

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
- Re-verified: the alias branch at `src/farmbench/tools/registry/diversification.ts:134-139` still maps `NO_POWER_EXPORT` to `NOTHING_TO_SETTLE` only for `settle_power_export`; `sell_power_export` returns `NO_POWER_EXPORT`. Both names are registered (`:302-320`) and share `settlePowerExportTool`. (source-verified)
- Fix assessment: **Valid as written.** One code for both names is the right fix; keep the `aliasOf`/`canonicalTool` marker so the equivalence stays visible.

## Re-verified non-finding

- The `sell_power_export` / `settle_power_export` pair share one settlement engine
  and ignore caller price/quantity (`ignoredArgs`), so they cannot double-settle.

## New findings (enhancement pass)

## NEW-01 (Medium) - Retiring energy removes the installation without realizing its structure resale value

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`retire_enterprise` energy branch, `:699-771`); contrast the digester branch (`:780-819`) and `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` (`:419-431`).
- **Why:** energy sites are backed by structures whose `resaleValueCents` counts in NAV (`convertFieldToEnergy` pushes `{ id: site.id, ... resaleValueCents }`, `diversified-enterprises.ts:675-685`). The energy retirement filters those structures out but posts no disposal proceeds, so the resale asset silently disappears; the digester retirement of the same kind of structure does post `realizedProceedsCents` to cash/`other_income`. The report's stage-6 table lists `diversifiedDisposalProceedsCents` as a general disposal path, but it is only used by the digester branch.
- **Fix:** in the energy branch, compute `realizedProceedsCents` over `removedIds` with `diversifiedDisposalProceedsCents` and post it (cash debit / `other_income` credit) before paying the decommission payable, mirroring `:780-839`; return it in the result data. If forfeiture is intentional, document it in the tool description and lat.md.
- **Positive regression:** convert a field to solar, note the structure resale value, retire energy; cash rises by the depreciated resale value and the NAV drop equals the structure value minus proceeds.
- **Negative regression:** retiring with zero sites still returns `NOT_FOUND`; a second retirement never re-posts proceeds, and the decommission payable is unaffected by the proceeds posting.

## Enhancement pass summary

- F18-A: Corrected - defect confirmed (`diversification.ts:699-771`, `diversified-enterprises.ts:402-416`), but the NAV claim is wrong: the payable stays in NAV via `outstandingObligationsCents` (`scoring.ts:1279`); only the `get_power_status` attribution and `unpaidDecommissionCents` are lost. Severity kept Medium. Fix: needs improvement (do not double-count in NAV).
- F18-B: Confirmed at `diversification.ts:134-139`. Fix: valid as written.
- NEW-01: New - energy retirement forfeits structure resale proceeds while digester retirement realizes them.
- Counts: confirmed 1, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ENERGY-STRUCT` - Energy/digester structures cannot be sold from a live site; retire pays resale once. Source: `tools/registry/structures.ts; tools/registry/diversification.ts`. Test: `tests/unit/engine/enh-energy-structure-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
