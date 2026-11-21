# Findings and fixes — diversified / ancillary-income farmer (v3)

Severity-ranked findings from the current-tree review and seed-1 dispatcher probes. For every v1 finding (DA-1…DA-8) and the two v2 additions (DA-9, DA-10), the current status and fresh evidence are stated. NEW-1/NEW-2 were raised in v3. IDs match the [README](README.md) table. All line citations are against the current source, not v1/v2.

Status summary: **FIXED** — DA-1, DA-2, DA-3, DA-5, DA-6, DA-8, DA-10. **still-open** — DA-4 (NAV and codes fixed; economics residual), DA-7 (gates/caps fixed; economics + NEW-1 residual), DA-9. **NEW** — NEW-1, NEW-2.

---

## DA-1 — Critical — FIXED — Agritourism gate now reads the non-crop seam

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — "requires an active non-crop policy above 20 heads"; lever `agritourism` `requires` "non-crop cover above 20 heads" (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`).

**v1/v2 finding:** `hostAgritourism` checked `state.insurance.policies` (the crop seam), so enrolling the advertised non-crop policy still returned `INSURANCE_REQUIRED`.

**Current code / evidence:** `hostAgritourism` now calls `nonCropCoverageForAgritourism(state, heads)` (`src/farmbench/engine/diversified-enterprises.ts:15, 237`), implemented at `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` (`:682-702`): it decodes every `noncrop_policy:` application via `decodeNonCropPolicy` and checks `policyActive(renewalDay, day, nonCropReEnrolledDay(...))` from `src/farmbench/engine/non-crop-insurance.ts#policyActive`. The rejection carries `data: { enablingTool: 'enroll_non_crop_policy' }` (`diversified-enterprises.ts:238-243`). Probe: with only `enroll_non_crop_policy('LIAB-1')`, a 30-head `u_pick` event at day 151 → `OK`, revenue 51,300¢.

**Status:** FIXED since v2 remediation; no fix needed. Keep the regression test using `enroll_non_crop_policy` alone.

---

## DA-2 — Critical — FIXED — No zero-premium Night crash

**Intent:** `lat.md/finance.md#Finance and capital#Night settlement` — Night subsystems settle without crashing.

**Current code / evidence:** `insuranceBillingNight` skips non-positive farmer-paid amounts (`src/farmbench/engine/finance/insurance-night.ts:41-43`), and `enroll_insurance` derives RMA APH/price/premium and ignores caller overrides (`src/farmbench/tools/registry/insurance.ts:92-128`). Verified present in current source; the full-year probe crossed the premium due dates without a crash.

**Status:** FIXED since v1. No fix needed; keep the regression coverage.

---

## DA-3 — High — FIXED — Capped ancillary posts real cash and returns OK

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` — "a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data`".

**Current code / evidence:** `record_ancillary_income` tracks `recordedThisPhaseCents`/`remainingCap` (`src/farmbench/tools/registry/finance.ts:1934-1948`), posts real cash even when capped/loss-making (`:2025-2103`), and always returns `code: 'OK'` with `cappedCents` (`:2008-2023, 2152-2168`). Probe: full year → 1,095 `OK` ancillary calls, 0 false failures, 0 `LIMIT_REACHED` locks; season income 7,117,500¢.

**Status:** FIXED since v1. Do not reintroduce `ANCILLARY_CAPPED`.

---

## DA-4 — High — STILL OPEN (mostly fixed) — Energy economics unaffordable; NAV/codes fixed

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — structures feed NAV/haircuts and the conversion "records decommissioning liability".

**Current code / evidence:**
- **FIXED:** decommission liability now posted to `accounts_payable` with a `losses` debit (`src/farmbench/engine/diversified-enterprises.ts:396-412`), and `outstandingObligationsCents` includes `accounts_payable` (`src/farmbench/engine/scoring.ts:580-617`), so it enters both NAV bases via `collectRawSums`/`assembleNav` (`:159-221, 250-267`). Probe: obligations 900,000¢ → 4,500,000¢; AP balance 3,600,000¢.
- **FIXED:** payback/`navDeltaCents`/decommission totals published in the conversion result (`diversified-enterprises.ts:463-477`) and `get_enterprise_status` energyEconomics (`src/farmbench/tools/registry/diversification.ts:222-231`).
- **FIXED:** no-sites settlement returns `NO_ENERGY_SITES` with `enablingTool: 'convert_field_to_energy'` (`diversified-enterprises.ts:490-497`).
- **STILL OPEN:** `ENERGY_ECONOMICS` solar 900,000¢/ac capital and 120,000¢/ac/yr revenue (7.5-yr payback), wind 1,400,000¢/ac and 160,000¢/ac/yr (`:72-80`). Seed-1 40-acre conversion needs 36,000,000¢ vs 10,000,000¢ cash → `INSUFFICIENT_FUNDS`; with cash injected, one-year `navDeltaCents: -13,200,000`.

**Fix (remaining economics only):** publish `affordableThisSeason`/`oneYearNavDeltaCents` in `get_enterprise_status`/`get_profit_levers`; add a low-capital lease/PPAs variant or recalibrate `ENERGY_ECONOMICS` (`diversified-enterprises.ts:72-80`). Requires an economic-data decision. No NAV or code fix needed.

---

## DA-5 — High — FIXED — Ancillary helpers and offer table wired

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` names `offFarmWageCents`, `ownerHourConflict`, `customWorkMarginCents`, `customWorkLateLiabilityCents`.

**Current code / evidence:** `src/farmbench/tools/registry/finance.ts:4-12` imports all four; they are wired at `:1911` (owner-hour conflict vs `ownerInjury` availability), `:1919-1923` (off-farm wage, injured owner earns nothing), `:1999-2006` (margin) and `:1995-1998` (late liability, posted as a `losses` debit at `:2088-2096` and reducing cash). `post_custom_offer` (`:1756-1808`) writes `custom_offer:`/`custom_work_licence` into `programsState.applications`, read by `record_ancillary_income` (`:1820-1883`). Dominance guard emits a high-severity notice and blocks earnings once the cap is exhausted (`:1944-1948, 2111-2128`). Probe: `post_custom_offer` + matching ancillary call → `OK`, `recordedCents: 9000`, `cappedCents: 11000`.

**Status:** FIXED since v2 remediation. Minor residual: posting one offer requires all later ancillary calls to carry a matching `offerId` (`finance.ts:1833-1869`); see stage-5 doc.

---

## DA-9 — Medium — STILL OPEN (partial fix) — Diversified levers still absent from observation window

**Intent:** `lat.md/tools.md#Agent tools#Observations` — a bounded `opportunities` list from the same catalog `get_profit_levers` publishes.

**Current code / evidence:** `buildObservation` slices to `MAX_OBSERVED_OPPORTUNITIES = 4` (`src/farmbench/engine/observe.ts:43, 1142-1149`). `visibleProfitOpportunities` now sorts by relevance (`src/farmbench/engine/profit-opportunities.ts:481-494`), but diversified levers get relevance 25 only when `extendedSystems.diversified` is already defined (`:391, 453-456`). Probe: day 1 and day 151-after-one-event observations both show `["poultry","crop","livestock_processing","herd"]`; `diversified` is `undefined` on day 1 and only `{events:1,...}` after an event, never in the opportunity list.

**Fix:** give `agritourism`/`energy`/`digester` relevance ≥34 before first use in `opportunityRelevance` (`profit-opportunities.ts:453-456`), and emit a zeroed `diversified` observation block unconditionally (`observe.ts:1199-1207`).

---

## DA-6 — Medium — FIXED — Enabling tool, non-crop status and observation all present

**Intent:** `lat.md/tool-domains.md#Tool domains#Work-order tools` and `lat.md/tools.md#Agent tools#Observations` emphasize enabling tools and compact observations.

**Current code / evidence:** `INSURANCE_REQUIRED` carries `enablingTool: 'enroll_non_crop_policy'` (`diversified-enterprises.ts:238-243`); `get_non_crop_insurance` reads the enrolled policy (`insurance.ts:490-591`); `get_insurance_status` decodes non-crop policies (`observe.ts:1045-1099`); a `diversified` observation block exists (`observe.ts:526, 1199-1207`). Probe confirmed all surfaces.

**Status:** FIXED. (The value of `get_non_crop_insurance` on a healthy policy is `NO_LOSS_RECORD`, not a status string — see stage-2 note; `get_insurance_status` is the status read.)

---

## DA-7 — Medium — STILL OPEN (mostly fixed) — Digester gate/caps fixed; economics and power hint residual

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — digester "gates on herd size"; `lat.md/land-water.md#Land, leases, and water#Farm utilities` — power seam.

**Current code / evidence:**
- **FIXED:** `SCALE_NOT_MET` returns `requiredHead`, `currentHead`, `navDeltaCents` and `enablingTool: 'buy_livestock'` (`src/farmbench/engine/diversified-enterprises.ts:549-561`); probe: `{requiredHead:100, currentHead:0, navDeltaCents:-2000000, enablingTool:'buy_livestock'}`.
- **FIXED:** per-day agritourism head (80) and owner-hour (8) caps (`:131-133, 244-277`); probe confirmed `CAPACITY_EXCEEDED`.
- **FIXED:** a `powerAvailable(state)` precondition exists (`:563-572`).
- **STILL OPEN:** digester economics capital 6,000,000¢ / revenue 400,000¢/yr / resale 3,600,000¢ (`:577-627`) → ~15-yr payback and −2,000,000¢ one-year NAV; unavailable on seed 1. Power enabling tool is misleading (NEW-1).

**Fix (remaining):** publish digester `paybackYears` in `get_profit_levers`; correct the power enabling tool (NEW-1); add a small-scale digester or recalibrate economics (economic decision).

---

## DA-10 — Low — FIXED — Non-crop renewal deadline emitted

**Intent:** `lat.md/tools.md#Agent tools#Observations` — deadlines include state-backed insurance dates.

**Current code / evidence:** `namedDeadlines` now iterates decoded `noncrop_policy:` applications and pushes `insurance_non_crop_renewal` with `enablingTool: 'enroll_non_crop_policy'` (`src/farmbench/engine/observe.ts:1734-1748`). It is horizon-filtered like other deadlines, so with the default `renewalDay: 365` it only appears late in the season — expected behavior.

**Status:** FIXED. No fix needed.

---

## DA-8 — Low — FIXED — No-sites code and fallback schema

**Current code / evidence:** no-sites settlement is `NO_ENERGY_SITES` with `enablingTool` (`diversified-enterprises.ts:490-497`); `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` including `focus` into every fallback schema (`src/farmbench/tools/input-schema-fallbacks.ts:18-24`).

**Status:** FIXED. No fix needed.

---

## NEW-1 — Medium — NEW — Misleading power enabling tool on build_digester

**Current code:** `buildDigester`'s power precondition returns `data: { reason: 'power_unavailable', enablingTool: 'report_grid_outage' }` (`src/farmbench/engine/diversified-enterprises.ts:563-572`). `report_grid_outage` **reports** an outage (`src/farmbench/tools/registry/operations.ts:685-702`), which makes power less available; it does not restore it. `powerAvailable` is false when the grid is down and no fuelled automatic-transfer generator exists (`src/farmbench/engine/power-system.ts:29-35`).

**Fix:** change the enabling tool to `buy_automation` with `assetKind: 'generator_auto_transfer'` (`src/farmbench/tools/registry/operations.ts:606-634`) and add a secondary hint `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:173-178`).

---

## NEW-2 — Low — NEW — Stale `@intentional-unwired` marker

**Current code:** `src/farmbench/engine/ancillary-income.ts:1` still says `// @intentional-unwired: gross math is shared with record_ancillary_income; other helpers in this module are public API only.` All named helpers are now wired in `src/farmbench/tools/registry/finance.ts:4-12, 1911-2006`.

**Fix:** update the comment to describe the wired helpers (or remove it) so future agents/tests do not treat the module as dead.

---

## Confirmed working (no fix needed)

- All diversified tools are registered, non-placeholder and phase `M/A/E` (status `*`), with usable fallback schemas and real ledger/state mutations: `offer_agritourism`, `convert_field_to_energy`, `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue`, `apply_digestate`, `get_enterprise_status`, plus the new `post_custom_offer` and `retire_enterprise` (`src/farmbench/tools/registry/diversification.ts:27-357`; `src/farmbench/tools/registry/finance.ts:1756-1808`).
- Season/head/owner-hour gates, standing-scaled gross and balanced labour postings for agritourism (`diversified-enterprises.ts:214-349`).
- Energy fields stop cropping through both `energyUse` and `enterpriseUse` (`src/farmbench/engine/agronomy.ts:440-441, 1025-1026`; `src/farmbench/engine/state/field-state.ts:171-173`).
- Structures (energy, digester) enter NAV and the 0.5 forced-liquidation haircut (`src/farmbench/engine/scoring.ts:176-179, 238, 325-340`).
- Digestate returns nitrogen via `applyNutrients` and adds residue (`diversified-enterprises.ts:686-719`; `src/farmbench/engine/soil.ts#applyNutrients`, `:456-465`). Probe: soil N 52.5 → 54.5.
- Once-per-year settlement stamping for energy and biogas (`diversified-enterprises.ts:482-540, 631-683`).
- Cumulative phase caps, real cash on every ancillary posting, `OK` status, and an actionable dominance notice (`finance.ts:1934-2168`).
- A profitable, crash-free seed-1 diversified year: opening 26,586,000¢ → terminal 31,801,753¢, **+5,215,753¢**, `profitable: true`, `completed`, 0 false-failure locks.
