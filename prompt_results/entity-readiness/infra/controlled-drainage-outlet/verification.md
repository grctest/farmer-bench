# Verification — controlled drainage outlet

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Tools | `tools/registry/water-operations.ts 142-193` | source-verified |
| Setters | `water-operations.ts#setDrainageOutlet / #setDrainageBlocked` | source-verified |
| Retention | `water-operations.ts#controlledDrainageRetention` | source-verified |
| Coefficient | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | source-verified |
| Night flux | `agronomy-field-weather.ts 253-272` | source-verified |
| Observation | `observe-views.ts 1595-1605 / infrastructure.ts 841-877` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| stage-1-identity-prerequisite | Functional | none |
| stage-2-set-outlet | Functional | none |
| stage-3-block | Functional (minor drift) | ['F-D1'] |
| stage-4-physics | Functional | none |
| stage-5-consequence | Functional (economic not probed) | ['F-D2'] |

**Guard checks.** Mode validated to free|controlled; unknown field and missing tile rejected before writes; coefficient never caller-supplied; blocked outlet reduces coefficient to 25%; retention capped at 0.6.

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `water-operations.ts#controlledDrainageRetention`, `outletControl`, `outletSetDay`, `water-operations.ts#setControlledDrainageOutlet`, `effective mm/day`, `calibrated-weather.ts#majorFloodTrafficabilityDays`, `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `computeNav (no fixed-seed comparison)`.
