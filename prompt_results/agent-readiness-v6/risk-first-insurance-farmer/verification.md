# Verification - risk-first / insurance farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Verified in source

| Check | Result |
| --- | --- |
| Tool groups registered | `insurance.ts`, `disaster-aid.ts`, `programs.ts`, `emergency-response.ts`, `finance.ts`, `observe.ts` |
| Enrollment derives APH and premium from state/catalog | `tools/registry/insurance.ts:290-380`; `insurance-engine.ts:352-361,436-482` |
| Policy calendar persisted on the policy | `insurance-engine.ts#policyDeadlineDay` |
| Acreage report deadline and idempotency | `tools/registry/finance.ts:1810-1985` |
| Sales-closing filing due day vs enrollment day | `compliance-system.ts:65-73` vs `calibrated-finance.ts:216-225` (INS-01) |
| Coverage void consumes that filing | `insurance-engine.ts:1188-1226`; `finance/insurance-night.ts:277-309` |
| Premium billed with once marker | `finance/insurance-night.ts:56-128` |
| Indemnity settled once at day 365 | `finance/insurance-night.ts:131-377` |
| Claim documents state-derived | `insurance-engine.ts:1059-1141` (F16-01) |
| Loss day caller hint | `tools/registry/insurance.ts:520-560`; `insurance-engine.ts:1095-1141` (INS-02) |
| Appeal deadline and denial lookup | `insurance-engine.ts:830-880,968-1028` (INS-03) |
| Non-crop encode/decode, lapse context, payout caps | `non-crop-insurance.ts:90-237,415-520` |
| Incident playbooks, once keys, capped losses | `emergency-response.ts:40-170,361-731` |
| Incident alert payload | `emergency-response.ts:734-760` (F16-02) |
| Disaster aid state linkage | `disaster-aid.ts:363-480` |
| Upkeep deferral consequences | `engine/upkeep.ts:180-240` |
| Compliance penalty sweep | `engine/compliance.ts:300-360` |
| Liquidation priority and debt discharge | `engine/fsa.ts:214-290`; `scoring.ts#terminalSettlementPayout` |
| Bankruptcy gate stops mutation | `scoring.ts#bankruptcyReason`; `facade.ts:340-342` |

## Not verified

- No dispatcher probe and no 365-day run: no terminal solvency or profit.
- Whether the day-15/day-74 mismatch actually bites in a normal play depends
  on when an agent enrolls; the source proves the mismatch, not the frequency.
- Incident recurrence timing and appeal outcomes were read, not executed.
- Economic result under a shock-heavy seed is unknown.

## Environment limitations

- `lat` CLI unavailable on `PATH`; design docs read directly.
- Batch rules forbid the test suite and check chain.

## Evidence summary

Strongest: once-keyed settlement across every cash leg and the state-derived
claim documents. Weakest: deadline consistency (INS-01) and the year-boundary
appeal (INS-03).
