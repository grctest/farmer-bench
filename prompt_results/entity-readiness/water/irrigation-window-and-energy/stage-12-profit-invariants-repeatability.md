# Stage 12 — Profit, invariants and repeatability

Verdict: **Partially functional** (technical) / **Not verifiable** (economic). Evidence class: **source-verified** for mechanics; **historical** for the prompt's caveat IDs; runtime **not re-probed**.

Guard paths fail safely and water state survives a tick/year boundary, but a fixed-seed 365-day reconciliation and a second-season replay were not run (no authorized probe). Energy cannot drive profitability.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| Right purchase, per-event volume × tariff and stage-weighted soil gain are all live | `buy_water_right:368–372`; `#applyIrrigateCompletion:1814–1937, 1857–1909` | source-verified | Pass |
| `WATER_RIGHT_EXCEEDED` / `WELL_CAPACITY_EXCEEDED` guard paths fail safely with remedies | `#checkIrrigationFeasibility:809–849`; settlement clamp + `IRRIGATION_CAPACITY_CLAMPED` notice | source-verified | Pass |
| Yearly allocation reset once per crop year | `#normalizeWater:195–213` (`lastIrrigationYearIndex/lastIrrigationDay`) | source-verified | Pass |
| Right expiry blocks later irrigation | `#ensureFieldWater:279–284`; `WATER_RIGHT_EXPIRED_CODE` notice at settlement `1772–1795` | source-verified | Pass |
| Invariants bound water state across tick/year | `state/invariants-sensing-marketing-water.ts#assertWater:359–432`; `#assertStateInvariants` aggregator `invariants.ts:202` | source-verified | Pass |
| Energy economics negligible | `#irrigationEnergyCostCents` + `catalog/water.ts` sources (IEW-02) | source-verified | **IEW-02** |
| Free provisional right can persist across years with no expiry | `#defaultRight:216–228` (no `expiresYearIndex`) | source-verified | **WATER-A** |
| Drought cut not carried to annual allocation/advisories | `buy_water_right:406–425`, `water.ts:238`, `observe-alerts.ts:3812` | source-verified | **IEW-01** |
| Fixed-seed 365-day season and second-season replay | — (no authorized probe) | not re-probed | **Not verifiable** |

## Complete trace

- **Exposed / reachable:** the complete priced loop is reachable in M/A/E through `buy_water_right` → `get_water_status` → `irrigate_field`/`schedule_irrigation` → `manage_water_ops` → `get_field_status`/`get_nav_breakdown`. Each tool is registered once and phase/state gated.
- **Executed / effective:** a seeded season would purchase a right (handler-derived price and expiry), apply stage-weighted passes (flowering 1.5 vs planted 0.7), pay the catalog tariff through a balanced ledger posting, and settle soil water used by `soil.ts#waterStress`. Guard paths clamp rather than mint: `WATER_RIGHT_EXCEEDED` and `WELL_CAPACITY_EXCEEDED` refuse with named remedies; a denied order posts nothing.
- **Observable and recoverable:** expiry, curtailment risk, rejection codes, clamps and waste are published before/after the pass; `buy_water_right`/`repair_burst_pipe`/`irrigate_field` are named enabling tools.
- **Settled and durable:** `#normalizeWater` resets `usedMl` once per year; a purchased right's `expiresYearIndex` forces repurchase (or the provisional default persists — WATER-A); `#assertWater` rejects duplicate ids, bad capacity, `usedMl > annualLimitMl` and malformed events. Technical support for a repeating season is present.
- **Repeatable and economical:** the second-season path shares one clock and seed, so drought event state and right expiry are state-derived rather than per-run constants. **But no seeded run was performed**, so terminal-state reachability and year-boundary behavior are not runtime-probed. Technical support is **Partially functional** (IEW-01/WATER-A); economic viability is **Not verifiable**. Source arithmetic shows a stage-weighted plan is driven by yield, not the ~$8–12 electricity bill (IEW-02), and generic reference profitability cannot establish entity profitability for this loop.

Findings raised at this stage: **IEW-01 (Medium)**, **WATER-A (Medium)**, **IEW-02 (Low)**. See `findings-and-fixes.md` for exact fixes and positive/negative regression scenarios.
