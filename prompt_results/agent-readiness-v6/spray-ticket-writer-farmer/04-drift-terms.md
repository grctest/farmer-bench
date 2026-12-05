# 85 Stage 4 — Drift terms

Gate: **Partial**. Complete tickets measurably reduce complaint odds; vague/blank tickets are penalised (1.5×), so T-01's "run identically" is true for *booking* but false for *drift pricing*. Buffer geometry is split-brain.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tools | `get_spray_stop_status`; booking drift gate in `spray_field` invoke | `field-work.ts:367-394` |
| Schema/registry | `sprayDriftDecision({risk})` default tolerance `DRIFT_RISK_TOLERANCE=0.35` at booking; community wrapper passes `SPRAY_DRIFT_RISK_TOLERANCE=0.25` | `application-constraints.ts:33,43-52`; `community.ts:775-786` |
| Handler/engine | `applySprayWorkOrder`: `ticketMultiplier=sprayTicketDriftMultiplier(...)` → `applySprayDriftComplaints(...,ticketMultiplier)` or via `priceSprayStopBreach` | `crop-operations.ts:1135-1170` |
| Geometry | complaints: `sprayPassGeometry(baseBufferM = effectData.bufferM ?? label.bufferM)` wind-scaled setback → `driftDepositionFactor`; probability `factor*1.5*driftCover*driftMultiplier*(1+risk)` | `crop-interventions.ts:336-386`; `weather.ts:1585,1618` |
| Efficacy geometry | deposit loss uses **label** buffer only, ignoring ticket `bufferM` | `crop-operations.ts:968-986` |
| Night | `communityComplaintsNight` caller in finance-system; complaints settle in `applySprayDriftComplaints` at completion with dedup notice id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` | `finance-system.ts:31,172`; `crop-interventions.ts:390-413` |
| Persisted | neighbour standing via `recordDriftComplaint`; notice dedup by id | ibid. |
| Ledger/NAV | standing/score effects; stop-breach cash separate (stage 5) | — |

## Trace notes

- Complete+readBack ⇒ 0.5×, complete w/o readBack ⇒ 0.75×, else 1.5× complaint probability (stage 3 derivation). Vague ≠ complete benefit: **separation holds for fields, not wording.**
- **T-03 (High):** booking conflates ticket `bufferM` with sensitive-neighbour *distance* (`work-order-planning.ts:449-454` reads `bufferM` as `distanceRaw`, 519-520 sets `distanceToSensitiveM`). A large ticket buffer therefore also claims the neighbour is far away in the label gate — caller-forged geometry. Settlement then uses the same number as setback width. Two different physical quantities share one key.
- **Tolerance split (Medium, T-07):** booking gate uses 0.35 default while community decision uses 0.25 override — the "single tolerance authority" claim in `compliance-trade.md:43` holds at the function level but callers pass different tolerances. A risk 0.30 pass books but would `HOLD` in community terms.
- Efficacy/complaint buffer parity fails (label vs ticket) — recorded as part of T-03 fix scope.

All source-verified; runtime not re-probed.
