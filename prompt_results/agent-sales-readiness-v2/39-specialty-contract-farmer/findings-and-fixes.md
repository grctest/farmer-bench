# Findings and fixes - 39 specialty-contract farmer

Verdict: **partial**. Identity gates and engine pricing are enforced, caller
price/identity marks are echoed as ignored, and cash really posts; but the
"filed documents" requirement is a checkbox, the stewardship audit fails open,
and isolation evidence is caller-supplied. Severities: **3 high, 6 medium,
5 low**. Source-only audit: runtime not re-probed.

## High

### H1 - Documents are checkbox ids and are skipped without a contract
- Evidence: `file_specialty_document` appends only a document id
  (`src/farmbench/tools/registry/markets-specialty.ts:566-618`); settlement
  checks membership only (`markets-specialty.ts:1022-1038`); with a persisted
  `specialtyIdentity` and no `contractId`, the check is skipped entirely
  (`markets-specialty.ts:1157-1161`) while the IP premium still pays
  (`:1384-1389`, `:1413`).
- Fix: persist typed evidence per document and gate on it; require a signed
  contract for every programme premium.

### H2 - Stewardship audit gate fails open
- Evidence: `deriveIdentityRecord` writes
  `stewardshipAuditPassed: !audit.blocked` (`markets-specialty.ts:359`);
  `stewardshipAudit` blocks only for saved trait seed
  (`src/farmbench/engine/specialty-contracts.ts:398-407`), derived from a seed
  chain that may be absent (`markets-specialty.ts:302-305`). The gate then passes
  (`specialty-contracts.ts:1254-1256`).
- Fix: require a persisted audit record; default `audit` to false when the
  programme declares `requiresStewardshipAudit`.

### H3 - Isolation evidence is caller-supplied
- Evidence: `record_isolation` stores the caller `distanceM`
  (`markets-specialty.ts:704-759`); the gate reads it back
  (`markets-specialty.ts:299-301`, `specialty-contracts.ts:1222-1231`); the
  stored `neighbouringCrop` is never checked.
- Fix: derive the distance from field geometry and neighbour crop data (or
  require a validated sample reference) and gate on that.

## Medium

### M1 - Malting settlement reports a different figure than it posts
- Evidence: posts `maltingSettlementCents` (`markets-specialty.ts:1562-1573`)
  but returns `settlementCents: amount` (`:1575`), with `ipSettlementCents`
  also present (`:1585`).
- Fix: return the posted figure and label the commodity figure separately.

### M2 - `specialtyContractDeadlines` is dead and duplicated
- Evidence: no caller (`markets-specialty.ts:102-126`); `namedDeadlines`
  rebuilds it (`src/farmbench/engine/observe-alerts.ts:577-592`).
- Fix: delete it or call it from `namedDeadlines`.

### M3 - `allMet` treats `cleanoutEvidence` as a boolean
- Evidence: `Object.values(gates).every(Boolean)`
  (`specialty-contracts.ts:1266`) accepts `'short'`/`'no_evidence'`;
  `specialtyIdentityFailures` (`:1269-1274`) therefore never reports them.
- Fix: exclude the string field from `allMet` and the failure list, or convert
  it to a boolean.

### M4 - Listed programme documents have no gate
- Evidence: `moisture_record`, `test_weight_record`, `grade_certificate`,
  `malting_spec`, `oil_spec`, `oil_quality_spec`, `cure_holding_log`,
  `cool_holding_log`, `hand_harvest_labour_record`, `moisture_certificate`,
  `delivery_slot` appear in `SPECIALTY_PROGRAMME_TERMS`
  (`specialty-contracts.ts:669-1033`) but `specialtyIdentityGates`
  (`:1194-1267`) implements no check for them.
- Fix: implement one gate per document or remove the document from the terms.

### M5 - A premium can be paid without a signed contract
- Evidence: with a sampled `specialtyIdentity` and no contract,
  `usesPersistedGates` is true (`markets-specialty.ts:1157-1161`), the premium
  is computed (`:1363-1389`) and posted (`:1611-1622`).
- Fix: require `contract !== undefined` (or a published no-contract band) for
  `ipPremiumCentsPerBu > 0`.

### M6 - Delivery window and standing consequences are not enforced
- Evidence: settlement never compares `contract.deliveryDay`/`deliveryYearIndex`
  with the clock (`markets-specialty.ts:1401-1408` only prices shortfall against
  `committedQuantity`); the terms trap promises a standing hit
  (`specialty-contracts.ts:887`) that no code applies.
- Fix: enforce the window or charge a published late fee; apply a standing
  delta for missed deliveries.

## Low

### L1 - No contract cancel/expiry; hard cap of 12
- Evidence: signed contracts stay `signed` forever; cap at
  `markets-specialty.ts:88`, checked at `:485-491`.
- Fix: add cancel/expiry tools.

### L2 - `sample_lot` is the only gate preview and it mutates state
- Evidence: `markets-specialty.ts:674-680` writes lot and field identity.
- Fix: add a dry-run/read-only mode.

### L3 - Premium values are engine constants without a catalog/calibration source
- Evidence: `premiumCentsPerBu` literals in
  `specialty-contracts.ts:669-1033`.
- Fix: move to catalog or the provisional register with calibration bands.

### L4 - Partial sales price against the whole lot quantity
- Evidence: `settledLotPriceCents({ quantity: lot.quantity, ... })` at
  `markets-specialty.ts:1275-1276` while a smaller `quantity` is sold
  (`:996`).
- Fix: pass the sold quantity.

### L5 - `varietyApproved` defaults to true
- Evidence: `markets-specialty.ts:327`.
- Fix: default false unless a state writer stamps approval.
