# Findings and fixes — biogas digester

All findings are **source-verified** against the current tree on 2026-12-29. No finding is marked runtime-probed. No High or Critical finding is open in current source.

Previously reported issues that are **resolved in current source** (not re-reported):

- Head-gate re-check at settlement: `settleBiogasRevenue` now returns `SCALE_NOT_MET` when the herd falls below 100 (`diversified-enterprises.ts:1481-1492`).
- Caller-supplied kWh/price on export (outside this entity) and the digester observation mislabel: `observe-views.ts:2633-2644` now publishes `digesterAnnualRevenueCents` from the installed record.
- Decommission-discharge seam: `retireDiversifiedEnterprise` discharges the payable once (`diversified-enterprises.ts:1724-1766`).

---

## F-BG-01 — `digesterNavDeltaCents()` disagrees with `computeNav` (Medium)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` (lines 1297-1306); `#buildDigester` response `data.navDeltaCents` (lines 1343, 1453).

**Observed:** `digesterNavDeltaCents()` returns `1,000,000 + 1,200,000 − 2,000,000 − 200,000 = 0`. It omits the digestate handling cost (`DIGESTATE_HANDLING_COST_CENTS_PER_KG`) and the inventory write-off when the lot is applied, and it is presented on the build response as the one-season NAV delta. Actual `computeNav`: the build alone drops 1,000,000¢; a full season with the lot applied drops `handlingCost + appliedValue` (≥1,000¢ at 100 head, 3,000¢ if all applied). The agent is told the asset is NAV-neutral when it is not.

**Fix:** make the delta state-derived in `digesterNavDeltaCents(head: number)` (or an internal `digesterOneSeasonNavDeltaCents(state)`), subtracting `Math.max(1, head * DIGESTATE_KG_PER_HEAD_PER_SEASON) * DIGESTATE_HANDLING_COST_CENTS_PER_KG` and — for the applied path — the digestate value that will be written off; publish a separate `immediateNavDeltaCents = Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) - DIGESTER_CAPITAL_CENTS - decommissionLiabilityCents` on `buildDigester` data. Keep one authority used by `buildDigester`, `get_enterprise_status` and any future observation field.

**Positive regression:** build at 150 head, settle once, apply the digestate lot to a field; assert `computeNav(after) − computeNav(before) === published navDeltaCents` (within rounding).
**Negative regression:** with the herd below 100, `buildDigester` and `settleBiogasRevenue` both return `SCALE_NOT_MET`, so no revenue can inflate a reported delta.

---

## F-BG-02 — `applyDigestate` bypasses manure setback and winter-spread gates (Medium)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (lines 1822-1940).

**Observed:** `applyDigestate` checks digester presence, field existence, energy-site status, duplicate same-day application and lot presence, then applies nitrogen directly. It never calls `manureSetbackCheck` (`manure-application.ts:722`), `isWithinProvisionalWinterManureBan` (`manure-application.ts:119`) or `manureWinterSpreadAssessment` (`manure-application.ts:281`), and records no violation or efficacy cut. `apply_manure` (`tools/registry/manure.ts:560`) and finished compost (`applyFinishedCompost` → `applySoilAmendment`) enforce these gates. Digestate is animal-manure-derived, so an agent can spread it in a winter ban or inside a water/well/house setback with no consequence.

**Fix:** route `applyDigestate` through the shared gates (call `manureSetbackCheck` with field distances/water class, check the winter rule from `state.clock` and any state-issued variance via `manureVarianceActive`, and consume the resulting efficacy factor / record the violation in the same shape as `apply_manure`). No caller boolean may open the gate; any caller-supplied flag is echoed as ignored.

**Positive regression:** applying digestate on a winter-ban day returns the same reduced-efficacy/violation outcome as `apply_manure` and persists it.
**Negative regression:** applying digestate outside the ban inside all setbacks applies full nitrogen and records no violation; an unknown caller-supplied exemption flag does not change the outcome.

---

## F-BG-03 — Observation never surfaces `apply_digestate` as the next enabling tool (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` `digesterStatus` (`enablingTool`, lines 594-596); `src/farmbench/engine/observe-views.ts` `energyExport.digesters[]` (lines 2628-2671); `src/farmbench/engine/observe-alerts.ts` (no digester alert).

**Observed:** `digesterStatus` reports the digestate lots and always sets `enablingTool` to `settle_biogas_revenue` once installed, never `apply_digestate`. The observation slice omits the lot entirely and has no digestate/alert row. `apply_digestate` is only discovered through a `NOT_SELLABLE` refusal from `byproductSaleGate` if the agent tries to sell the lot.

**Fix:** in `digesterStatus`, add `nextEnablingTool` (or set `enablingTool`) to `apply_digestate` when `digestateLots.some(lot => lot.quantity > 0)`; include the digestate lot in the `energyExport` slice; add an alert in `observe-alerts.ts` when a positive-quantity digestate lot exists.

**Positive regression:** after `settle_biogas_revenue`, `get_enterprise_status` reports `enablingTool: 'apply_digestate'` and the digestate lot, and an alert names the enabling tool.
**Negative regression:** with no digestate lot, `enablingTool` stays `settle_biogas_revenue`.

---

## F-BG-04 — `digesterStatus.enablingTool` reports `buy_livestock` after the herd gate is met (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`, lines 594-596.

**Observed:** `enablingTool: digester === undefined ? 'buy_livestock' : 'settle_biogas_revenue'`. When `gateMet === true` (herd ≥ 100) but no digester is installed, the next real enabling tool is `build_digester`, not `buy_livestock`.

**Fix:** resolve the hint in order: no digester → `head >= DIGESTER_MIN_HEAD ? 'build_digester' : 'buy_livestock'`; installed with a digestate lot → `'apply_digestate'`; installed, none → `'settle_biogas_revenue'`.

**Positive regression:** at 150 head and no digester, status returns `enablingTool: 'build_digester'`.
**Negative regression:** at 60 head, status keeps `enablingTool: 'buy_livestock'`.

---

## F-BG-05 — `settlementDueDay` is hardcoded and no settlement due date is enforced (Low)

**Where:** `diversification.ts:585` (`settlementDueDay: 365`); `diversified-enterprises.ts#settleBiogasRevenue` (no day gate).

**Observed:** the status field always publishes 365 rather than a constant/state-derived due day, and settlement is allowed on any day of the year (e.g. day 1). There is no "due" alert. An agent could read `settlementDueDay` as an enforced deadline.

**Fix:** derive the due day from a published constant (e.g. reuse `ENERGY_SETTLEMENT_DAYS` or a new `BIOGAS_SETTLEMENT_DUE_DAY`), and either enforce it or rename the field to `settlementWindowEndDay`/`settlementCadence: 'once-per-year'` so the observation is not misleading.

**Positive regression:** the status due day equals the published constant and matches `settleBiogasRevenue`'s accepting window.
**Negative regression:** a settlement attempt in a closed window (if enforced) returns a specific rejection and posts nothing.

---

## F-BG-06 — Silent-ignore / missing required field on the two argument-bearing settlement tools (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts` `settle_biogas_revenue` (lines 386-418) and `apply_digestate` (lines 420-460); `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (lines 520-640).

**Observed:**
1. `settle_biogas_revenue` ignores all args, and because `amountCents` is in the broad `markets` validation schema but not in the tool's declared schema, a caller-supplied amount passes AJV and is silently ignored (no `ignoredArgs` echo).
2. `apply_digestate` has no entry in `REQUIRED_TOOL_ARGS`, so an empty call passes validation and reaches the engine, returning `UNKNOWN_FIELD` instead of `VALIDATION_ERROR` naming `field_id`.

**Fix:** add `apply_digestate: [['fieldId', 'field_id']]` to `REQUIRED_TOOL_ARGS`; add a small `IGNORED_DIGESTER_PRICE_ARGS` echo list (`amountCents`, `revenueCents`, …) returned in `ignoredArgs` on `settle_biogas_revenue` (mirroring `settlePowerExport`).

**Positive regression:** an empty `apply_digestate` call returns `VALIDATION_ERROR` with path `field_id`; passing `amountCents` to `settle_biogas_revenue` returns the state amount and echoes `ignoredArgs`.
**Negative regression:** the payment remains `digester.annualRevenueCents` regardless of a caller value (unchanged).

---

## F-BG-07 — Retiring a digester strands residual digestate lots (Low)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (lines 1827-1833) and `#retireDiversifiedEnterprise` (lines 1798-1810).

**Observed:** retirement clears `digesters` but leaves positive-quantity digestate lots in `inventory`. `applyDigestate` refuses when `digesters.length === 0`, and `byproductSaleGate('digestate')` refuses all sale outlets (`NOT_SELLABLE`). The lot therefore remains in NAV with no disposal path.

**Fix:** either allow `applyDigestate` when a digestate lot exists (drop the digester-presence requirement, or allow a disposal-only path), or clear/zero residual digestate lots in `retireDiversifiedEnterprise` with a balanced ledger write-off.

**Positive regression:** retire a digester with a remaining digestate lot, then apply or dispose of the lot successfully.
**Negative regression:** with no digestate lot, `applyDigestate` still returns `INVENTORY_SHORT` with `enablingTool: 'settle_biogas_revenue'`.

---

## Severity rationale

- Medium (F-BG-01, F-BG-02): `digesterNavDeltaCents` is materially misleading as an economic signal; digestate application sidesteps the manure compliance framework shared by every other manure-derived application path.
- Low (F-BG-03 … F-BG-07): observation/status drift, a silent-ignore boundary gap and a post-retirement inventory strand; none create money, corrupt state or block the core loop.