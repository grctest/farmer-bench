# Findings and fixes — Solar array (`solar`) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Fully functional**. Technical support: Energy catalog, meter profiles, site cap and conversion/settlement/export tools exposed once; decommission discharge seam live. Economic result: Economic viability not established; no runtime provider run.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`.

## Open findings

### SO-02 — Prompt cites `energyCapacityFactor` as the NAV path; NAV uses a separate write-down (Low)

**Status:** open

**Evidence (source-verified):** `energyCapacityFactor` (diversified-enterprises.ts:120-123) reaches annual settlement (:796, applied to resource kWh at :801) and automation uptime in scoring (`uptimeConditionAdjustment`, scoring.ts:903-914, at :910). Energy-structure NAV uses `structureWriteDownCents` (scoring.ts:285, applied at :346); decommission enters NAV through the ledger payable. The two mechanisms are distinct; the prompt's stage-7 citation is wrong, but both effects exist. No state-corruption or settlement defect.

**Exact fix:** Correct the prompt/design link for structure NAV condition write-down to `src/farmbench/engine/scoring.ts#structureWriteDownCents`; state that `energyCapacityFactor` governs settlement and automation uptime only.

**Positive regression scenario:** A condition-60 solar structure loses 40% of resale basis in NAV once and settles generation at the 0.6 capacity factor.

**Negative regression scenario:** A healthy structure keeps full resale basis with no double derate from the automation uptime bucket.

### SO-03 — Cited symbol paths and visibility are stale (Low)

**Status:** open

**Evidence (source-verified):** `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (diversified-enterprises.ts:105), not private as the prompt states; `ENERGY_REVENUE_CENTS_PER_KWH` is private (:103). `solarMjToday` is computed in `observe-views.ts:1620` (published by `get_enterprise_status`, diversification.ts:527-539), not in `engine/observe.ts` (which only declares an optional field at :835). Line numbers in the prior pack also drifted. Source-verified documentation drift only.

**Exact fix:** Update the prompt symbol table to `observe-views.ts#solarMjToday` and describe `ENERGY_CONTRACTED_FLOOR_SHARE` as exported-but-not-callable from tools.

**Positive regression scenario:** A reader navigating from the prompt reaches the live symbol on the first lookup.

**Negative regression scenario:** No runtime behaviour change; regression is documentation-only.


## Resolved since the prior audit

- **SO-01 (prior Medium) — decommission liability has no discharge seam: RESOLVED (source-verified).** `retire_enterprise` `target:'energy'` (diversification.ts:675-747) sums `decommissionLiabilityCents`, caps payment by the `accounts_payable` balance and cash, posts one balanced release, clears `energyUse` on every converted field, removes the structures and the site records, and reports `releasedDecommissionLiabilityCents` / `decommissionCashPaidCents` / `unpaidDecommissionCents`. The prior "no consumer discharges it" claim does not reproduce.
- **EN-R1 — energy catalog, meter profiles and site cap are live (source-verified).** diversified-enterprises.ts:87, :92-100, :255, :264, :266.
- **EN-R2 — conversion, settlement and export tools are exposed once (source-verified).** diversification.ts:131-201, :203-241, :243-358; diversified-enterprises.ts:559-708, :765-773.

## Finding count

Open: **2** (both Low). Resolved/now-fixed: **3**. No Critical/High/Medium finding reproduces on current source.

- **Resolved:** SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Evidence: **source-verified**.
- **Resolved:** EN-R1/EN-R2 — catalog, meter profiles and the conversion/settlement/export tools exposed once. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Fully functional**. Core gap: SO-02/SO-03 are Low documentation/symbol-path drift only. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
