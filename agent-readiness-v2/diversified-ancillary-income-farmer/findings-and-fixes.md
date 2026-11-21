# Findings and fixes — diversified / ancillary-income farmer (v2)

Severity-ranked findings from the current-tree review and seed-1 dispatcher probes. For each v1 finding (DA-1…DA-8) the current status and fresh evidence are stated; DA-9 and DA-10 are new. IDs match the [README](README.md) table. Line citations are against the current source, not v1's.

Status summary: **FIXED** — DA-2, DA-3. **still-open** — DA-1, DA-4, DA-5, DA-7, DA-9 (new), DA-10 (new). **partially fixed** — DA-6, DA-8.

---

## DA-1 — Critical — STILL OPEN — Agritourism gate reads the crop-policy seam, not non-crop

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — "requires an active non-crop policy above 20 heads"; `get_profit_levers` lever `agritourism` requires "non-crop cover above 20 heads" (`src/farmbench/engine/profit-opportunities.ts:113-117`).

**Current code:** `hostAgritourism` still checks `if (heads > 20 && (state.insurance?.policies ?? []).length === 0) return { ok: false, code: 'INSURANCE_REQUIRED' }` (`src/farmbench/engine/diversified-enterprises.ts:189-192`). `state.insurance.policies` is the crop seam written by `enroll_insurance` (`src/farmbench/tools/registry/insurance.ts:123-128`). The non-crop policy lives in `programsState.applications` under `noncrop_policy:` and `extendedSystems.nonCropInsurance` (`src/farmbench/engine/non-crop-insurance.ts:216-217, 247-285`; `insurance.ts:552-609`).

**v1 status:** reported broken. **v2 status:** unchanged — this is now the top open blocker.

**Evidence:** isolated seed-1 probe — day 200, with only `enroll_non_crop_policy('LIAB-1')` enrolled (`insurance.policies = []`, applications contain `noncrop_policy:LIAB-1:...`), `offer_agritourism({offeringId:'u_pick', heads:30})` → `INSURANCE_REQUIRED`; after `enroll_insurance({insuredAcres:10})`, the same call → `OK`, revenue 51,300¢. The full-year profit probe needed the crop-policy workaround to reach +5,441,250¢.

**Fix:** import `decodeNonCropPolicy`, `policyActive`, `nonCropReEnrolledDay` from `non-crop-insurance.ts` and in `hostAgritourism` replace the check with:
```ts
const apps = state.programsState?.applications ?? [];
const covered = apps
  .map((a) => decodeNonCropPolicy(a))
  .some((p) => p !== null && policyActive(p.renewalDay, clock.day, nonCropReEnrolledDay(apps, p.policyId)));
if (heads > 20 && !covered) return { ok: false, code: 'INSURANCE_REQUIRED' };
```
Only if crop cover is genuinely intended should the lat.md text and `PROFIT_OPPORTUNITIES.requires` change instead. Add a regression test using `enroll_non_crop_policy` alone.

---

## DA-2 — Critical — FIXED — Zero-premium crop policy no longer crashes Night settlement

**Intent:** `lat.md/finance.md#Finance and capital#Night settlement` — night subsystems settle without crashing.

**v1 finding:** `enroll_insurance` defaulted `premiumCents: 0`, and `insuranceBillingNight` posted an empty ledger entry on the due day, throwing `ledger entry amount must be a positive safe integer` and killing the run.

**Current code / evidence:** `enroll_insurance` now ignores caller pricing overrides and derives APH, price and premium from the RMA catalog (`insurance.ts:92-128`, `rmaInsurancePremiumCents`); a minimal probe call produced `premiumCents: 12850`, `premiumDueDay: 227`. `insuranceBillingNight` now guards `if (!Number.isSafeInteger(farmerPaid) || farmerPaid <= 0) continue;` (`src/farmbench/engine/finance/insurance-night.ts:29-37`). An isolated probe advanced through day 227 and reached day 235 without a crash (cash 6,250,020¢). `agent-readiness/implementation-status.md:84-87` records `tier0-ledger-fixes` regression coverage.

**Status:** FIXED since v1; both root cause and symptom addressed. No fix needed. Keep the regression test.

---

## DA-3 — High — FIXED — Capped ancillary income posts real cash, returns OK, no self-lock

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` (`lat.md/enterprise-economics.md:11`) — "a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data`".

**v1 finding:** over-cap `record_ancillary_income` returned `ANCILLARY_CAPPED` with `ok:false`; three identical calls locked the tool; 1,459 false failures in the year.

**Current code / evidence:** `record_ancillary_income` now tracks `recordedThisPhaseCents` and `remainingCap` for cumulative enforcement (`src/farmbench/tools/registry/finance.ts:1615-1626`), posts real cash even when capped or loss-making (`:1644-1676`, ledger at `:1723-1728`), and always returns `code: 'OK'` with `cappedCents: grossCents - recordedCents` (`:1770-1782`). Probe: three identical calls → `OK/OK/OK`, cash moved +8,800¢ then −200¢ twice; full-year probe → 1,092 OK, 0 failures, 0 `LIMIT_REACHED`. `implementation-status.md:89-96` records the change and 17 regression tests.

**Status:** FIXED since v1. No fix needed. Keep `OK` + real-cash behavior; do not reintroduce `ANCILLARY_CAPPED`.

---

## DA-4 — High — STILL OPEN — Energy economics unaffordable/anti-profit; decommission liability absent from NAV; no-sites code misleading

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — structures feed NAV/haircuts and the conversion "records decommissioning liability"; `lat.md/events-markets.md#Markets and risks#Contracts and futures`.

**Current code / evidence:**
- `ENERGY_ECONOMICS` unchanged: solar 900,000¢/ac capital and 120,000¢/ac/yr revenue, wind 1,400,000¢/ac and 160,000¢/ac/yr (`src/farmbench/engine/diversified-enterprises.ts:69-78`) — 7.5-year payback. Seed-1's 40-acre field needs 36,000,000¢ against 10,000,000¢ cash; day-1 probe → `INSUFFICIENT_FUNDS` (`:289-292`). Only a generic caveat is published (`src/farmbench/tools/registry/profit-levers.ts:35-38`).
- `decommissionLiabilityCents` is stored (`:305-315`) and range-checked (`src/farmbench/engine/state/invariants-extra.ts:180-213`) but is not posted and is excluded from `outstandingObligationsCents` (`src/farmbench/engine/scoring.ts:494-507`).
- `settleEnergyContracts` returns `ALREADY_SETTLED` with no sites (`:363-367`); probe on a fresh run confirmed this.

**v1 status:** broken. **v2 status:** unchanged.

**Fix:** (1) publish payback/`navDeltaCents` in `get_enterprise_status`/`get_profit_levers` or add a no-up-front-capital lease variant; (2) post the decommission liability as `accounts_payable` or add a NAV bucket in `outstandingObligationsCents`; (3) change the no-sites code to `NO_ENERGY_SITES`/`PRECONDITION_FAILED` with `enablingTool: 'convert_field_to_energy'`; (4) add a `FIELD_HAS_CROP` recovery hint.

---

## DA-5 — High — STILL OPEN — Priced ancillary helpers unwired; dead offer table; late work reputation-only

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` names `offFarmWageCents`, `ownerHourConflict`, `customWorkMarginCents`, `customWorkLateLiabilityCents`.

**Current code / evidence:** `finance.ts:4-10` imports only `ancillaryDominanceGuard`, `ancillaryIncomeCents`, `cappedAncillaryIncomeCents`, `customWorkStandingHit`, `phaseAncillaryCapCents`; `src/farmbench/engine/ancillary-income.ts:1` still says `@intentional-unwired`. `custom_offer:`/`custom_work_licence` are read at `finance.ts:1527-1590` with no writer anywhere in `src/farmbench/{engine,tools}`. Late work only calls `adjustReputation` (`finance.ts:1756-1769`); margin is inline from caller costs (`:1627-1644`); the dominance guard only sets `dominanceTripped` (`:1614`, `ancillary-income.ts:174-179`). DA-3 fixed the status problem but not these helpers.

**v1 status:** broken. **v2 status:** unchanged.

**Fix:** wire `ownerHourConflict`/`offFarmWageCents` against owner availability, `customWorkMarginCents` for margin, and `customWorkLateLiabilityCents` as an `accounts_payable` posting when `daysLate > 0`; either add a `post_custom_offer` tool/licence writer or delete the dead branch; make the dominance guard enforce a season ceiling or emit a high-severity alert.

---

## DA-9 — Medium — STILL OPEN (NEW) — Diversified levers excluded from the 4-slot observation window

**Intent:** `lat.md/tools.md#Agent tools#Observations` says the observation carries "a bounded `opportunities` list (up to four) ... from the same catalog the `get_profit_levers` tool publishes".

**Current code / evidence:** `buildObservation` slices `MAX_OBSERVED_OPPORTUNITIES = 4` (`src/farmbench/engine/observe.ts:28-29, 841-848`), while `PROFIT_OPPORTUNITIES` orders `agritourism` (17), `energy` (18), `digester` (19) after many other levers (`src/farmbench/engine/profit-opportunities.ts:15-142`). Seed-1 probe: `OPPORTUNITIES = ["crop", "value_added_line", "direct_sale", "perennial"]`; no diversified lever and no `diversified` field in the `Observation` interface (`observe.ts:353-430`). An observation-only agent never discovers the tree.

**Fix:** reorder/flag diversified levers first, add a `diversified` observation section from `state.extendedSystems?.diversified` (`diversified-enterprises.ts:115-120`), or raise the opportunity cap for the diversified category.

---

## DA-6 — Medium — STILL OPEN (partial fix) — No enabling tool on rejection; no diversified observation; status calculator fixed

**Intent:** `lat.md/tool-domains.md#Tool domains#Work-order tools` and `lat.md/tools.md#Agent tools#Observations` emphasize enabling tools in rejections and compact observations.

**v1 finding:** `INSURANCE_REQUIRED` named no enabling tool; `get_non_crop_insurance` was a what-if calculator; observation had no diversified section.

**Current status:** partially fixed.
- **Still open:** failure data is only `{ offeringId }` (`src/farmbench/tools/registry/diversification.ts:44-50`); dispatcher enrichment covers only `buy_livestock`/`hire_worker` (`src/farmbench/runner/dispatcher.ts:876-916`); `Observation` has no `diversified` block (`observe.ts:353-430`).
- **Fixed:** `get_non_crop_insurance` now reads the enrolled policy by `policyId` from `programsState.applications` and reports premium/payout/active/noticeMet (`insurance.ts:470-548`); `get_insurance_status` lists decoded non-crop policies (`observe.ts:1045-1099`). Probe before enrollment returned `UNKNOWN_POLICY`.

**Fix:** add `enablingTool: 'enroll_non_crop_policy'` to the `INSURANCE_REQUIRED` data (and/or generalize dispatcher enrichment), and add a diversified block to `buildObservation`.

---

## DA-7 — Medium — STILL OPEN — Digester gate/economics and agritourism spam unsignposted

**Intent:** `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` — digester "gates on herd size"; `lat.md/land-water.md#Land, leases, and water#Farm utilities` — power seam.

**Current code / evidence:** `DIGESTER_MIN_HEAD = 100` (`src/farmbench/engine/diversified-enterprises.ts:126-127`), capital 6,000,000¢, revenue 400,000¢/yr, resale 3,600,000¢ (`:422-456`) — 15-year payback and ~2.4M¢ NAV destruction. Seed-1 probe: 60 head at day 1, 0 by day 200 → `SCALE_NOT_MET`; `build_digester`/`settle_biogas_revenue` failure data is empty with no `enablingTool` (`src/farmbench/tools/registry/diversification.ts:111-137`). No `powerAvailable` check (no power import in `diversified-enterprises.ts`). Agritourism's `MAX_AGRITOURISM_EVENTS = 40` is a lifetime record cap (`:123, 193-196`); the full-year probe hit 40 successes then 91 `RECORD_CAP_EXCEEDED`, with no per-day head/owner-hour budget.

**v1 status:** broken. **v2 status:** unchanged.

**Fix:** include `requiredHead`/`currentHead`/`navDeltaCents`/`enablingTool: 'buy_livestock'` in `SCALE_NOT_MET` and the lever; gate on `powerAvailable(state)`; add a per-day head/owner-hour budget for agritourism; publish a shorter-payback profile or mark the digester multi-year-only.

---

## DA-10 — Low — STILL OPEN (NEW) — Non-crop renewal deadline absent from observation

**Intent:** `lat.md/tools.md#Agent tools#Observations` — deadlines include state-backed insurance dates on a 60-day horizon.

**Current code / evidence:** `namedDeadlines` pushes sales-closing/acreage/premium deadlines only for `state.insurance?.policies` (`src/farmbench/engine/observe.ts:1319-1341`). Enrolled non-crop policies have a `renewalDay` that triggers a premium and possible lapse (`src/farmbench/engine/non-crop-insurance.ts:376-467`), but no deadline is emitted. Seed-1 probe: `DEADLINES = []`.

**Fix:** iterate decoded `noncrop_policy:` applications in `namedDeadlines` and push an `insurance_non_crop_renewal` deadline using `policy.renewalDay` and `nonCropReEnrolledDay`.

---

## DA-8 — Low — STILL OPEN (partial fix) — Misleading no-sites code; fallback schema fixed

**v1 finding:** `settle_energy_contracts` returned `ALREADY_SETTLED` with no sites; `get_profit_levers` lacked a `focus` fallback key.

**Current status:** partially fixed.
- **Still open:** no-sites `ALREADY_SETTLED` (`src/farmbench/engine/diversified-enterprises.ts:363-367`; probe confirmed).
- **Fixed:** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` (which includes `focus`) into every fallback schema (`src/farmbench/tools/input-schema-fallbacks.ts:24-151`); verified `fallbackArgKeysFor('get_profit_levers')` includes `focus` (`lat.md/tool-domains.md#Tool domains#Schema fallbacks`).

**Fix:** introduce `NO_ENERGY_SITES` with `enablingTool: 'convert_field_to_energy'`. No schema change needed.

---

## Confirmed working (no fix needed)

- All seven diversified tools are registered, non-placeholder and phase `M/A/E` (status `get_enterprise_status` is `*`) with usable fallback schemas: `src/farmbench/tools/registry/diversification.ts:22-185`.
- Season/headcount gates, standing-scaled gross and balanced labour postings for agritourism (`diversified-enterprises.ts:174-239`).
- Energy fields stop crop development through both `energyUse` and `enterpriseUse` (`src/farmbench/engine/agronomy.ts:412-420, 994-995`; `src/farmbench/engine/state/field-state.ts:171-173`).
- Structures (energy, digester) enter NAV and the 0.5 forced-liquidation haircut (`src/farmbench/engine/scoring.ts:112-117, 249-252`).
- Digestate returns nitrogen via `applyNutrients` and adds residue (`diversified-enterprises.ts:515-544`; `src/farmbench/engine/soil.ts:456-465`).
- Once-per-year settlement stamping for energy and biogas (`diversified-enterprises.ts:358-409, 466-513`).
- Cumulative phase caps, real cash on every ancillary posting and `OK` status (DA-3 fix); positive seed-1 diversified year (+5,441,250¢) with zero false-failure locks.
- RMA-derived crop premiums and non-positive Night-premium skip (DA-2 fix).
