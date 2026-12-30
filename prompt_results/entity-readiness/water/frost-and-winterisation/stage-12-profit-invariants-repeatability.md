# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season using irrigation hazards; repeat a second
season to prove expiry/drought/burst persistence; prove guard paths fail safely.
Report technical support and economics separately.

## Economic reconciliation (source-derived only)

Fixture recorded: seed `frost-audit-05`, standard ruleset, canonical
`buildStartingState` opening, 365 days ×2 seasons. **No runtime probe was run**,
so these are unit arithmetic, not realised profit.

- Right purchase (40-acre `domestic_well`, 1 year):
  `25×2,500 + 150×100 + 40×1,000 = 117,500¢`. River surface:
  `80×2,500 + 420×100 + 40,000 = 282,000¢`.
- Energy for a 100 mm × 40-acre pass: 16.187 ML × 1.8 kWh/ML ÷ 0.65 ≈ 44.8 kWh;
  at 12¢/kWh ≈ 538¢ (surface tariff 11¢, reclaimed 10¢).
- Frost-protection arm: 18,000¢ per protected night (max 4 fields/night).
- Winterisation close-out: 6,000¢ vs burst repair 65,000¢ (asymmetric by design;
  the 21-day irrigation outage widens the gap).
- Stage weight (1.5 corn flowering) changes effective water (yield value), not
  the cash charge.
- Yield gained vs cost is not computable from source alone without a run; the
  report does not claim entity profitability.

## Repeatability and guards (source-verified)

- **Right expiry:** `acquireWaterRight` sets `expiresYearIndex = year +
  max(1, years)`; `ensureFieldWater` returns `undefined` after expiry; NAV drops
  the expired right (`waterRightCapitalCents`). A re-buy carries `usedMl`
  clamped to the new limit.
- **Year boundary:** `normalizeWater` zeroes `usedMl` per year on write; the
  read-side staleness is FW05-01.
- **Drought state:** `droughtSeverityForState` reads persisted active events;
  weather (`weatherForRunDay`) is seed/year deterministic.
- **Burst history:** `burstUntilDay` persisted; Night's `BURST_PIPE` notice is
  once per field-year; `burstIrrigationRepairOnceKey` is year-scoped, so a new
  year can burst again.
- **Frost/harvest guards:** `frostPlantingGate`, `frostHarvestGateForField`,
  `frostGuardActiveOn` read persisted state; guard paths fail safely (no
  right → `NO_WATER_RIGHT`; exceeded → `WATER_RIGHT_EXCEEDED`; well capacity →
  `WELL_CAPACITY_EXCEEDED`; saturated → `SOIL_SATURATED`; burst →
  `PIPE_BURST_ACTIVE`; insufficient funds → no mutation).
- **Invariants:** `runTick` calls `assertStateInvariants` each tick
  (`engine/tick.ts:122`), which includes `assertWater` and `assertWaterOpsState`
  plus `optionalDate` for the winterisation fields. The persisted burst stamp is
  not separately bounded above 365 (derived values stay in range in practice).
- **Money mint check:** every charge is a balanced ledger pair; `repair_burst_pipe`
  cannot double-charge after Night; `buy_water_right` rejects a zero/negative
  price and an unsafe-integer total.

## Result split

- **Technical support:** source-verified end-to-end hazard chain; two Medium and
  four Low defects (see findings); no Critical/High blocker.
- **Economic viability:** **not established** — no fixed-seed dispatcher run.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| 365-day terminal run | not executed | **not verified** |
| Second-season persistence (source) | expiry, `usedMl` rollover, year-scoped burst keys | pass (read-side caveat FW05-01) |
| Guard paths fail safely | stage 3 rejection codes | pass |
| Invariants per tick | `runTick` → `assertStateInvariants` | pass |
| No money mint | balanced ledger, once-keys, safe-integer guard | pass |
| Technical vs economic separation | explicitly separated above | pass |

## Status

Evidence class: `source-verified` (runtime not probed). Outcome: technically
functional; repeatability runtime **not verified**.

