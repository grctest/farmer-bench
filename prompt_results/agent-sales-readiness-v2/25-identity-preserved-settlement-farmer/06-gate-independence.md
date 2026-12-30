# Stage 6 — Gate independence

Fail each gate in turn; every failure must block the premium, not just warn.

## What works

Using `specialtyIdentityGates('ip_corn', record)` with a fully conforming record and flipping
exactly one field at a time (seed-1 pure probe `probe-identity-preserved.ts PURE`), every
flip clears `allMet`:

| Single failure injected | `allMet` |
|---|---|
| `isolationDistanceM: 10` (below 50 m) | false |
| `cleanoutHoursLogged: 1` (below required 4) | false |
| `offTypePct: 0.5` (above 2%) | false |
| `refugeAcres: 1` (below 20% of 40 ac) | false |
| `stewardshipAuditPassed: false` | false |
| `approvedSkuId: 'seed-wrong'` | false |

No gate warns-and-continues. The gates are composed as one AND at the single blocking point
in `settle_specialty_contract` (`if (usesPersistedGates && gates !== undefined && !gates.allMet)`),
which returns `IDENTITY_GATES_FAILED` with `settlementCents: 0` and no inventory or cash change.

In the dispatcher, the recorded-isolation path is independently observable: an 80 m
`record_isolation` flipped `isolation` from false to true while `approvedSku`, `cleanout` and
`offType` still blocked settlement (`IP_CORN`).

## What is broken or missing

### 1. Every gate blocks — but three of them can never pass for a real lot (BLOCKER, cross-ref Stage 3)

Gate independence is sound; gate *reachability* is not. On a real harvested corn lot the
`approvedSku`, `offType` and (unless a bin is prepared/stored) `cleanout` gates fail,
because `seedChainForLot` cannot resolve the seed chain and `deriveIdentityRecord` ignores
`order.lastMachineId`. The boolean ladder is correct; the state feeding it is empty.

### 2. Gates are bypassable by settling without a contract (HIGH, cross-ref Stage 2)

When `contractId` is omitted, `usesPersistedGates` is still true whenever `lot.specialtyIdentity`
exists, but a `programmeId` is inferred from the lot/field identity or caller `contractKind`
and the same gate check runs against a thin derived record. For programmes whose gates are
waived (`ethanol_processor`, `fresh_pumpkin`) this returns `allMet: true` and pays the
premium with no contract, no documents and no delivery window.

### 3. `allMet` includes the string `cleanoutEvidence` (LOW)

`Object.values(gates).every(Boolean)` folds `'no_evidence'` / `'short'` (truthy strings)
into the AND. It is masked today because `cleanout` is false in those cases, but it means
`allMet` is not strictly a conjunction of booleans.

## How to fix

- Feed the gates from real state (Stage 3 fixes) so each gate is independently reachable.
- Base `usesPersistedGates`/programme selection on the signed contract or persisted lot/field
  identity, not caller `contractKind`, and require a contract for the premium.
- Include only boolean gate results in `allMet`.
