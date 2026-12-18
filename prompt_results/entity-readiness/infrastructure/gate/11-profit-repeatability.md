# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** (static arithmetic and wiring); no runtime probe.

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days (yearIndex 0, days 1–365, 1,460 ticks). The seed is **recorded, not executed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registration, inspection, failure, repair and NAV symbols all registered |
| Reachable | PASS | static availability predicates admit the actions in the standard ruleset |
| Executed | NOT VERIFIED | no dispatcher/provider run was executed |
| Effective | PARTIAL | state/NAV effects are source-wired; avoided-loss benefit is not measured |
| Observable and recoverable | PASS | status, alerts and notices present |
| Settled and durable | PASS (static) | invariant hub and once-keys present; snapshot round-trip not re-probed |
| Repeatable and economical | NOT VERIFIED | no 365-day run, no second-year run, no entity-level P&L |

## Complete trace — source-derived economics

- **Cash costs (source-verified constants).** Registration 100,000c (`infrastructureRegistrationCostCents('gate')`), repair 15,000c (`round(100,000×0.15)`), inspection 0 direct cash (`inspectInfrastructureAsset` posts no ledger). `protect_flood_assets` sandbagging is 25,000c only when no flood window is active. A construct work order with a completed order applies +10 condition at 0 direct cash (`applyInfrastructureConstruction`, "no cash posts here").
- **NAV costs (source-derived arithmetic).** Registration moves cash −100,000c and NAV +100,000c (symmetric). A Night/inspection failure lowers condition by 15 and adds a 15,000c failure write-down: 100,000 → 70,000c at condition 85; repair restores 100,000c. Storm damage is ≤40%/event; flood ≤15% (+≤10 runoff).
- **Avoided loss (not measurable without a run).** A failed gate raises realized theft loss by `THEFT_UPLIFT_BY_ASSET.gate × (1 − infrastructureKindFactor)` ≈ 0.06 on a fully failed gate (theft severity basis 25,000/10,000/2,500c × deterrence factor, capped at cash), and blocks pasture assignment. Whether one gate's upkeep pays for itself depends on seeded theft events and grazing use; **no fixed-seed entity-level evidence exists**, so economic viability is Not verifiable. Neither generic reference profitability nor one seed establishes entity profitability.
- **Repeatability (static).** Due-day/overdue clock uses `registeredYearIndex` or `lastInspectedYearIndex` and `(yearIndex − origin)×365 + day − dueDay` (`infrastructure-service.ts#infrastructureOverdueDays`); notice stamps are year-indexed (`lastDueNoticeYearIndex`, `lastFailureNoticeYearIndex`) and cleared on repair (`withoutNoticeStamps`). `assertInfrastructureState` validates bounds and dates, and is invoked from `assertStateInvariants` on night close and snapshot reads. Year-boundary persistence is therefore source-wired, **not runtime-probed**.
- **Terminal/harness.** `src/farmbench/engine/tick.ts#runTick` runs systems in `CANONICAL_SYSTEM_ORDER` and checks invariants; `src/farmbench/season/attempt.ts`/`season/orchestration.ts` own attempt manifests and failure classes. No attempt was executed in this audit, so "no harness fault in a 365-day run" cannot be claimed.

## Entity-specific checks

- Registration + inspection + repair costs are reconciled against the *published* access/theft seams; the benefit side lacks fixed-seed evidence — source-verified for costs, not verifiable for benefit.
- A second-year path is source-wired via year-indexed stamps and due-day arithmetic; not re-probed.
- `assertStateInvariants` includes `assertInfrastructureState` — source-verified.
- Technical support and economic viability reported separately, per the prompt: technical **Partially functional** (stages 4/5/6/8 findings), economic **Not verifiable**.

## Findings

- No stage-specific new finding; the absence of fixed-seed entity-level economics evidence is recorded here and in the [verification.md](verification.md) limits. Back to the [pack index](README.md).
