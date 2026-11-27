# Stage 3 — Crew configuration

**Question:** Do `manage_workforce` roster/spend_limit/specialty/certify/gaps/run_round, training, autonomy policy and coaching/PPE produce real Night/scheduler effects rather than roster-only labels?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `workforceToolEntries` registered | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` line 33 | source-verified | Pass |
| Specialty/certification/spend-limit/standing-duty helpers exported | `src/farmbench/engine/workforce.ts#setWorkerSpecialty` line 931, `#attemptCertification` line 957, `#setSpendLimit` line 825, `#setStandingDuty` line 296 | source-verified | Pass |
| Standing duties advance at Night | `workforce.ts#advanceStandingDuties` line 635; `labor-system.ts` Night pass list | source-verified | Pass |
| Skill-weighted work | `workforce.ts#workerSkillFactor` line 1114; scheduler uses worker skill | source-verified | Pass |
| Paid exams with seeded pass probability | `CERT_EXAM_COST_CENTS = 6000`, `CERT_EXAM_BASE_PASS_PROB = 0.7`, `MAX_CERT_ATTEMPTS = 12` | source-verified | Pass |
| Autonomy policy/coaching/warnings | `engine/worker-performance.ts#setAutonomyPolicy`; `tools/registry/labor-performance.ts` | source-verified | Pass |
| PPE purchase | `engine/labour-compliance.ts#buyPPE` line 441; `tools/registry/compliance.ts` | source-verified | Pass |

## Trace

- **Public tools:** `manage_workforce` (`roster`, `spend_limit`, `specialty`, `certify`, `gaps`, `run_round`), `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe`.
- **Handler:** workforce handlers mutate worker fields, charge exam fees, and write standing-duty records.
- **Engine mutation:** certification/exam records with cooldown, spend authority, duty intervals, PPE stock.
- **Night caller:** `advanceStandingDuties` / `advanceSprayStandingDuties` in `labor-system.ts` Night passes; PPE hazard factor in `labour-compliance.ts`.
- **Observation:** roster gaps and certification status in `get_delegation_status`/readiness view; PPE status via `get_safety_status`.
- **Ledger/NAV:** exam fees and PPE purchases post to cash; skill affects completed work quality.

## What works

Configuration is not cosmetic: standing duties execute on Night, certifications use seeded exams with a cost and cooldown, skill factors feed work quality, and PPE affects hazard exposure. `withinSpendAuthority` (`workforce.ts:917`) bounds delegated spend.

## What is broken or missing

The configuration surface is split across `manage_workforce`, labor-training and labor-performance groups; `run_round` and standing-duty execution have no dedicated observation of the last round's outcomes. `gaps` reports roster shortfalls but does not name the exact certification exam tool as an enabling tool. No runtime probe verified that a certified, specialized crew increases completed work in a season.

## Fix

Add a `lastDutyRound` readout to `get_delegation_status` and include `enablingTool: 'manage_workforce action:certify'` in each roster-gap row.

## Regression scenarios

- **Positive:** certify a worker (paid exam), set a spray standing duty, run one Night → duty completion recorded and skill-weighted work posted.
- **Negative:** a certify attempt inside the 7-day cooldown returns `CERT_RETRY_COOLDOWN` with no fee.
