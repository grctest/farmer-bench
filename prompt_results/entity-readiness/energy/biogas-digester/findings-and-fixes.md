# Findings and fixes — biogas digester

All findings below are **source-verified** against the current `src/` tree. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical (prior packs), **R** runtime-probed (none).

## F-BG-01 [Medium] `buildObservation` publishes the NAV delta under the annual-revenue key

- **Evidence (S):** `src/farmbench/engine/observe-views.ts:1069` sets `digesterAnnualRevenueCents: digesterNavDeltaCents()`. `src/farmbench/engine/diversified-enterprises.ts:899-904` computes `digesterNavDeltaCents() = 1,000,000 + round(2,000,000 × 0.6) − 2,000,000 = 200,000¢`; the true flat payment is `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000¢` (`:284`) and is published correctly by `get_enterprise_status.digesterStatus.annualRevenueCents` (`src/farmbench/tools/registry/diversification.ts:586-587`). The `energyExport` slice is emitted whenever a meter balance or the digester delta is positive (`observe-views.ts:1064`).
- **Fix:** Emit both keys in the `energyExport` slice: `digesterAnnualRevenueCents` from the installed digester record (or `DIGESTER_ANNUAL_REVENUE_CENTS`) and a separate `digesterNavDeltaCents: digesterNavDeltaCents()`, importing the constant where needed.
- **Positive regression:** An agent reading `get_observation` sees 1,000,000¢ flat cash revenue and a distinct 200,000¢ NAV delta.
- **Negative regression:** No slice reports NAV delta as cash; a second-year reconciliation shows no unexplained 800,000¢ gap.

## F-BG-02 [Low] Digester retirement posts proceeds but no decommission liability

- **Evidence (S):** `src/farmbench/tools/registry/diversification.ts:749-780` (`retire_enterprise`, `target: "digester"`) removes the digester/structure and posts `diversifiedDisposalProceedsCents` to cash, with no decommission liability. `src/farmbench/engine/diversified-enterprises.ts:397-404` `diversifiedDecommissionLiabilityCents` sums only `energySites[].decommissionLiabilityCents`; `buildDigester` (`:908-996`) stamps no liability.
- **Fix:** Stamp a published decommission liability on the digester at build (e.g. `round(capital × DIVERSIFIED_DECOMMISSION_SHARE)`) and settle it once on `retire_enterprise`, or document in `lat.md/enterprise-economics.md` that digesters carry no decommission liability and leave `decommissionLiabilityCents` unchanged.
- **Positive regression:** Retiring a digester with a stamped liability pays it once from cash and clears the payable.
- **Negative regression:** A digester never creates an unexplained payable or a silent unbooked teardown cost.

## Resolved since prior packs (no longer findings)

- **Unregistered digestate / biogas result codes:** current `src/farmbench/tools/registry/diversification.ts` registers the digester tools once with complete schemas; checked by direct read, not by prior report.
- **Missing `digesterStatus` fields:** `diversification.ts:565-601` now publishes `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `condition`, `settlementDueDay`, `lastSettledYearIndex`, `digestateLots` and `enablingTool`.
- **Missing digester invariants / single-sale-gate caller:** state bounds and the once-per-year guard are live at `diversified-enterprises.ts:1012-1014` and in the state invariant pass; no caller-supplied amount reaches settlement.
