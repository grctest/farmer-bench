# IP premium gates

## Scope (prompt check 3)

Missing isolation, `cleanoutHoursRequired` or `REFUGE_REQUIRED_PCT` must block
the premium. The prompt describes a `contaminationDowngrade` plus failed-lot
price; either a refusal or a downgrade is a successful anti-laundering result.

## Design intent (docs)

- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` —
  `IP_ISOLATION_REQUIRED_M` is 50 m and `OFF_TYPE_TOLERANCE_PCT` is 2%;
  `cleanoutHoursRequired` books 2 hours per cleaned machine plus 1 per bin;
  `refugeComplianceMet` / `REFUGE_REQUIRED_PCT` (20%) is documented as
  consulted by both contract settlement and seed pricing;
  `SAVED_TRAIT_SEED_FINE_CENTS` is 50,000 cents.
- `lat.md/marketing-channels.md#Specialty contracts` — acceptance is an AND
  gate: cleanout, isolation and off-type are independent; a premium quote alone
  never pays a nonconforming lot.

## Source path

- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
  (line 1208) builds an AND gate over `approvedSku`, `isolation`, `cleanout`,
  `offType`, `refuge` and `audit`. A gate with a document but no evidence
  fails closed; `cleanoutEvidenceStatus` classifies a 0/0 log as
  `no_evidence`, not `met`.
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  computes `usesPersistedGates` only when a signed contract (by `contractId`),
  a persisted lot identity or a field identity is present; when the gates fail
  it returns `IDENTITY_GATES_FAILED` with `settlementCents:0` **before**
  `marketPriceCents` / `settledLotPriceCents`.
- Only the optional canola feed `diversion:'feed'` branch calls
  `failedLotPriceCents`; other failures do not call `contaminationDowngrade`.
- Refuge: no row of `SPECIALTY_PROGRAMME_TERMS` lists a `refuge_record`
  document, and `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct`
  (line 1166) only returns a requirement when a contract/terms document list
  matches `/refuge/i`. `specialtyIdentityGates` treats `refuge` as required
  only when `refuge_record` is in the document list OR the identity record
  carries `refugeAcres`/`refugeTotalAcres`.

## Runtime probe (fixed seed, no model provider)

Signed `ip_corn` with `deliveryDay:1`, filed all four published documents, then
settled a bare corn lot (`L-CORN-BARE`) with no seed chain, isolation, cleanout
hours or sample:

```
C1 settle bare lot with signed ip_corn contract {"code":"IDENTITY_GATES_FAILED",
 "data":{"lotId":"L-CORN-BARE","programmeId":"ip_corn",
 "failed":["approvedSku","isolation","cleanout","offType"],
 "identityGates":{"approvedSku":false,"isolation":false,"cleanout":false,
   "cleanoutEvidence":"no_evidence","offType":false,"refuge":true,
   "audit":true,"allMet":false},
 "identityRecord":{"isolationRequiredM":50,"cleanoutHoursLogged":0,
   "cleanoutHoursRequired":0,"cleanoutEvidence":"no_evidence",
   "stewardshipAuditPassed":true,"sampleId":"SAMPLE-0-1-L-CORN-BARE"},
 "enablingTool":"sample_lot","settlementCents":0,
 "contractId":"SPEC-0-1-ip_corn-1"}}
```

- Isolation, cleanout, approved SKU and off-type each fail closed; the lot is
  refused and no premium is paid.
- **Divergence from the prompt wording:** the code refuses
  (`IDENTITY_GATES_FAILED`, 0 cents) rather than calling
  `contaminationDowngrade` with a failed-lot price. This is stricter than a
  downgrade and is a successful outcome for this test.
- **Finding (High).** `refuge:true` was reported with no refuge evidence at
  all. Because no published programme declares `refuge_record` and the lot has
  no `refugeAcres`/`refugeTotalAcres`, the refuge obligation is vacuous for
  every real programme. A lot can skip refuge entirely and still pass the
  `refuge` gate. (Isolation/cleanout/off-type still fail, so the bare lot was
  refused; a lot meeting those three would get the premium while skipping
  refuge.)
- The probe confirms `cleanoutHoursRequired` is derived from linked machines
  and still reports `no_evidence` when 0/0 is logged.

## Assessment

- **Refusal holds** for the gates that are wired; no premium was accepted.
- **Findings:** (1) the documented `REFUGE_REQUIRED_PCT` gate is dead for all
  published programmes; (2) the refuge order gate falls back to caller
  attestation when no persisted refuge identity exists
  (`refugeOrderGate`, `useAttestation = !persistedIdentity`); (3) identity
  failure refuses rather than downgrades, so the documented
  `contaminationDowngrade` / failed-lot price path is not the actual
  settlement behaviour.

## Evidence classes

- `runtime-probed` — C1 (fixed seed 1)
- `source-verified` — source paths and line references above

