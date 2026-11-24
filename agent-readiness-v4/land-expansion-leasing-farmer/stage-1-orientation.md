# Stage 1 — Orientation (v4)

**Works.** `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config` are registered. **Fixed since v3:** lender/credit reads are now state-derived by default — rating from `creditRatingFromApplications` (`src/farmbench/tools/registry/finance.ts:1010`), filed documents and covenant inputs from state (`:1005-1013,1048`), with caller overrides confined to opt-in `whatIf` (`:1014-1047`) — closing LE-01.

**Broken.** `getNavBreakdown.components` (`src/farmbench/tools/registry/observability.ts:448-462`) still omits `coopEquity`, `automationAssets`, `sensors`, `waterRights`, `termLoanDebt` and leased-land liability (LE-06). No auction-closing deadline appears in `namedDeadlines` (LE-07). Source-verified, runtime not re-probed.

**Fix.** Add the missing NAV buckets; project auction deadlines with `enablingTool`.
