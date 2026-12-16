# Findings and fixes — roll cancel force majeure

Verdict **READY-WITH-GAPS**: the three tools are live and settle real cash, but in-band fee overrides weaken the published rates.

## F1 [Medium] In-band caller fee override is honoured

- **Where:** `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome` (`:1540-1555`),
  `#contractCancelOutcome` (`:1608-1621`); tools pass `feeCentsPerUnit`/`cancelFeeCents`
  (`advanced-systems.ts:1425`, `:1760`).
- **Why:** a caller can pick the cheapest fee inside `CONTRACT_FEE_BANDS`, so the published fee is not
  authoritative; only out-of-band overrides are ignored.
- **Fix:** ignore every caller fee override and report it in `ignoredArgs`.
- **Evidence:** source-verified.

## F2 [Medium] Roll silently re-prices non-HTA contracts to spot

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:1430-1520`.
- **Why:** `rollPriceCents = spotPriceCents` rewrites the contract price; the delta is only projected
  (`spreadSettled: false`). No capacity/slot check is made for the new delivery day.
- **Fix:** require explicit `acceptReprice: true` plus a delivery-slot capacity check.
- **Evidence:** source-verified.

## F3 [Low] Cancel buyback ignores buyer terms

- **Where:** `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome` (`:1623-1626`).
- **Why:** uses the flat 15 c adder, unlike settlement shortfall which scales by
  `(2 - termsMultiplier)`.
- **Fix:** share one buyback price helper.
- **Evidence:** source-verified.

## F4 [Low] Denied force-majeure claim names no enabling tool

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:1950-1970`.
- **Why:** the agent gets status/detail but not the tool that would fix it.
- **Fix:** add `enablingTool: file_force_majeure` (or `schedule_inspection`) when denied.
- **Evidence:** source-verified.

## F5 [Low] Helpers price but do not own the state transition

- **Where:** `marketing-contracts.ts#contractRollOutcome`, `#contractCancelOutcome`;
  `advanced-systems.ts` handlers.
- **Why:** the tool re-derives the contract patch, so the helper's outcome and the persisted contract
  can drift.
- **Fix:** return the patch from the helper and apply it once.
- **Evidence:** source-verified.

## Verified working

- **source-verified** All three helpers have live registry callers.
- **source-verified** Roll fees and cancel spread/fee are posted as balanced ledger entries with
  insufficient-funds refusals.
- **source-verified** A priced HTA cannot be re-priced by a roll.
- **source-verified** Force-majeure evidence is read from recorded state; caller booleans and caller
  tick counts are ignored and echoed.
- **source-verified** A granted claim marks the contract relieved and the reconciliation later posts cash.
