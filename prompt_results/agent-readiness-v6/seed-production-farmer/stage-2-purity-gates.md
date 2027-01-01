# Stage 2 — Purity gates (isolation, off-type, refuge)

## Scope and verdict

`IP_ISOLATION_REQUIRED_M` (50 m) and `REFUGE_REQUIRED_PCT` (20%) are supposed to gate isolation and refuge so a breach downgrades or blocks the lot; the off-type sample gates the identity-preserved premium.

**Verdict: Partially functional (source-verified).**
- Exposed: yes (`record_isolation`, `sample_lot`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`; `get_specialty_terms`).
- Reachable: yes.
- Executed: yes — `specialtyIdentityGates` is called at settlement (`markets-specialty.ts:1256`), and `refugeOrderGate` is called from `order_input` (`inputs.ts:326`).
- Effective: **no for refuge and off-type; partial for isolation.**
  - Isolation is state-derived (`isolationDistanceM >= 50`) and blocks settlement, but `record_isolation` accepts any finite distance and silently no-ops on an unknown target (SP-09).
  - Refuge is effectively dead: no `SPECIALTY_PROGRAMME_TERMS` entry publishes a `refuge` document, so `programmeRequiresRefuge` never returns true, `refugeRequirementForSeedProduct` never returns a requirement, and `refugeOrderGate` always passes. The settlement refuge check only fires when the caller voluntarily supplied `refugeAcres` on the seed order (SP-06).
  - Off-type is derived from the purchased seed lot's `purity` (1 − purity), and `order_input` accepts caller-authored `purity` (SP-05).
  - The "breach downgrades" half of the contract is unreachable for gated sales: a failed gate returns `IDENTITY_GATES_FAILED` with zero settlement, never the `failedLotPriceCents` 40¢/bu discount (SP-08).
- Observable / recoverable: `IDENTITY_GATES_FAILED` carries `failed` names, the full `identityGates` object and `enablingTool: 'sample_lot'`; `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` carry the required share and `enablingTool: 'order_input'`.
- Settled / durable: the gates are recomputed from persisted state at each settlement; no cached caller boolean is trusted at settlement.
- Repeatable / economical: the gate can be re-run; the seed enterprise still has no output (SP-C1).

## Evidence matrix

| Loop element | Exact source | Evidence class |
|---|---|---|
| Public tools | `record_isolation` `markets-specialty.ts:709`; `sample_lot` `:627`; `settle_specialty_contract` `:820`; `sign_specialty_contract` `:378`; `file_specialty_document` `:540` | source-verified |
| Constants | `IP_ISOLATION_REQUIRED_M` `specialty-contracts.ts:315`; `REFUGE_REQUIRED_PCT` `specialty-contracts.ts:422`; `REQUIRED_REFUGE_PCT` `input-market.ts:1157`; `OFF_TYPE_TOLERANCE_PCT` `specialty-contracts.ts:323` | source-verified |
| Gate function | `specialtyIdentityGates` `specialty-contracts.ts:1208` | source-verified |
| Isolation helper | `isolationDistanceMet` `specialty-contracts.ts:296`; `refugeComplianceMet` `specialty-contracts.ts:425` | source-verified |
| Refuge order gate | `refugeOrderGate` `input-market.ts:1250`; `refugeRequirementForSeedProduct` `:1167`; `programmeRequiresRefuge` `:1161` | source-verified |
| Handler (seed order) | `order_input` → `inputs.ts:326` refuge gate; `placeInputOrder` `input-market.ts:594` | source-verified |
| Handler (settlement) | `settle_specialty_contract` `markets-specialty.ts:1250-1310` → `IDENTITY_GATES_FAILED` | source-verified |
| Engine mutation (isolation) | `withFieldIdentity`/`withLotIdentity` `markets-specialty.ts:163-193` (no-op if target missing) | source-verified |
| Persisted state | `SpecialtyIdentityRecord.isolationDistanceM`, `.offTypePct`, `.refugeAcres`, `.refugeTotalAcres` `specialty-contracts.ts:1170` | source-verified |
| Invariants | `assertInventorySeams` `invariants-foundation.ts:153` (purity 0..1, ids, booleans) | source-verified |
| Observation / alert | `get_input_market` refund terms (`market-input-read.ts:45` `requiredRefugePct`); `get_field_status` `landRightsAdvisory`; `IDENTITY_GATES_FAILED` data | source-verified |
| Ledger / NAV | Failed gates post nothing (`settlementCents: 0`); canola feed diversion posts the failed price; NAV carries grain inventory only | source-verified |

## Trace details

1. **Isolation gate.** `specialtyIdentityGates` requires `isolationDistanceM >= isolationRequiredM` when the programme's document list includes `isolation_record`. All IP and malting programmes list it (`specialty-contracts.ts:684-830`). `record_isolation` sets the field/lot record with `requiredM = IP_ISOLATION_REQUIRED_M` (50). A short value returns `isolationMet: false`; settlement then returns `IDENTITY_GATES_FAILED`.
2. **Refuge gate.** `refugeRequirementForSeedProduct` loops signed contracts and calls `programmeRequiresRefuge(terms.documents)` which tests `/refuge/i` over the document ids. No programme lists such a document (`specialty-contracts.ts:684-1040`), so the function never returns a requirement and `refugeOrderGate` returns `{code:'OK', data:{required:false}}` for every seed order. At settlement `specialtyIdentityGates` sets `refugeRequired = has('refuge_record') || record.refugeAcres !== undefined || record.refugeTotalAcres !== undefined`; only caller-supplied `refugeAcres`/`refugeTotalAcres` from `order_input` can make the gate run, and then a shortfall blocks with `IDENTITY_GATES_FAILED`.
3. **Off-type.** `deriveIdentityRecord` reads `chain.seedLot?.seedLot?.purity` and computes `offTypePct = round((1 - purity) * 10000) / 10000` (`offTypePctFromSeedPurity`, `specialty-contracts.ts:317`). `order_input` accepts `purity` from the caller into `mintOrderedSeedLot` (`input-market.ts:553-586`), so the sample is caller-authored, not sampled.
4. **Refuge at settlement** also requires `refugeTotalAcres`; when the caller supplied only `refugeAcres`, `refuge` fails closed even if the share is 20%. The engine fills `refugeTotalAcres` from `field.acres` in `deriveIdentityRecord` only when `refugeAcres` is present and the field resolves.
5. **Breach outcome.** For a signed contract / sampled identity, `usesPersistedGates` is true and `!gates.allMet` returns `IDENTITY_GATES_FAILED` before any price math; the `failedLotPriceCents` path is reached only for `canola_oil` with `diversion: 'feed'` (`markets-specialty.ts:1264-1310`).

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Fail (refuge SP-06; off-type SP-05; downgrade SP-08; partial SP-09) |
| Observable / recoverable | Pass (`IDENTITY_GATES_FAILED` lists `failed` gates and `enablingTool`) |
| Settled / durable | Pass (gates recomputed from persisted state; breach posts zero) |
| Repeatable / economical | Fail (no seed output) |

## Post-remediation status (2026-12-31)

See `findings-and-fixes.md#implementation-status` and `verification.md#post-remediation-verification-2026-12-31`. The original stage verdict above is preserved as the pre-remediation audit record; the current implementation is functional and regression-tested.
