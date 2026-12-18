# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | All stage tools registered once and provider-visible. |
| Reachable | PASS | No hidden state prerequisites for registration/inspection/repair. |
| Executed | PASS (static) | Handler → engine → scheduler/Night → observation → ledger/NAV chains identified in stages 1–10. |
| Effective | PASS (static) | Condition, failure, work-order pause, drainage derate and NAV changes all derive from persisted truth. |
| Observable and recoverable | PASS | Status/observation/notices and enabling tools verified. |
| Settled and durable | PASS (static) | `assertInfrastructureState` runs inside `assertStateInvariants` (`invariants.ts:31,233`); clock/year rollover via `infrastructureOverdueDays` (`infrastructure-service.ts:87-99`); `advancePhase` rolls day 365 into the next `yearIndex` (`clock.ts`). |
| Repeatable and economical | NOT VERIFIED | No fixed-seed 365-day run, no second-year replay, and no entity-level cash/NAV reconciliation were executed; no dispatcher probe was authorized. |

## Complete trace

- **Public tool / action / schema.** `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets`, work-order lifecycle tools (stages 1–10).
- **Registration & availability predicate.** M/A/E mutations, `'*'` reads; one registry entry each.
- **Handler / engine mutation.** Synchronous tool mutations call the engine writers; Night failure runs through `runNightAutomations` (`automation.ts:547-584`, invoked `scheduler/index.ts:2309`).
- **Scheduler/Night caller.** `runTick` (`tick.ts:83`) advances the clock first, runs systems in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`), then checks invariants; `facade.ts#endPhase` resolves validation cadence to Night close (`simulation.md`).
- **Persisted state & invariants.** `assertInfrastructureState` (`infrastructure-assets.ts:3021`) validates id uniqueness, kind, field references, condition 0–100, due day 1–365, repair cost, paired inspection/failure dates and runoff stamps; called from `assertStateInvariants` (`invariants.ts:233`). Snapshot hashing via `core/canonical.ts#canonicalHash` and `persistence/snapshot-storage.ts` (`state-model.md`).
- **Observation/settlement.** `buildObservation` and `get_nav_breakdown` read persisted truth; `scoreFarmRun` (`scoring.ts:1305-1313`) reconciles opening vs terminal on holding/forced bases; `terminalSettlementPosting` posts only on forced basis.
- **Exact source symbols.** `runTick` (`tick.ts:83`); `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`); `assertStateInvariants` (`invariants.ts:233`); `assertInfrastructureState` (`infrastructure-assets.ts:3021`); `infrastructureOverdueDays` (`infrastructure-service.ts:87`); `scoreFarmRun` (`scoring.ts:1305`); `buildObservation` (`observe.ts`).

## Technical support (separate result)

Source wiring for one full cycle is present: register (100,000c engine-quoted basis, condition 100, due day 180) → inspect on the 180-day clock with the seeded `machinery` draw → Night failure with notices → failed entrance blocks field work with a specific code → cash or completed-construct repair restores condition and lifts the block → storm/flood damage enters the same condition seam → NAV write-down and restoration → observation and alerts disclose state. Guard paths fail safely. **Technical support: functional (source-verified, not runtime-probed).**

## Economic viability (separate result)

**Not established / not verifiable.** No fixed-seed entity-level evidence exists. A real reconciliation would compare registration 100,000c, repair 15,000c, inspection/construct work-order costs and any flood-protection sandbagging (25,000c) against the field access, drainage coefficient preservation and storage/housing protection the entrance preserves. Source arithmetic proves the costs and the write-down once (see stage 9), but it cannot prove that any seed's season recovers them. Generic reference profitability or a single seed would not establish entity profitability either way; the committed reference-year artifacts are historical evidence, not a current field-entrance run.

## Repeatability

The due-day clock advances across a year boundary (`infrastructureOverdueDays`, `infrastructure-service.ts:87-99`) and the second-year path would re-arm inspections and Night failures from the persisted `lastInspectedYearIndex`/`registeredYearIndex`. `assertStateInvariants` would run on night close and snapshot reads. This is a source-derived structural argument, **not** a executed second-year replay; runtime repeatability remains unverified.

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

Nothing specific to this stage; the prior pack recorded no open finding here.

Back to the [pack index](README.md).
