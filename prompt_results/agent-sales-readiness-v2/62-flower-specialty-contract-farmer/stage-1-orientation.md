# Stage 1 — Orientation

Do `buildObservation`, programme reads and contract reads expose florist programme terms, required documents, identity/variety requirements, delivery slots and settlement status before a delivery is attempted?

**Verdict: advisory-only.** Terms and the due-day deadline are readable, but `get_market_offers` does not publish florist paperwork and there is no read tool for a signed specialty contract's documents, status, or settlement.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1` (repeated at `2`; identical direction). Cases `N_orientation` and `Q_observation_signed`.

Observed ledger delta: **0** (all reads are non-mutating).

Observed results (seed 1 and 2):

- `get_specialty_terms(programmeId='florist_recurring')` returned `unit: bunch`, `deliverySlots: ['morning','afternoon']`, `premiumCentsPerBu: 18`, `shortfallPenaltyCentsPerUnit: 15`, `documents: ['grade_certificate','variety_record','delivery_slot','cool_holding_log']`.
- `get_specialty_terms({})` listed 14 programmes and included `florist_recurring`.
- `get_market_offers({})` returned `specialtyContractDocs` for only `malting_barley`, `ip_corn`, `ip_soybean`; **0 florist rows**.
- After `sign_specialty_contract`, `get_observation({})` exposed one deadline of kind `specialty_delivery` with `dueDay`, `dueYearIndex`, `amountCents: null` and `enablingTool: 'settle_specialty_contract'`. It did not expose filed documents, contract status, slot, or settled lots.
- `get_contract_terms` / `get_contract_settlement` read `state.market.contracts` (forward contracts) only; they do not read `state.extendedSystems.signedSpecialtyContracts`.

## Source inspected

- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
- `src/farmbench/tools/registry/observe.ts#SPECIALTY_CONTRACT_DOC_ROWS` (hard-coded three-programme table)
- `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`get_specialty_terms`, `sign_specialty_contract`)

## Gap / finding

- **F-06**: signed specialty contracts have no read tool and `get_market_offers` publishes a stale second list of documents. The `identityPreserved` slice in `observe-views.ts` also checks top-level `lot.programmeId` instead of the `lot.specialtyIdentity.programmeId` written by `sample_lot`/`settle_specialty_contract`.
