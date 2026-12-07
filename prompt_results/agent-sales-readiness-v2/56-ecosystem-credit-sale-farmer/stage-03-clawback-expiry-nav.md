# Stage 5-7: Clawback, expiry and NAV visibility

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Clawback | `cancel_ecosystem_enrollment` | `programs.ts:1177-1269`, order 24.5, phase `M/A/E` | cancel handler | cancels record, zeroes credits | none | record status | `ALREADY_SETTLED`, `UNKNOWN_PROGRAM` | posts `fines`/`cash`, reduces processor standing | `tools/registry/programs.ts:1177-1269`; `engine/ecosystem-markets.ts:601-620, 784-823` | source-verified |
| Expiry | Night sweep | `compliance.ts:321`; `financial-lifecycle.ts:242-325` | expire | status -> expired | yes | record status | `ECOSYSTEM_RECORD_EXPIRED` | settles if verified | `engine/ecosystem-markets.ts:623-758` | source-verified |
| NAV | scoring fold | `scoring.ts:151-172` | `defaultEcosystemCreditsCents` | none | scoring | n/a | published NAV | haircut bucket `ecosystemCredits(0.5)` | `engine/scoring.ts:151-172, 814-815, 843, 1135` | source-verified |

## Trace

- Clawback is real and economically consequential: `cancelEcosystemEnrollmentRecord` returns the clawback, the tool posts a `fines` debit / `cash` credit and then applies a processor standing hit scaled from the clawback (`tools/registry/programs.ts:1212-1266`; `engine/ecosystem-markets.ts:784-823`).
- Expiry mutates state on the Night sweep: records past their end become `expired`, and verified unsettled records settle from the recorded quote with a notice (`engine/ecosystem-markets.ts:666-758`; `compliance.ts:321`). The second path in the financial lifecycle does the same with a recomputed price (`engine/financial-lifecycle.ts:242-325`).
- NAV visibility exists: `ecosystemCreditsNavCents` values verified, unsettled records, and `scoring.ts` folds it in through `defaultEcosystemCreditsCents` with a half haircut bucket (`engine/scoring.ts:151-172, 814-815, 843, 1135`). The prompt's premise of "no scored NAV bucket" is not true in current source.
- Clawback is only triggered by the explicit cancel tool (plus the read-only `ecosystemPendingClawbackCents` projection, `engine/ecosystem-markets.ts:836-847`); expiry does not attempt a permanence clawback. Because the stored `permanenceYears` is `min(program permanence, contractYears)` (`:188`), a normal expiry is not an early permanence breach, so this is consistent rather than a bug.
