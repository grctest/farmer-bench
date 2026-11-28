# Findings and fixes — Wind turbine site (`wind`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### WI-01 — Decommission liability has no discharge seam (shared with solar) (Medium)

**Status:** open

**Evidence (source-verified):** `convertFieldToEnergy` books the 10% decommission payable (diversified-enterprises.ts:603-632); no consumer discharges it (:227,:401,:642,:699-703; invariants-extra.ts:261; diversification.ts:610,683). Source-verified absence.

**Exact fix:** Add `decommission_energy_site` in `src/farmbench/engine/diversified-enterprises.ts` with one ledger release and expose it once in `src/farmbench/tools/registry/diversification.ts`.

**Positive regression scenario:** Decommissioning a wind site clears energyUse, removes the structure and releases the payable once.

**Negative regression scenario:** A second call returns a specific non-destructive code and posts no cash.

### WI-02 — Published wind regime multipliers reach settlement only indirectly (Medium)

**Status:** open (partially resolved)

**Evidence (source-verified):** `REGIME_SOLAR_WIND` publishes wind multipliers drought 1.05 / wet 1.2 / heat 0.9 / cool 1.15 (weather.ts:1632-1637), applied to daily windMs at :1540/:1566. Settlement instead uses `windResourceMultiplier(windSeasonMeanMs(...))` = clamp(meanWindMs / 6, 0.4, 1.6) (diversified-enterprises.ts:140-145; diversification.ts:218-226; diversified-enterprises.ts:781-800). `lastSettledWindMultiplier` is now persisted (:868) and bounded by invariants (invariants-extra.ts:273-276), but is not published in `get_enterprise_status` (:540-563). Source-verified; the prior "no persistence" aspect is resolved.

**Exact fix:** Expose `lastSettledWindMultiplier` and `ENERGY_WIND_REFERENCE_MS` in `get_enterprise_status` in `src/farmbench/tools/registry/diversification.ts`, and add a regression forcing drought/wet/cool regimes and asserting the ordered generation response.

**Positive regression scenario:** A wet regime yields strictly more wind kWh than neutral and a heat regime strictly less, with the applied multiplier visible in status.

**Negative regression scenario:** Missing daily wind readings fall back to multiplier 1 and mint no generation.

### WI-03 — Cited symbol paths are stale; `energyKwhForDay` is correctly solar-only (Low)

**Status:** open

**Evidence (source-verified):** `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (diversified-enterprises.ts:105); `solarMjToday` lives in observe-views.ts:1889, not observe.ts (:797). `energyKwhForDay` exists but is not called for wind: the wind branch is `capacityKw * performanceRatio * 8760 * seasonWindMultiplier` at diversified-enterprises.ts:797-800. Source-verified doc drift.

**Exact fix:** Correct the prompt symbol table and state explicitly that `energyKwhForDay` must remain solar-only.

**Positive regression scenario:** A reader navigates to the live wind branch at diversified-enterprises.ts:797-800.

**Negative regression scenario:** No behavioural change; regression is documentation-only.

## Resolved / now-fixed since the prior audit

- **EN-R1 — Energy catalog, meter profiles and site cap are live** (source-verified): ENERGY_ECONOMICS solar 900,000/120,000 and wind 1,400,000/160,000 ¢/acre (diversified-enterprises.ts:87-88); ENERGY_METER_PROFILES solar 12 kW/PR 0.8, wind 6 kW/PR 0.35 (:98-99); MAX_ENERGY_SITES = 20 (:255); DIVERSIFIED_RESALE_SHARE = 0.6 (:264); DECOMMISSION_SHARE = 0.1 (:266).
- **EN-R2 — Field conversion, annual settlement and export tools are exposed once** (source-verified): convertFieldToEnergy refuses standing crop / duplicate conversion / cap / insufficient cash (diversified-enterprises.ts:559-602) and posts capital + liability (:603-647); settle_energy_contracts (diversification.ts:205-240) returns ALREADY_SETTLED (:765-773); sell_power_export ignores caller price/quantity args (diversification.ts:245-300).
- **WI-R3 — Wind settlement multiplier is now persisted and invariant-bounded** (source-verified): lastSettledWindMultiplier is stamped at diversified-enterprises.ts:868 and bounded at invariants-extra.ts:273-276; the public tool derives it from state weather (diversification.ts:218-226).

## Finding count

Open: **3**. Resolved/now-fixed: **3**.
