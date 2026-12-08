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

## Enhancement pass

Re-verified the material claims in both findings and all five stages:

- Single damage application: loss factors are pure helpers consumed by agronomy/harvest,
  never by claim handlers (`timing-curves.ts:248,699-717,720`; `agronomy.ts:840,1804-1821`;
  `crop-completion-harvest.ts:139`) - confirmed, with the stage-1 consumer map corrected
  (`lodgingLossFactor` is advisory-only, `timing-curves.ts:736-742`).
- Aid prerequisites: `evaluateDisasterAid` (`disaster-aid.ts:355-512`) checks event on the
  loss day, 30-day notice, known/missing documents, filing agreement, positive acreage
  bounded by the farm, and a filing; the registry verifies filing hints and writes the
  payment/marker (`tools/registry/disaster-aid.ts:120-320`) - confirmed.
- Recovery attribution: `insuredRecoveryCentsForEvent` (`disaster-aid.ts:165-191`) counts
  only `settledYear === yearIndex` policies; `disasterRecoveryPaidCents` (`:194-211`) adds
  the aid marker; `insuranceSettlementNight` (`insurance-night.ts:131-377`) never reads the
  marker - confirmed (H1/M1).
- Event loss bound: `eventLossCents` (`events-breadth.ts:128-149`) rejects bad exposure,
  clamps the compound factor to `[1,2]` and magnitude to 1; `compoundEventFactor`
  (`events.ts:1442-1448`) caps at 2 - confirmed.
- Response advisory: `scoreEventResponse` (`events.ts:1376-1393`) is pure; the handler
  returns it as data with no ledger post (`tools/registry/emergency-response.ts:47-117`) -
  confirmed.

What could not be verified: the dollar magnitude of over-recovery and whether an agent can
actually reach the ordering hole in a live run (source arithmetic only; no dispatcher probe).

Queries used: reads of `engine/disaster-aid.ts:1-512`,
`engine/finance/insurance-night.ts:1-377`, `engine/events-breadth.ts:100-154`,
`engine/events.ts:1365-1448`, `engine/timing-curves.ts:240-284,688-754`,
`engine/agronomy.ts:115-154,828-845,1770-1829`,
`tools/registry/disaster-aid.ts:40-324`,
`tools/registry/emergency-response.ts:40-119`, `engine/non-crop-insurance.ts:635-659`,
`engine/insurance-engine.ts` (indemnity symbols); `grep disasterRecoveryPaidCents|
disaster_recovery|insuredRecoveryCentsForEvent` over `prompt_results` (found DA-1 in
backdated-event-ordering-probe).

Evidence-class summary: source-verified for all findings; no committed-artifact or
runtime-probed claims. Runtime not re-probed (seed 42, current ruleset, "standard diversified
farm", 365 days if it had been run).
