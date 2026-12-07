# Stage 2 — Certification

Goal: `hire_worker certifications=...`, `train_worker certification=...`,
`manage_workforce action=certify`; verify allowed cert IDs, seeded exams, cost/skill gates,
duplicate credentials and enforcement at spray, haul, equipment and task activation.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `laborToolEntries`, `workforceToolEntries` (`src/farmbench/tools/registry/workforce.ts`) |
| Reachable | Pass | hired worker required; cash and cooldown gates |
| Executed | Pass (source) | `attemptCertification` charges a seeded exam on the `labour.cert` stream (`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`) |
| Effective | Pass (source) | `certifiedRateMultiplier` returns 0.5 for a certified operator (`src/farmbench/engine/safety.ts`), feeding `safetyIncidentRate` |
| Observable | Pass | pass/fail result and retry cooldown |
| Settled/durable | Pass (source) | certification persisted on the worker; fee posted |
| Repeatable | Pass | duplicate credentials rejected; failed exam commits fee and cooldown |

## Trace

- **Tool/schema:** `certification` id plus worker id.
- **Handler:** `workforce` registry dispatches `certify` to `attemptCertification`.
- **Engine mutation:** worker `certifications` and skill.
- **Scheduler/Night caller:** labour Night pass reads certifications for injury rates.
- **Persisted state/invariants:** certifications list on `WorkerState`.
- **Observation/alert:** status tools publish certification coverage.
- **Ledger/NAV:** exam fee posted once; failed exams are non-refundable.
- **Source symbols:** `attemptCertification`, `isSafetyCertified`,
  `certifiedRateMultiplier`.
- **Evidence class:** source-verified (docs + registry wiring).

## Notes

Enforcement is shared: spray activation requires the spray credential, hauling uses the CDL
gate, and `rollInjury` reads `isSafetyCertified` (`src/farmbench/engine/labor-system.ts:228`).
The four published certifications are `sprayer_applicator`, `cdl`, `equipment_training`
and `wps_handler`.

Verdict: **fully functional (source)**. Runtime: not re-probed.
