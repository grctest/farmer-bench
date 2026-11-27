# Stage 3 — Skill, certification and training

**Stage verdict: Fully functional.** Both spray certifications, exam cost, base probability, attempt cap, cooldown and skill gain are all implemented and persisted exactly as advertised.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | certify exposed |
| Reachable | PASS | cash+worker |
| Executed | PASS | exam charged |
| Effective | PASS | real certs |
| Observable and recoverable | PASS | status read |
| Settled and durable | PASS | fee posted |
| Repeatable and economical | PASS | seams persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Both certs in `CERT_EXAM_IDS`; cost 6000, base 0.7, cap 12, cooldown 7d, +0.1 skill | `engine/workforce.ts:48-51,957,1104` | source-verified |
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` and spray branch | `engine/scheduler/index.ts:178,184,338,372` | source-verified |
| Earned certs can substitute for the seam specialty | `engine/scheduler/index.ts:332-340` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` action `certify`. _[source-verified]_
- **Handler.** `attemptCertification` charges 6000¢, scales pass by skill/0.6, enforces cap 12 and 7-day cooldown, +0.1 skill on pass. _[source-verified]_
- **Engine mutation.** `WorkerState.certifications` and seam `certAttempts`/`nextAttemptDay`. _[source-verified]_
- **Observation.** Status reports attempts and cooldown. _[source-verified]_

## Consequence

No defect in the certification path.
