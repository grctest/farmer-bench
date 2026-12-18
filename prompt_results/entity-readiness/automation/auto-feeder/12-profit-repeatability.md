# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** (no fixed-seed run was executed; source-derived arithmetic below can prove a negative result) — evidence class **source-verified** for constants and invariants, **historical** for any prior economic claim.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Same registrations as stages 1–11. |
| Reachable | PARTIAL | Purchase is blocked by the provider schema (AF-C1). |
| Executed | PASS | Night loop, effect, wear and service are live. |
| Effective | PASS | Feed reserve moves and is consumed. |
| Observable and recoverable | PARTIAL | See stage 9. |
| Settled and durable | PASS | `assertStateInvariants` validates automation assets, rules and the last Night log. |
| Repeatable and economical | FAIL | Published arithmetic is net-negative while executing; no run was performed to establish a positive case. |

## Arithmetic reconciliation (source-derived, one feeder, one year)

Inputs, all source constants: capital 2,500,000¢ (`automation-profiles.ts` line 63); annual maintenance 180,000¢ (line 64); repair per wear point = 1,800¢ (line 178 ÷ 100); labour still required 0.5 h/day at 1,800¢/h (`direct-channels.ts` line 7); saved hours 1.5 h/day; the engine credits the **net** 1.0 h/day to capacity.

| Line | Executing every Night | Idle, unbound or worn out |
|---|---:|---:|
| Capacity benefit credited (1.0 h × 1,800¢ × 365) | 657,000 | 657,000 |
| Annual maintenance | −180,000 | −180,000 |
| Repair for 365 wear points (1,800¢ each) | −657,000 | 0 |
| Nightly hands charge (0.5 h × 1,800¢ × 365) | −328,500 | −328,500 |
| **Net per year (capacity valued at the direct rate)** | **−508,500** | **+148,500** |
| Best case if the 0.5 h hands charge is considered already netted out of the capacity figure | −180,000 | +477,000 |

- Capital: 2,500,000¢. Resale returns the condition-priced capital, so the capital line is recoverable only by paying repairs; it earns nothing.
- Per executing Night the net capacity credit (1,800¢) exactly equals one wear point of repair (1,800¢); the annual fee is a guaranteed loss. The only profitable configuration is not executing at all, which is exactly the AF-M1 labour-credit defect.
- Grid power is unpriced (AF-M5); pricing 3 kW × 24 h × 365 at 8¢/kWh would subtract another 210,240¢/yr.
- This is arithmetic on published constants, not a seed result. It shows a negative/break-even structure; it cannot show that a different strategy is profitable, and a single seed would not establish that either.

## Invariants

- `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (lines 350–366): asset count ≤ 20, known kind, finite condition 0–100; power fields bounded (367–406).
- `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation` (164–208): bounded rule array, unique non-empty ids, known kind, boolean enabled, valid dates, trigger 0–100, amount 0–24.
- `src/farmbench/engine/state/invariants-extra.ts` (2912–2951): `lastAutomationNight` date, bounded executions, string ruleId/kind/reason, boolean applied, registered enabling tool, string target/field ids.
- `src/farmbench/engine/tick.ts#runTick` (83–120): `assertSummaryInvariants` every tick; the full `assertStateInvariants` at Night close by default. A feeder state that violates the above fails the tick, so invariants hold by construction on committed states.

## Second season

Assets (`conditionPct`, `lastMaintenanceYearIndex`), rules (`assetId`, `herdId`) and the last Night log persist inside `extendedSystems`/`automation`, which are part of the serialized `FarmState`. `chargeAutomationAnnualMaintenance` re-arms the next year by comparing `lastMaintenanceYearIndex` to the new `clock.yearIndex` (lines 439–444). This is structurally repeatable, but no year-boundary run or snapshot round-trip was executed, so it is not claimed as runtime-verified.

## Findings

- **AF-M1 (Medium)** and **AF-M2 (Medium)** are the economic drivers; **AF-M5 (Medium)** adds the unpriced power cost.
- The overall verdict for this stage is **Not verifiable**: the technical loop exists, the economic structure is negative while executing, and no seed run establishes otherwise.

Back to the [pack index](README.md).
