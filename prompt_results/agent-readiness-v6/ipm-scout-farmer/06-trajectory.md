# Stage 6 — Trajectory (resistance)

| Element | Evidence (source-verified) |
|---|---|
| Tool/schema | No dedicated trajectory tool; resistance surfaced in scout_field (resistance, resistanceLimit :893-894) and get_field_status/observation alerts |
| Live caller (completed orders) | fieldMoaResistance (agronomy.ts:603-690): iterates completed sprays in workOrders order, per-mode map, streak resets on mode change (:659), underdose from label vs rate (:663-670), tankMixConflict from firstTankMixConflict (:671-675), increments via resistanceFactorAfterSpray (application-constraints.ts:1805-1826: +0.15 underdose, +0.1*(streak-1) at/after trip 2, +0.05 tankmix). Mechanical weed passes relieve −0.1 each mode (:638-650) |
| Projection | projectResistanceTrajectory (pests.ts:1192-1227): streak is a single counter incremented across all seasons/uses, never reset — re-running same mode each season compounds faster than live rotation logic; used live only for prior-year seeding in fieldMoaResistance (:610-623) with seasons=sprays.length, usesPerSeason=1, and underDosed/tankMix flags taken **only from first prior spray** (:615) |
| Gate thresholds | Booking gate: sprayResistanceDecision blocked ≥0.9 (field-work-resistance.ts:22-33) → RESISTANCE_LIMIT. Settlement cap: fieldPestQuality call caps resistance at 0.5 (agronomy.ts:1603 Math.min(0.5,…)) — different ceilings for gate vs quality, by design but undisclosed in scout advice except resistanceVisiblePressure helper |
| Recorded mode authority | withRecordedSprayMode stamps productMode onto effectData at booking (field-work-resistance.ts:36-69, called field-work.ts:441); fieldMoaResistance falls back sprayModeOfAction→productId (agronomy.ts:469-479) |
| Night caller | Night agronomy calls fieldMoaResistance each tick (:1603); invariants import it (state/invariants.ts:645) |
| Persisted | Derived from completed workOrders (durable across ticks/years via priorYearSpraysByMode); no separate resistance field to drift |
| Observation | observe-alerts.ts:2141 reads fieldMoaResistance for alerts |
| Ledger/NAV | Indirect via efficacy/quality |
| file:symbol | agronomy.ts#fieldMoaResistance; pests.ts#projectResistanceTrajectory; application-constraints.ts#resistanceFactorAfterSpray, #RESISTANCE_SAME_MODE_TRIP |
| Evidence | source-verified |
| **Gate verdict** | **Partial** — live completed-order truth is real and rotation resets streak (:659), but prior-year seeding applies first-spray flags to all prior seasons and projection streak semantics diverge from live reset (M-40-4). A projection with no live *user-facing* caller: grep shows only agronomy seeding + pests internal — agent cannot request a forward trajectory tool |
