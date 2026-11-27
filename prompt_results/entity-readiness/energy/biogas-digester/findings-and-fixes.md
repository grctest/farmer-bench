# Findings and fixes — biogas digester

All findings below are **source-verified** against the current `src/` tree. Fixes are proposals only; no source, test, catalog, config or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical (prior packs), **R** runtime-probed (none).

## F-BG-01 [Medium] `buildObservation` publishes NAV delta under the annual-revenue key

- **Evidence (S):** `engine/observe-views.ts#1058` sets `digesterAnnualRevenueCents: digesterNavDeltaCents()`. `engine/diversified-enterprises.ts#digesterNavDeltaCents:899` returns 1,000,000 + Math.round(2,000,000 × 0.6) − 2,000,000 = 200,000¢; the true flat annual payment is `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000¢` (`:284`) and is published correctly by `get_enterprise_status.digesterStatus.annualRevenueCents` (`tools/registry/diversification.ts:586`).
- **Fix:** Emit both keys separately in the `energyExport` slice: `digesterAnnualRevenueCents: DIGESTER_ANNUAL_REVENUE_CENTS` (or the digester record value) and `digesterNavDeltaCents: digesterNavDeltaCents()`, importing the constant where needed.
- **Positive regression:** An agent reading `get_observation` sees 1,000,000¢ flat cash and a separate 200,000¢ NAV delta.
- **Negative regression:** No slice reports the NAV delta as cash revenue; a second-year NAV reconciliation finds no unexplained 800,000¢ gap.

## F-BG-02 [Low] Digester decommission posts proceeds but no decommission liability

- **Evidence (S):** `tools/registry/diversification.ts#retire_enterprise` (`target:"digester"`, `:749`) removes the structure and posts `diversifiedDisposalProceedsCents` to cash. `engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents:397` sums only `energySites[].decommissionLiabilityCents`; no digester liability is created by `buildDigester:908` or settled at retirement.
- **Fix:** Either stamp a published decommission liability on the digester at build (and settle it on `retire_enterprise`), or document in `lat.md/enterprise-economics.md` that digesters carry no decommission liability and keep `decommissionLiabilityCents` unchanged.
- **Positive regression:** Retiring a digester with a stamped liability pays it once from cash and clears `accounts_payable`.
- **Negative regression:** A digester never creates an unexplained payable or a silent unbooked teardown cost.
