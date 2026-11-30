# Findings and fixes — Biogas digester (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Fully functional**. Technical support: Decommission-discharge, observation, caller-price, result codes and once-per-year settlement all resolved. Economic result: Economic viability not established; no runtime provider run.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`.

## Open findings

## F-BG-02 [Low] Digester retirement posts proceeds but no decommission liability

**Status:** open

**Evidence (source-verified):** `retire_enterprise` with `target:'digester'` (`diversification.ts:749-803`) removes the digester/structure and posts `diversifiedDisposalProceedsCents` to cash with no decommission liability. `diversifiedDecommissionLiabilityCents` sums only `energySites[].decommissionLiabilityCents` (`diversified-enterprises.ts:398-404`); `buildDigester` (`:908-996`) stamps no liability. The digester prompt does not require a decommission liability, so this is a scope/documentation note rather than a broken stage; no cash mint or state corruption.

**Exact fix:** Either stamp a published decommission liability on the digester at build (e.g. `round(capital × DIVERSIFIED_DECOMMISSION_SHARE)`) and settle it once on `retire_enterprise`, or document in `lat.md/enterprise-economics.md` that digesters carry no decommission liability and leave `decommissionLiabilityCents` unchanged.

**Positive regression scenario:** Retiring a digester with a stamped liability pays it once from cash and clears the payable.

**Negative regression scenario:** A digester never creates an unexplained payable or a silent unbooked teardown cost.


## Resolved since the prior audit

- **F-BG-01 (prior Medium) — observation mislabel: RESOLVED (source-verified).** `observe-views.ts:793-795` publishes `digesterAnnualRevenueCents` from the installed digester record (`state.digesters?.[0]?.annualRevenueCents`) falling back to `DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000¢), not `digesterNavDeltaCents()` (200,000¢). The prior claim does not reproduce.
- **Unregistered digestate/biogas result codes: RESOLVED.** Digester tools register once with complete schemas in `tools/registry/diversification.ts`.
- **Missing `digesterStatus` fields: RESOLVED.** `diversification.ts:565-601` publishes `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `condition`, `settlementDueDay`, `lastSettledYearIndex`, `digestateLots`, `enablingTool`.
- **Missing digester invariants / single-sale-gate caller: RESOLVED.** Once-per-year guard at `diversified-enterprises.ts:1012-1014`; no caller-supplied amount reaches settlement.

## Finding count

Open: **1** (Low). Resolved/now-fixed: **4**. No Critical/High/Medium finding reproduces on current source.

- **Resolved:** Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Evidence: **source-verified**.
- **Resolved:** Observation mislabel — `observe-views.ts` publishes `digesterAnnualRevenueCents` from the installed record. Evidence: **source-verified**.
- **Resolved:** Caller kWh/price echoed in `ignoredArgs`; `power-system.ts#powerExportQuoteCents` reads the state meter. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Fully functional**. Core gap: Only a Low decommission-liability scope note remains; no High or Critical finding is open. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
