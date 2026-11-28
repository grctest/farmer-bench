# Stage 02 — Inspection and condition decay (pump)

**Intent.** Inspect on the 110-day clock; failure stamps on failed draw, inspection stamps on pass; Night applies -15.

| Gate | Current source | Result |
|---|---|---|
| Tool | `inspect_infrastructure_asset` (infrastructure.ts 59.92), requires `context.seed` | Pass |
| Formula | `inspectInfrastructureAsset` (424-427): `min(0.95,((100-c)/100)*0.3+overdue*0.002)`, stream `infrastructure:<id>` | Pass |
| Failed draw | sets `failed`/`failedYearIndex`/`failedDay` only | Pass |
| Pass | sets `lastInspectedYearIndex`/`lastInspectedDay` | Pass |
| Year boundary | `infrastructureOverdueDays` `(year-origin)*365+day-dueDay` | Pass |
| Persistence | immutable update + service derates; paired stamp invariant | Pass |

**Evidence matrix:** risk formula [source-verified Pass]; seed stream [source-verified Pass]; failure stamp [source-verified Pass]; multi-year overdue [source-verified Pass].

**Findings:** none here (F-01 concerns work-order path, Stage 05). **Regression:** + seeded overdue inspection -> defect + repair tool; - unknown id -> `UNKNOWN_ID`.
