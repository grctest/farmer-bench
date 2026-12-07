# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**. Evidence is source-verified by file read and `grep`.

## Verified

- Weather loss factors are applied in crop completion, not in claim handlers (`timing-curves.ts:248-275`; `crop-completion.ts:119-128`).
- Disaster aid checks event, notice, documents, filing agreement and acre cap (`disaster-aid.ts:355-456`; `registry/disaster-aid.ts:120-171`).
- Event loss is bounded (`events-breadth.ts:128-149`).
- Response score is advisory and posts no cash (`events.ts:1376-1393`; `registry/emergency-response.ts:53-94`).
- Recovery attribution includes aid and settled insurance (`disaster-aid.ts:194-211`).

## Not verified / gaps

- The ordering hole (H1) is proved by source arithmetic (aid can settle before day 365 and insurance never reads aid markers); it was not reproduced in a running simulation.
- The dollar magnitude of over-recovery is not measured.

## rg queries used

- `evaluateDisasterAid|eventLossCents|scoreEventResponse` over `src/farmbench`
- `disasterRecoveryCapCents|disasterRecoveryPaidCents|DISASTER_AID_RATES_CENTS|recoveryCap` over `src/farmbench`
- `disaster|recovery|settledCents|indemnity` over `src/farmbench/engine/finance`

## Evidence summary

| Item | Class |
| --- | --- |
| Aid prerequisites | source-verified |
| Event loss bound | source-verified |
| Response advisory | source-verified |
| Recovery ceiling hole (H1) | source-verified |
| Runtime behaviour | not re-probed |
