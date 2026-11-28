# Stage 11 — Profit, invariants and repeatability (fence)

**Intent.** Reconcile a fixed-seed 365-day year and a second year: costs of registration/inspection/repair against the field access, theft loss and NAV protection the fence provides; invariants hold across phases and the year boundary.

## Technical support (source-verified)

| Item | Current source | Evidence |
|---|---|---|
| Cost channels | Registration 100,000c (`infrastructureRegistrationCostCents`), repair 15% of basis (tool line 164), inspection free (no ledger in tool) | source-verified |
| Benefit channels | Theft-loss uplift reduction via `theftExposureFactor` (farm-security.ts lines 86-95), field-work access via `infrastructureBlocksField`, NAV bucket restoration on repair | source-verified |
| Multi-year persistence | `infrastructureOverdueDays` uses `registeredYearIndex`/`lastInspectedYearIndex` with `(yearIndex-origin)*365`, so due clocks and failure history carry across a year boundary; stamps validated by `assertInfrastructureState` | source-verified |
| Tick/year survival | State is immutable-update throughout; notices get unique ids; `applyInfrastructureServiceDerates` keeps field drainage factor consistent | source-verified |
| Invariants | `assertInfrastructureState` (lines 1293-1353) + `assertStateInvariants` | source-verified |

## Economic result

**Not verifiable.** A source-only audit can identify the cost and benefit channels above and prove the opening NAV/cash asymmetry (F-07), but cannot establish entity profitability: no fixed-seed 365-day dispatcher run was executed, no runtime success is claimed, and one seed or a generic reference margin would not establish it. Technical support is **Partially functional** (F-01..F-05 remain); economic viability is **Not verifiable**.

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Cost/benefit channels live | registration/repair/theft/field gates | source-verified | Pass |
| Year-boundary clock | `infrastructureOverdueDays` | source-verified | Pass |
| Invariants hold in source | `assertInfrastructureState` | source-verified | Pass |
| Profitability | — | not probed | Not verifiable |

**Findings:** F-07 (Medium, opening accounting asymmetry). **Regression:** positive — a two-year seeded path keeps condition/due/failure stamps and invariants intact; negative — a corrupted due day, missing failure date, or unknown field reference is rejected by `assertInfrastructureState`.
