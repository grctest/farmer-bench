# Stage 02 — Inspection and condition decay (gate)

**Intent.** Inspect on the 140-day clock; failed draw stamps failure, pass stamps inspection; Night applies the -15 penalty.

| Gate | Current source | Result |
|---|---|---|
| Tool | `inspect_infrastructure_asset` (infrastructure.ts 59.92) requires `context.seed` | Pass |
| Formula | `inspectInfrastructureAsset` (infrastructure-assets.ts 424-427): `min(0.95, ((100-c)/100)*0.3 + overdue*0.002)`, seed stream `infrastructure:<id>` | Pass |
| Failed draw | Sets `failed`/`failedYearIndex`/`failedDay` only | Pass |
| Pass | Sets `lastInspectedYearIndex`/`lastInspectedDay` | Pass |
| Year boundary | `infrastructureOverdueDays` (infrastructure-service.ts 89-101) uses `(year-origin)*365 + day - dueDay` | Pass |
| Persistence/invariants | Immutable update + `applyInfrastructureServiceDerates`; paired stamp check in `assertInfrastructureState` | Pass |

**Evidence matrix:** risk formula [source-verified Pass]; seed stream line 428-434 [source-verified Pass]; failure stamp 440-446 [source-verified Pass]; multi-year overdue [source-verified Pass].

**Findings:** none here (F-01 concerns the work-order alternative, Stage 05). **Regression:** + seeded overdue inspection -> defect stamp + repair tool; - unknown id -> `UNKNOWN_ID`, no mutation.
