# Stage 3 — Identity gates

Question: do `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet` and
`refugeComplianceMet` all fail closed in `specialtyIdentityGates`?

## What works

- **source-verified** `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:1190`)
  evaluates approved SKU/variety, isolation, cleanout, off-type, refuge and stewardship audit. A gate
  whose document is part of the programme but has no evidence fails closed:
  - isolation requires both `isolationDistanceM` and `isolationRequiredM` and passes them through
    `isolationDistanceMet` (>= 50 m, `IP_ISOLATION_REQUIRED_M`);
  - cleanout requires `cleanoutComplete` (an unevidenced 0/0 log is `no_evidence`, not `met`,
    `specialty-contracts.ts:265-285`);
  - off-type requires a defined `offTypePct` <= 2% (`OFF_TYPE_TOLERANCE_PCT`);
  - refuge requires acres on both sides and `refugeComplianceMet` >= 20% (`REFUGE_REQUIRED_PCT`).
- **source-verified** A corn_early hybrid cannot pass the `ip_corn` SKU gate on paperwork alone; it
  needs an in-tolerance off-type sample (`specialty-contracts.ts:1206-1211`).

## What is broken

- **source-verified** `allMet` is `Object.values(gates).every(Boolean)` over a record that includes
  `cleanoutEvidence: 'met' | 'short' | 'no_evidence'` (`specialty-contracts.ts:1253-1262`). Both
  `'short'` and `'no_evidence'` are truthy, so the aggregate trusts the parallel `cleanout` boolean
  only. Today `cleanout` fails in the same cases, but any future gate that reads `cleanoutEvidence`
  directly would inherit a truthy "no evidence".
- **source-verified** Isolation evidence is caller-asserted: `record_isolation`
  (`markets-specialty.ts:698-759`) persists whatever `distanceM` the caller passes (>= 0) together
  with `isolationRequiredM: 50`, and `deriveIdentityRecord` reads that stored number back
  (`markets-specialty.ts:299-301`). No field geometry or neighbouring-crop distance is consulted, so
  an agent can satisfy the gate by typing `50`.

Fix: make `allMet` use an explicit boolean list (`approvedSku && isolation && cleanout && offType &&
refuge && audit`), and derive isolation from persisted field/neighbour geometry (or require an
inspection record bound to a work order).
