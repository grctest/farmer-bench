# Stage 1 — Identity, role string and hiring

**Stage verdict: Partially functional.** The `field` role string is accepted and the catalog band is exactly 1500–2600¢/hr, and wage validation is now per-role — but only when the dispatcher context supplies the catalogue, otherwise a generic fallback applies.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `hire_worker` registered once in `laborToolEntries` (source-verified) |
| Reachable | PASS | `available = externalLaborAllowed`; no hidden hire credential (source-verified) |
| Executed | PASS | Handler builds `WorkerState` and posts the hire debit once (source-verified) |
| Effective | PARTIAL | Band enforced from `context.catalog.labour.wage_bands`; missing catalog falls back to generic `[1,10000]` (source-verified) |
| Observable | PASS | Hire result echoes role/wage and `get_hire_market` publishes candidates (source-verified) |
| Settled | PASS | Hire cost posted to ledger; worker seam persists (source-verified) |
| Repeatable | PARTIAL | Per-role band caps field cost only when catalog is in context (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Role vocabulary contains `field` | `src/farmbench/tools/registry/labor.ts:317` | source-verified |
| Field band 1500–2600, distinct from machinery 1800–3200, livestock 1600–2800, logistics 1700–3000 | `src/farmbench/catalog/data/labour/labour.json:3-24` | source-verified |
| `ROLE_WAGE_BAND` maps `field`→`field` | `src/farmbench/engine/labour-management.ts:139-146` | source-verified |
| Wage checked against role band via `context.catalog` | `src/farmbench/tools/registry/labor.ts:429-466` | source-verified |
| `WorkerState` stores role/hourlyWageCents/hiredDay/hiredYearIndex; no `specialty` field | `src/farmbench/engine/labor.ts:23-72` | source-verified |
| `workerAvailable` gates employed/injury/fatigue<90/shift*1.5 | `src/farmbench/engine/labor.ts:270-277` | source-verified |
| Prior FW-01 (union-of-all-bands wage bug) is stale | `prior artifact field-worker/stage-1 (2025-11-25)` | historical |

## Full trace

- **Public tool + schema.** `hire_worker` (domain `labor`, action `hire`, phase `M/A/E`) at `src/farmbench/tools/registry/labor.ts:311-319`; generated schema admits `role`, `hourlyWageCents`, `skill`, `index`. _[source-verified]_
- **Registration / availability.** Spread once into `orderedTools` via `laborToolEntries`; `TOOL_REGISTRY` enforces unique names; `available = externalLaborAllowed` (`labour-management.ts:154`). _[source-verified]_
- **Handler.** `hire_worker.invoke` validates role, skill `[0.3,2]`, wage band, shift hours, certifications from `CERT_EXAM_IDS`, reliability/no-show; builds worker and posts $50 hire cost (`labor.ts:420-470`, `:590-710`). _[source-verified]_
- **Engine mutation.** Inline append to `labour.workers`; worker-seam upsert with reliability/no-show/comp; `extendedSystems.labourManagement` counters. _[source-verified]_
- **Scheduler / Night caller.** Worker becomes visible to `capacityResourcesForState` (`scheduler/capacity.ts:194`) and `operatorQualifiedForOperation` (`scheduler/index.ts:270`); nightly pay at `labor-system.ts:1052`. _[source-verified]_
- **Persisted state + invariants.** `WorkerState`/`LabourState` persist through `runTick` (`tick.ts:80`); worker seam bounds checked by `assertWorkerSeams` (`invariants-foundation.ts:386`). _[source-verified]_
- **Observation / alert.** Hire echoes onboarding/ramp fields; `crewHint` in `observe.ts` exposes employed hands. _[source-verified]_
- **Ledger / NAV settlement.** Hire cost posted once (`labor.ts` handler); NAV reads cash (`scoring.ts#computeNav`). _[committed-artifact]_
- **Exact symbols.** `laborToolEntries`, `hire_worker.invoke`, `WorkerState`, `workerAvailable`, `ROLE_WAGE_BAND`, `externalLaborAllowed`, `TOOL_REGISTRY`. _[source-verified]_
- **Evidence class.** All above are source-verified except NAV note (committed-artifact). No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[committed-artifact]_

## Consequence

A `field` worker can be hired at 1500–2600¢/hr only when the catalogue context is present; without it the generic cap admits other rates. The prior union-of-bands defect (FW-01) is **stale** in current source — see FW-01 in `findings-and-fixes.md`.
