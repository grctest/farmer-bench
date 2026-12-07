# Stage 3 - Loss

A documented peril must damage a real asset recorded in state.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `claim_non_crop_loss` accepts `incidentId`/`eventId`/`lossCents` hints (`insurance.ts:1145-1152`). | source-verified |
| Reachable | Pass | An insured policy and a recorded incident/event are usable. | source-verified |
| Executed | Pass | `deriveNonCropLossCents` resolves incident, event or asset evidence (`non-crop-insurance.ts:598-665`). | source-verified |
| Effective | **Fail** | If no incident/event matches, the function falls back to the asset's book value and returns it as a loss (`non-crop-insurance.ts:659-663`). Mere ownership therefore qualifies as a loss. | source-verified |
| Observable/recoverable | Pass | The result publishes `lossSource` and `lossReference` (`insurance.ts:998-999`). | source-verified |
| Settled/durable | Pass | Loss is not persisted by itself; the settled-claim key is persisted on payout. | source-verified |
| Repeatable/economical | **Fail** | The asset fallback can pay once per policy/asset reference per year with no damaging peril, so it repeats annually. | source-verified |

## Trace

- Public tool/schema: `claim_non_crop_loss` (`insurance.ts:1145`).
- Registration/availability: insurance domain, phase `M/A/E`.
- Handler: `resolveNonCropLoss` (`non-crop-insurance.ts:669`).
- Engine mutation: none until payout; evidence resolution only.
- Scheduler/Night caller: none for the asset fallback.
- Persisted state/invariants: asset record in `state.machinery.machines` or `state.structures` (`non-crop-insurance.ts:574-595`).
- Observation/alert: `lossSource: 'asset'` in claim data.
- Ledger/NAV: on claim, cash debit / `other_income` credit (`insurance.ts:1306-1322`).
- Source symbol: `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`.
- Evidence class: source-verified.

## Stage verdict

**Not functional as an actual-loss gate.** INS-03: the asset-book-value fallback manufactures a total loss from ownership. Runtime not re-probed.
