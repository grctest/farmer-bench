# Stage 11 — Profit, invariants and repeatability

Reconcile a fixed-seed 365-day year for the pump and prove a second year persists condition, due day and failure history while invariants hold.

## Verdict

**Not verifiable for economics; source-supportable for durability.** No authorized runtime probe was available, and no committed pump economics artifact exists. Source analysis shows the asset record (condition, due day, failure stamps, inspection stamps) is plain persisted state and invariant-validated, so it survives tick/phase/year boundaries by construction.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| No pump in the opening scenario; a season must register one for 100,000c | `src/farmbench/engine/scenario.ts:195-201` | source-verified |
| Repair cost is `15%` of the registration basis (15,000c for a pump) | `src/farmbench/tools/registry/infrastructure.ts:176` | source-verified |
| Registration cost is a flat provisional 100,000c | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Persisted fields include condition, due day, registered/inspected/failed dates, construct stamps | `src/farmbench/engine/infrastructure-assets.ts:181-210` | source-verified |
| Invariants validate the seams and failure-date completeness | `src/farmbench/engine/state/invariants.ts:200`; `infrastructure-assets.ts:2949-3016` | source-verified |
| No fixed-seed pump economics evidence exists in `docs/` for this entity | not found in `docs/` scan | source-verified (absence) |

## Trace

- **Public tool/action:** registration, inspection, repair, construct, status.
- **Registration/availability predicate:** cash ≥ 100,000c.
- **Handler:** as stages 1–5.
- **Engine mutation:** persisted asset record.
- **Scheduler/Night caller:** `advanceInfrastructureNight`.
- **Persisted state/invariants:** `extendedSystems.infrastructure.assets`.
- **Observation/alert:** status + notices.
- **Ledger/NAV settlement:** cash out at registration/repair; NAV carries the asset.
- **Exact symbols:** `assertInfrastructureState`, `advanceInfrastructureNight`.
- **Evidence class:** source-verified; economics not verified.

## Economics (source-derived, not a profitability claim)

Fixed setup seed 42, standard ruleset, "standard diversified farm", 365 days. Known cash flows: −100,000c registration, −15,000c per full repair, −construct work-order cost (catalog-derived, not quoted here). Known avoided losses: stock-water failure (livestock water stress), irrigation order blockage. Because there is no market revenue attributable to a pump and no runtime measurement, the net is **not established**. A source-only audit must not claim the entity is profitable.

## Repeatability

The asset record is immutable persisted state updated in place; `assertInfrastructureState` checks it after every mutation and in the invariant sweep. A second year therefore keeps the same condition, due day and failure history (subject to the overdue-arithmetic defect, which makes the second year's risk artificially high). No harness fault was observed in source; runtime repeatability was not probed.
