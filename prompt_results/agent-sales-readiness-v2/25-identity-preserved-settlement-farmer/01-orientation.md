# Stage 1 — Orientation

Does `buildObservation` show specialty contract terms, identity gates and sample status before a sale?

## What works

- `get_observation` returns a `sales` slice; when a signed specialty contract is within
  `NAMED_DEADLINE_HORIZON_DAYS` (60 days) of its delivery day, a `specialty_delivery`
  deadline row is published with `enablingTool: 'settle_specialty_contract'`
  (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`, lines 858-873).
  Observed seed-1 (`probe-identity-preserved.ts OBSERVE`): signing
  `ethanol_processor` with `deliveryDay: 20` surfaced
  `{"id":"specialty:delivery:SPEC-0-1-ethanol_processor-2","kind":"specialty_delivery","dueDay":20,"daysUntil":19,"amountCents":null,"enablingTool":"settle_specialty_contract","severity":"low"}`.
- `get_specialty_terms` is a real, phase-independent read (`phase: '*'`) that returns
  the full terms object — programme id, name, required documents, approved SKUs,
  premium, delivery day, obligations and traps
  (`src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms`, line 772).
  For `ip_corn` it returned `documents: ["approved_seed_sku","isolation_record","cleanout_log","off_type_sample"]`.

## What is broken or missing for an AI agent

### 1. Observed identity/sample/gate state never appears in `buildObservation` (HIGH)

`buildSalesObservationSlices` builds the `identityPreserved` list by filtering
inventory lots on `(lot as { programmeId?: string }).programmeId !== undefined || lot.grade === 'malting'`
(`src/farmbench/engine/observe-views.ts`, `buildSalesObservationSlices`, lines 2463-2481).

But `sample_lot` persists identity under **`lot.specialtyIdentity.programmeId`**
(`withLotIdentity` in `src/farmbench/tools/registry/markets-specialty.ts`, line 163):
the top-level `lot.programmeId` key is never written. The `credentials` slice itself is
only attached when `certifications.length > 0 || identityPreserved.length > 0 || chain !== null || apiState ...`
(observe-views.ts lines 2510-2535), so with no certifications the whole credentials block is absent.

Seed-1 dispatcher probe (`probe-identity-preserved.ts IP_CORN` / `ETHANOL`), after
`sample_lot` had persisted a full `lot.specialtyIdentity`:

```
"obs": { "credentialsPresent": false, "identityPreserved": null,
         "specialtyDeadlines": [ { "id": "specialty:delivery:...", "amountCents": null } ] }
```

There is **no field anywhere in the observation** that reports `identityGates`,
`failed`, `sampleId`, `cleanoutEvidence`, or the premium that a lot would earn. The
agent has to call `sample_lot` blind and read the response, or call `settle_specialty_contract`
and receive `IDENTITY_GATES_FAILED`.

### 1b. Production levers `specialty_sale` and `sell_specialty_ip` read the same dead key (MEDIUM)

`get_profit_levers` gates `specialty_sale`
(`src/farmbench/engine/profit-opportunities.ts` line 521) and `sell_specialty_ip` (line 673)
on `(lot as { programmeId?: string }).programmeId` / `lot.grade === 'malting'`.
`sample_lot` writes `lot.specialtyIdentity.programmeId`, never the top-level key, and
signing a contract writes `extendedSystems.signedSpecialtyContracts` (not the
`extendedSystems.specialtyContracts` seam line 675 reads). Probe
`prompt_results/.../probes/probe-specialty-loop.ts` (unchanged, seed 1) shows the
levers list stays `["direct_sale","contract_sale"]` after both signing and sampling —
the IP lever never appears.

Fix: use `lot.specialtyIdentity?.programmeId` and
`state.extendedSystems?.signedSpecialtyContracts?.contracts` in both conditions.

### 2. The specialty deadline publishes no money (MEDIUM)

`SpecialtyDeadline.amountCents` is hard-coded `null`
(`src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines`, line 120).
The signed contract's `premiumCentsPerBu`, `committedQuantity` and `deliveryDay` are
never rolled up into the observation, so the agent cannot see the value it is scheduling
for. `specialtyContractDeadlines` itself is an exported helper with **no caller** —
`namedDeadlines` re-implements the same loop in `observe-alerts.ts` (a drift risk and a
zero-caller export).

### 3. Contract terms are only visible when the deadline is close (MEDIUM)

A specialty contract signed on day 1 with the default delivery day 240 disappears from
`get_observation` for 180 days (probe `OBSERVE`: signing `ip_corn` with `deliveryDay: 300`
left `specialtyDeadlines: []`). There is no persistent "signed contracts" readout.

## How to fix

- In `buildSalesObservationSlices` (observe-views.ts:2463), filter on
  `lot.specialtyIdentity?.programmeId ?? lot.programmeId`, and add the derived gate
  summary (`specialtyIdentityGates(programmeId, deriveIdentityRecord(...))`) plus
  `sampleId`, `premiumCentsPerBu` and the enabling tool for the failing gate.
- Echo the contract's `premiumCentsPerBu` / `committedQuantity` into
  `SpecialtyDeadline.amountCents` and the observation, and surface signed contracts
  unconditionally (not only inside the 60-day deadline horizon).
- Wire `specialtyContractDeadlines` into `namedDeadlines` (or delete the duplicate).
