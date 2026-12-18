# Stage 3 — Pledge (warehouse receipt)

Verdict: **Fully functional** (technical support). Evidence class: **source-verified** (persona seed `1`, `standard`, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Public tool / action | `pledge_collateral` (finance, `pledge`, `M/A/E`, `order 21.8`) and alias `record_collateral_pledge` (`pledge`, `order 21.95`) — `finance-credit.ts#financeCreditToolEntries`; alias handler `creditAliasInvoke('pledge_collateral')` (98–108, 1407–1417). |
| Exported schema | Generated closed fallback: `collateral_id` canonical provider property; `collateralId` mirrored by `normalizeToolArgKeys` (`collateral_id→collateralId`), plus `loan_id`/`loanId`; both in `VALIDATION_ARG_KEYS` (`input-schema-fallbacks.json` per-tool row for `pledge_collateral`). |
| Registration / availability | Both names in `TOOL_REGISTRY` with unique names; admitted by `isAgentAdmitted`; `availableToolsForState` adds the alias only when the canonical name is phase-admitted (registry.ts 1080–1087). No placeholder/shadow. |
| Handler | `finance-credit.ts#pledge_collateral` (787–893): requires `collateralId`; stored lot without a live receipt → `INELIGIBLE_COLLATERAL` + `enablingTool: 'record_warehouse_receipt'` (808–829); `resolveCollateralValueCents` null → `UNKNOWN_COLLATERAL`; caller value keys `collateralValueCents`/`collateral_value_cents` echoed in `ignoredArgs` (800–807); writes `recordCollateralPledge`, `deriveCollateralFunds`, `collateralValueKey`, notice `COLLATERAL_PLEDGED`; returns `alreadyPledged`, `advancePct: 60`, `collateralValueSource: 'asset'`, `borrowingHeadroomCents`. |
| Engine mutation | `lender.ts#recordCollateralPledge` (636–648): blank id throws; `isCollateralPledged` early return returns a copy — no second marker. `#COLLATERAL_PLEDGE_PREFIX = 'collateral_pledge:'` (569–573). `#resolveCollateralValueCents` (705–741) requires a real lot/machine/structure; for a lot it requires `hasWarehouseReceipt` and an allowed `collateralOutletLotDecision` before using `lot.valueCents`. `#deriveCollateralFunds` (772–791) rebuilds `collateral_value:*` keys, skipping released collateral. |
| Scheduler / Night caller | Pledge is synchronous. A separate pending-pledge path exists: `request_credit` writes `COLLATERAL_PLEDGE_PENDING_PREFIX<id>:<collateralId>` (finance-credit.ts 492–514), converted at Night by `finance.ts#issueCreditDisbursement` (998–1015) via `recordCollateralPledge` when the credit disbursement settles. No work order for a direct pledge. |
| Persisted state / invariants | `programsState.applications` (pledge marker) and `programsState.funds` (`collateral_value:*`, `credit_request_seq`); `assertStateInvariants → assertProgramsState`; `assertLedgerBalanced` unaffected (no posting). |
| Observation / alert | `NOTICE-COLLATERAL-PLEDGED-…` with day/year/phase; `get_lender_status#pledgedCollateral` (finance.ts 1647–1656) shows `valueCents`, `lienRelease`, `lienPayoff`, `pledged`; `LenderObservation#pledgedLots` (observe.ts 3985–3991). |
| Ledger / NAV settlement | No cash movement at pledge; inventory unchanged and NAV inventory bucket unchanged (scoring.md LC-16: pledge delta 0). Headroom only raises operating-line capacity at 60%. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| One canonical writer + alias | Pass | `creditAliasInvoke` forwards to the same handler object; no second implementation. |
| Unreceipted stored lot rejected with enabling tool | Pass | `INELIGIBLE_COLLATERAL` / `record_warehouse_receipt` (prior WR-02 resolved). |
| Invented / non-resolving collateral rejected | Pass | `UNKNOWN_COLLATERAL`, `resolveCollateralValueCents` return `null`. |
| Caller-declared value ignored | Pass | `ignoredArgs` on both value spellings; value from `resolveCollateralValueCents`. |
| Duplicate pledge fails closed, no second credit | Pass | `recordCollateralPledge` idempotent; funds write is a keyed overwrite, not an increment; `deriveCollateralFunds` rebuilds keys. |
| Real, state-derived marker persisted | Pass | `COLLATERAL_PLEDGE_PREFIX` in `programsState.applications`; receipts required for lot values. |

## Note (not a finding)

`isCollateralPledged` matches the exact id. The pending-pledge path can persist a marker under a caller-supplied id that is not a lot id (a phantom pledge visible in `get_lender_status` with `valueCents: null`); it cannot raise the borrowing base because no receipt/lot backs it. This is outside the grain receipt's cash flow and does not block the instrument.
