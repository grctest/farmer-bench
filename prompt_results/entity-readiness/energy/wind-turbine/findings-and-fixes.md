# Findings and fixes — Wind turbine site (`wind`) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Retire path releases the payable once and clears site records; settlement multiplier persisted and invariant-bounded. Economic result: Economic viability not established; published regime multipliers reach settlement only indirectly.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`.

## Open findings

### WI-02 — Published wind regime multipliers reach settlement only indirectly; applied multiplier not in status (Medium)

**Status:** open (partially resolved)

**Evidence (source-verified):** `REGIME_SOLAR_WIND` publishes wind multipliers drought 1.05 / wet 1.2 / heat 0.9 / cool 1.15 (`weather.ts:1658-1661`), applied to daily `windMs` (`weather.ts:1565`). Settlement instead uses `windResourceMultiplier(windSeasonMeanMs(...)) = clamp(meanWindMs / 6, 0.4, 1.6)` (`diversified-enterprises.ts:140-146,781-784`; `diversification.ts:218-226`). `lastSettledWindMultiplier` is now persisted (`:868`) and invariant-bounded (`invariants-extra.ts:273-276`) — the prior "no persistence" aspect is resolved — but it is not published in `get_enterprise_status.energySiteStatus` (`diversification.ts:540-563`). Generation responds to regime through daily wind, but the exact applied settlement multiplier is not agent-visible. Source-verified; no cash mint or state corruption.

**Exact fix:** Add `lastSettledWindMultiplier` and `energyWindReferenceMs` to `energySiteStatus` in `src/farmbench/tools/registry/diversification.ts`, and add a regression forcing drought/wet/cool regimes asserting the ordered generation response.

**Positive regression scenario:** A wet regime yields strictly more wind kWh than neutral and a heat regime strictly less, with the applied multiplier visible in status.

**Negative regression scenario:** Missing daily wind readings fall back to multiplier 1 (`windSeasonMeanMs` :161) and mint no generation above the floor.

### WI-03 — Cited symbol paths are stale; `energyKwhForDay` is correctly solar-only (Low)

**Status:** open

**Evidence (source-verified):** `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (`diversified-enterprises.ts:105`); `solarMjToday` lives at `observe-views.ts:1620`, not `observe.ts` (:835 only declares it). `energyKwhForDay` exists (`:108-117`) but is not called for wind: the wind branch is `capacityKw * performanceRatio * 8760 * seasonWindMultiplier` (`diversified-enterprises.ts:797-800`). Source-verified documentation drift.

**Exact fix:** Correct the prompt symbol table and state explicitly that `energyKwhForDay` must remain solar-only.

**Positive regression scenario:** A reader navigates to the live wind branch at `diversified-enterprises.ts:797-800`.

**Negative regression scenario:** No behavioural change; regression is documentation-only.


## Resolved since the prior audit

- **WI-01 — decommission discharge seam: RESOLVED (source-verified).** `retire_enterprise` `target:'energy'` (`diversification.ts:675-747`) releases the payable once via a balanced ledger entry, clears `energyUse`, removes structures and site records, and reports released/paid/unpaid amounts. The prior "no consumer discharges it" claim does not reproduce.
- **WI-R3 — wind settlement multiplier persisted and invariant-bounded (source-verified).** `diversified-enterprises.ts:868`; `invariants-extra.ts:273-276`; `diversification.ts:218-226`.
- **EN-R1 — energy catalog, meter profiles, cap live (source-verified).** `diversified-enterprises.ts:88,99,255,264,266`.
- **EN-R2 — conversion/settlement/export tools exposed once (source-verified).** `diversification.ts:131-358`; `diversified-enterprises.ts:559-708,754-896`.

## Finding count

Open: **2** (1 Medium, 1 Low). Resolved/now-fixed: **4**. No Critical/High finding reproduces on current source.

- **Resolved:** WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: WI-02 remains Medium; applied multiplier absent from status. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
