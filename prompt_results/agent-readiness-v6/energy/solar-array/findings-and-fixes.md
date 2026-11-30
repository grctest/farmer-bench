# Findings and fixes — Solar array (`solar`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. The prior pack in this folder is **committed-artifact / historical** evidence only, never proof of current status. No runtime probe was run (no operator authorization); no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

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

## Resolved / now-fixed since the prior pack

- **SO-01 (prior Medium) — decommission liability has no discharge seam: RESOLVED (source-verified).** `retire_enterprise` `target:'energy'` (diversification.ts:675-747) sums `decommissionLiabilityCents`, caps payment by the `accounts_payable` balance and cash, posts one balanced release, clears `energyUse` on every converted field, removes the structures and the site records, and reports `releasedDecommissionLiabilityCents` / `decommissionCashPaidCents` / `unpaidDecommissionCents`. The prior "no consumer discharges it" claim does not reproduce.
- **EN-R1 — energy catalog, meter profiles and site cap are live (source-verified).** diversified-enterprises.ts:87, :92-100, :255, :264, :266.
- **EN-R2 — conversion, settlement and export tools are exposed once (source-verified).** diversification.ts:131-201, :203-241, :243-358; diversified-enterprises.ts:559-708, :765-773.

## Finding count

Open: **2** (both Low). Resolved/now-fixed: **3**. No Critical/High/Medium finding reproduces on current source.
