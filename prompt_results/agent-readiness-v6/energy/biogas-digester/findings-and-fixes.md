# Findings and fixes — Biogas digester

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior pack).

## F-BG-02 [Low] Digester retirement posts proceeds but no decommission liability

**Status:** open

**Evidence (source-verified):** `retire_enterprise` with `target:'digester'` (`diversification.ts:749-803`) removes the digester/structure and posts `diversifiedDisposalProceedsCents` to cash with no decommission liability. `diversifiedDecommissionLiabilityCents` sums only `energySites[].decommissionLiabilityCents` (`diversified-enterprises.ts:398-404`); `buildDigester` (`:908-996`) stamps no liability. The digester prompt does not require a decommission liability, so this is a scope/documentation note rather than a broken stage; no cash mint or state corruption.

**Exact fix:** Either stamp a published decommission liability on the digester at build (e.g. `round(capital × DIVERSIFIED_DECOMMISSION_SHARE)`) and settle it once on `retire_enterprise`, or document in `lat.md/enterprise-economics.md` that digesters carry no decommission liability and leave `decommissionLiabilityCents` unchanged.

**Positive regression scenario:** Retiring a digester with a stamped liability pays it once from cash and clears the payable.

**Negative regression scenario:** A digester never creates an unexplained payable or a silent unbooked teardown cost.

## Resolved since the prior pack (no longer findings)

- **F-BG-01 (prior Medium) — observation mislabel: RESOLVED (source-verified).** `observe-views.ts:793-795` publishes `digesterAnnualRevenueCents` from the installed digester record (`state.digesters?.[0]?.annualRevenueCents`) falling back to `DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000¢), not `digesterNavDeltaCents()` (200,000¢). The prior claim does not reproduce.
- **Unregistered digestate/biogas result codes: RESOLVED.** Digester tools register once with complete schemas in `tools/registry/diversification.ts`.
- **Missing `digesterStatus` fields: RESOLVED.** `diversification.ts:565-601` publishes `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `condition`, `settlementDueDay`, `lastSettledYearIndex`, `digestateLots`, `enablingTool`.
- **Missing digester invariants / single-sale-gate caller: RESOLVED.** Once-per-year guard at `diversified-enterprises.ts:1012-1014`; no caller-supplied amount reaches settlement.

## Finding count

Open: **1** (Low). Resolved/now-fixed: **4**. No Critical/High/Medium finding reproduces on current source.
