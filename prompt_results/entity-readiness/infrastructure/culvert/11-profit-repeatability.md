# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable** - evidence class **source-verified** (arithmetic only; no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registration, inspection, repair, construct and status tools all registered |
| Reachable | PARTIAL | direct paid repair reachable; construct-work-order path blocked by schema (CU-CONSTRUCT-SCHEMA) |
| Executed | PASS where reached | handlers route to engine writers; Night/tick callers are wired |
| Effective | PASS | condition, service factors, field blocks and NAV move |
| Observable and recoverable | PASS | status/observation/notices publish state and next tool |
| Settled and durable | PASS | posted cash/ledger once; `assertStateInvariants` at night close and snapshot reads |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day run; economics are source-derived arithmetic only |

## Source-derived 365-day reconciliation (not a runtime result)

Persona for bookkeeping only: seed `nav-probe`, ruleset `realism_v1`, opening `standard` (no culvert in `OPENING_INFRASTRUCTURE`, so the agent registers one), horizon day 1..365 / `yearIndex 0`.

| Item | Authority | Arithmetic |
|---|---|---|
| Registration cash / NAV | `infrastructureRegistrationCostCents('culvert')` | −100,000c cash; structures NAV +100,000c at condition 100 |
| Annual due day | `infrastructureDueDay('culvert')` | day 120; overdue from `(yearIndex−origin)×365 + day − 120` |
| Inspection | `inspectInfrastructureAsset` | no cash posting; risk `0.3×conditionLoss + 0.002×overdue`, cap 0.95 |
| Night failure | `advanceInfrastructureNight` | risk `0.2×conditionLoss + 0.002×overdue`, cap 0.9; −15 condition on new failure |
| Failed asset NAV | `infrastructureAssetNavValueCents` | at 85%: `85,000 − 15,000 = 70,000c` (30,000c below 100,000c) |
| Paid repair | `repairInfrastructureAsset` | −15,000c cash (`repairs`/`cash`), condition → 100, NAV → 100,000c |
| Construct repair | `applyInfrastructureConstruction` | +10 condition, 0 cash; requires a complete bound work order |
| Storm damage | `applyStructureWeatherDamage` | −up to 40 condition per event (≤20 → failed) |
| Flood damage | `applyFloodAssetExposure` | −up to 15 (+10 runoff) condition per event |
| Service loss | `INFRASTRUCTURE_SERVICE_DERATES.culvert` | failed → 0.55 drainage factor (tile-drained fields), persisted |
| Avoided loss | `drainedWaterloggingFactor` → agronomy | no fixed-seed yield/quality delta measured |

Technical support is source-wired for one year; economic viability is **not established**. Nothing here proves a dispatcher path succeeds or that any seed is profitable; generic reference profitability is not entity profitability.

## Repeatability and invariants

- **Second year.** `infrastructureOverdueDays` uses the persisted `lastInspectedYearIndex`/`registeredYearIndex` origin, so due day, condition and `failed*` history carry across `clock.advancePhase`'s day-365 → `yearIndex+1` roll; `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex` reset the once-per-year notice suppression. **source-verified**
- **Tick/phase/year durability.** `assertStateInvariants` calls `assertInfrastructureState` (invariants.ts:233) at night close and on snapshot reads; `runTick` runs systems in `CANONICAL_SYSTEM_ORDER` and then checks invariants (`tick.ts#runTick`). **source-verified**
- **Guard paths.** Duplicate id, unknown field, full inventory, insufficient cash, unbound construct order and unknown asset all return specific codes with the original state unchanged. **source-verified**
- **Not re-probed.** No fixed-seed dispatcher run, no `bun test`, no full check chain and no live model provider were executed by operator instruction. Runtime success, a profitable seed and harness-fault absence are not claimed.

## Findings

- Economic viability cannot be rated from source alone; this is recorded as a verification limit, not a defect. Carried-in defects that affect repeatability are in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
