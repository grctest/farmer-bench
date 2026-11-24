# Findings and fixes — diversified / ancillary-income farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 `still-open`/`NEW` finding was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = core action unusable or crash; **High** = blocks a profitable year or misreports results; **Medium** = survivable discovery/dead-end gap; **Low** = polish. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## DA-4 — High — still-open — Energy capital remains unaffordable / long payback

**Current evidence.** `ENERGY_ECONOMICS` solar = 900,000¢/acre capital + 120,000¢/acre/yr revenue; wind = 1,400,000¢/acre + 160,000¢/acre/yr (`src/farmbench/engine/diversified-enterprises.ts:74-81`), a ~7.5-year payback against a one-season horizon. A 40-acre conversion needs 36m¢ vs ~10m¢ opening cash ⇒ `INSUFFICIENT_FUNDS`. A new metered-generation seam exists (`ENERGY_METER_PROFILES`, `energyKwhForDay`, `ENERGY_REVENUE_CENTS_PER_KWH`) but does not remove the capital barrier. The v3 NAV/codes parts are FIXED: decommission liability posts to `accounts_payable` (`:396-412`) and enters both NAV bases via `outstandingObligationsCents`; payback/`navDeltaCents` are published (`:463-477,649`); no-sites settlement is `NO_ENERGY_SITES` (`:490-497`). Source-verified, runtime not re-probed.

**Exact fix.** Publish `affordableThisSeason`/`oneYearNavDeltaCents` in `get_enterprise_status`/`get_profit_levers`; add a low-capital lease/PPA variant or recalibrate `ENERGY_ECONOMICS`. Requires an economic-data decision.

## DA-9 — Medium — still-open — Diversified levers absent from fresh observation slice

**Current evidence.** `PROFIT_OPPORTUNITIES` contains `agritourism`/`energy`/`digester` (`src/farmbench/engine/profit-opportunities.ts:181-195`), but `opportunityRelevance` gives them `diversifiedActive ? 25 : 0` (`:612-615`), where `diversifiedActive` requires `extendedSystems.diversified` to already exist (`:537`). `buildObservation` takes the top four, so on a fresh farm the diversified levers never appear. Source-verified, runtime not re-probed.

**Exact fix.** Give these levers a small non-zero baseline relevance before first use (e.g. 5), and emit a zeroed `diversified` observation block unconditionally; keep `get_profit_levers` as the full catalog. Add a regression that a fresh observation includes a diversified lever.

## NEW-1 — Medium — FIXED — Power enabling tool corrected

**Current evidence.** `buildDigester`'s power precondition now returns `data: { reason: 'power_unavailable', enablingTool: 'buy_automation', secondaryEnablingTool: 'refuel_generator' }` (`src/farmbench/engine/diversified-enterprises.ts:853-861`). The misleading `report_grid_outage` hint is gone. Source-verified, runtime not re-probed. **Fix:** none; keep the hint assertion in a regression.

## NEW-2 — Low — FIXED — Stale unwired marker removed

**Current evidence.** `src/farmbench/engine/ancillary-income.ts:1` now opens with a normal module doc comment ("Ancillary and off-farm income as time and liability trade-offs"); the `@intentional-unwired` marker is absent. The helpers are wired in `src/farmbench/tools/registry/finance.ts:4-12,1911-2006`. Source-verified, runtime not re-probed. **Fix:** none.

## DA-7 — Medium — FIXED — Digester economics rebalanced; gates disclosed

**Current evidence.** `DIGESTER_CAPITAL_CENTS = 2_000_000`, `DIGESTER_ANNUAL_REVENUE_CENTS = 1_000_000`, `DIVERSIFIED_RESALE_SHARE = 0.6` (`src/farmbench/engine/diversified-enterprises.ts:256,267-268`), so `digesterNavDeltaCents()` = 1,000,000 + 1,200,000 − 2,000,000 = **+200,000¢**, explicitly documented "rebalanced to be non-destructive" (`:824-833`). `SCALE_NOT_MET` still returns `requiredHead`/`currentHead`/`navDeltaCents`/`enablingTool` (`:841-848`), and the power hint is fixed (NEW-1). The 100-head gate is a disclosed design gate, not a defect. Source-verified, runtime not re-probed.

**Additional landed change.** `apply_digestate` now consumes the digestate lot via `consumeInventoryQuantity` (`src/farmbench/engine/diversified-enterprises.ts:1061-1065,1114-1115`), closing the earlier credit-only seam.

**Fix.** None required. Note: on seed 1 head = 0 so the digester remains unbuildable; if desired, add a small-scale digester variant (economic decision).

## DA-1 / DA-2 — Critical — FIXED

- **DA-1:** `hostAgritourism` calls `nonCropCoverageForAgritourism` (`src/farmbench/engine/diversified-enterprises.ts:15,237`; helper `src/farmbench/engine/programs.ts:682-702`); a crop-only policy no longer unlocks >20 heads.
- **DA-2:** `insuranceBillingNight` skips non-positive amounts (`src/farmbench/engine/finance/insurance-night.ts:41-43`); `enroll_insurance` ignores caller overrides.

## DA-3 / DA-5 — High — FIXED

- **DA-3:** `record_ancillary_income` posts real cash when capped/loss-making and always returns `OK` (`src/farmbench/tools/registry/finance.ts:1934-2168`).
- **DA-5:** `ownerHourConflict`/`offFarmWageCents`/`customWorkMarginCents`/`customWorkLateLiabilityCents` wired; `post_custom_offer` writes the offer table; dominance emits a high-severity notice (`:1756-1808,1911-2128`).

## DA-6 / DA-8 / DA-10 — FIXED

- **DA-6:** `INSURANCE_REQUIRED` carries `enablingTool: 'enroll_non_crop_policy'`; `get_non_crop_insurance` and a diversified observation block exist.
- **DA-8:** no-sites settlement returns `NO_ENERGY_SITES` with an enabling tool; `focus` is in merged fallback keys.
- **DA-10:** `insurance_non_crop_renewal` deadline emitted with `enablingTool: 'enroll_non_crop_policy'`.

---

## v3 findings now closed by applied fixes

- **NEW-1** — power hint now `buy_automation` + `refuel_generator`.
- **NEW-2** — stale `@intentional-unwired` marker removed.
- **DA-7** — digester rebalanced to +200,000¢ one-year NAV and NAV-positive; power hint corrected.
- Benchmark profitability (context for DA-4/DA-7 economics) is **NOT** a closed win: 2/3 profitable, seed 1 unprofitable (−478,835¢), with published flags verified bidirectionally rather than an all-seeds floor; no diversified-specific band.
- No other v3 `still-open` diversified finding was closed; DA-4/DA-9 remain open.

## Recommended fix order

1. DA-9 — surface diversified levers on a fresh observation so the agent can discover the tree.
2. DA-4 — economic-data decision for affordable energy (lease/PPA or recalibrated capital).
3. Preserve all FIXED paths (grants, caps, NAV posting, power/digester hints) with their regression tests.
