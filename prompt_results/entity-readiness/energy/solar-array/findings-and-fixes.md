# Findings and fixes — Solar array (solar)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## SO-01 — Decommission liability has no discharge or execution seam (Medium)

**Evidence:** `convertFieldToEnergy` posts capital and a 10% decommission payable to `losses`/`accounts_payable` (`diversified-enterprises.ts:604-632`). Searches find `decommissionLiabilityCents` only at creation, NAV delta, observation, invariant bounds and `diversifiedDecommissionLiabilityCents` (`:227,401,642,699-703`; `invariants-extra.ts:261`; `diversification.ts:610,683`). No decommission work order, tool or ledger discharge exists, so the payable persists indefinitely. Source-verified absence.

**Exact fix:** Add a `decommission_energy_site` engine handler in `src/farmbench/engine/diversified-enterprises.ts` that clears the field's `energyUse`, removes the structure, releases the liability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, and expose it once in `src/farmbench/tools/registry/diversification.ts`.

**Positive regression scenario:** Decommissioning a solar site removes its structure and liability exactly once and restores the field to cropping.

**Negative regression scenario:** Calling decommission twice, or on an unppledged site with no cash release, returns a specific non-destructive code and posts nothing.

## SO-02 — Energy structure condition derate reaches NAV via a different helper than cited (Medium)

**Evidence:** The prompt says `energyCapacityFactor` reaches `computeNav`/`computeDetailedNav`. In `scoring.ts#uptimeConditionAdjustment:902-914` the helper only derates automation assets under `state.extendedSystems.power`. Energy structures are priced by `structureNavBasisCents` (`scoring.ts:296-298`), which applies `(100-condition)/100` to resale value; decommission enters NAV through ledger `accounts_payable` (`scoring.ts:1185`). Both effects exist, but the cited path is wrong. Source-verified.

**Exact fix:** Correct the prompt/lat link to `src/farmbench/engine/scoring.ts#structureNavBasisCents`, or, if the intent is a single authority, make `structureNavBasisCents` call `energyCapacityFactor` for energy-site structures only.

**Positive regression scenario:** A storm-damaged solar structure (condition 60) loses 40% of its resale basis in NAV once.

**Negative regression scenario:** A healthy structure (condition 100) keeps full resale basis and no double derate from the automation uptime bucket.

## SO-03 — Cited symbol paths are partly stale (Low)

**Evidence:** `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (`diversified-enterprises.ts:105`) although the prompt calls it a private constant; `ENERGY_REVENUE_CENTS_PER_KWH` is private (`:103`). `solarMjToday` is computed in `engine/observe-views.ts:1845`, not `engine/observe.ts`, and published by `get_enterprise_status` (`tools/registry/diversification.ts:527-539`). Source-verified doc drift; no behavioural defect.

**Exact fix:** Update the prompt's symbol table to `observe-views.ts#solarMjToday` and describe `ENERGY_CONTRACTED_FLOOR_SHARE` as exported-but-not-callable from tools.

**Positive regression scenario:** A reader can navigate directly from the prompt to the live symbol.

**Negative regression scenario:** No runtime behaviour changes; regression is documentation-only.
