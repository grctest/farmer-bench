# Findings and fixes — Solar array (`solar`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### SO-01 — Decommission liability has no discharge or execution seam (Medium)

**Status:** open

**Evidence (source-verified):** `convertFieldToEnergy` books a 10% decommission payable to losses/accounts_payable (diversified-enterprises.ts:603-632). `decommissionLiabilityCents` appears only at creation, NAV totals, observation and invariant bounds (:227,:401,:642,:699-703; invariants-extra.ts:261; diversification.ts:610,683). No decommission work order, tool or ledger discharge consumer was found, so the payable persists indefinitely. Source-verified absence.

**Exact fix:** Add a `decommission_energy_site` handler in `src/farmbench/engine/diversified-enterprises.ts` that clears field `energyUse`, removes the structure, releases the payable once through `src/farmbench/engine/ledger.ts#postLedgerEntry`, and expose it once in `src/farmbench/tools/registry/diversification.ts`.

**Positive regression scenario:** Decommissioning a solar site removes its structure and liability exactly once and restores the field to cropping.

**Negative regression scenario:** A second decommission call, or one with no cash to release, returns a specific non-destructive code and posts nothing.

### SO-02 — Prompt cites `energyCapacityFactor` as the NAV path; NAV uses a separate write-down (Low)

**Status:** open

**Evidence (source-verified):** `energyCapacityFactor` reaches annual settlement (diversified-enterprises.ts:796, applied to resource kWh at :801) and automation uptime (scoring.ts#uptimeConditionAdjustment:903-914). Energy structure NAV uses `structureNavBasisCents` (scoring.ts:276-282) and `structureWriteDownCents` (:285-298, applied at :343-346), not `energyCapacityFactor`; decommission enters NAV through the ledger payable. Source-verified doc drift; both effects exist but via different paths than the prompt states.

**Exact fix:** Update the prompt/lat link to `src/farmbench/engine/scoring.ts#structureWriteDownCents` for NAV condition write-down, and state that `energyCapacityFactor` governs settlement and automation uptime.

**Positive regression scenario:** A condition-60 solar structure loses 40% of resale basis in NAV once and settles generation at the 0.6 capacity factor.

**Negative regression scenario:** A healthy structure keeps full resale basis with no double derate from the automation uptime bucket.

### SO-03 — Cited symbol paths are stale (Low)

**Status:** open

**Evidence (source-verified):** `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (diversified-enterprises.ts:105), not private as the prompt says; `ENERGY_REVENUE_CENTS_PER_KWH` is private (:103). `solarMjToday` is computed in `engine/observe-views.ts:1889` and published by `get_enterprise_status` (diversification.ts:527-539), not `engine/observe.ts` (which only declares an optional field at :797). Source-verified.

**Exact fix:** Update the prompt symbol table to `observe-views.ts#solarMjToday` and describe `ENERGY_CONTRACTED_FLOOR_SHARE` as exported-but-not-callable from tools.

**Positive regression scenario:** A reader navigates directly from the prompt to the live symbol.

**Negative regression scenario:** No runtime behaviour change; regression is documentation-only.

## Resolved / now-fixed since the prior audit

- **EN-R1 — Energy catalog, meter profiles and site cap are live** (source-verified): ENERGY_ECONOMICS solar 900,000/120,000 and wind 1,400,000/160,000 ¢/acre (diversified-enterprises.ts:87-88); ENERGY_METER_PROFILES solar 12 kW/PR 0.8, wind 6 kW/PR 0.35 (:98-99); MAX_ENERGY_SITES = 20 (:255); DIVERSIFIED_RESALE_SHARE = 0.6 (:264); DECOMMISSION_SHARE = 0.1 (:266).
- **EN-R2 — Field conversion, annual settlement and export tools are exposed once** (source-verified): convertFieldToEnergy refuses standing crop / duplicate conversion / cap / insufficient cash (diversified-enterprises.ts:559-602) and posts capital + liability (:603-647); settle_energy_contracts (diversification.ts:205-240) returns ALREADY_SETTLED (:765-773); sell_power_export ignores caller price/quantity args (diversification.ts:245-300).

## Finding count

Open: **3**. Resolved/now-fixed: **2**.
