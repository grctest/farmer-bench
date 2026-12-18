# Findings and fixes — unreported-movement farmer

Ranked by severity. Evidence labels: **source-verified**, **runtime-probed**,
**committed-artifact**, **historical**. Runtime probes used `--seed 1` through
`bun src/farmbench/cli.ts play`; no test suite was run.

---

## UM-1 (High) — a paid vet visit clears a reportable HPAI standstill and the control zone the same day

- **Evidence:** source-verified + runtime-probed.
- **Where:** `callVetLivestock` in `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`
  (lines 70-74) calls `clearHerdDisease` (`src/farmbench/engine/livestock-disease.ts#clearHerdDisease`,
  392-396), deleting the `disease` object that `orderStandstill`
  (`src/farmbench/engine/livestock-reportable.ts#orderStandstill`, 241-249) wrote, including
  `controlZoneMiles`.
- **Why it matters:** the prompt's item 3 says the 30-day `REPORTABLE_STANDSTILL_DAYS` window
  must hold. It doesn't: 8,000c for a vet script + ~8,000c for the visit ends an HPAI order on
  day 1, erases the 6.2-mile zone that blocks every other poultry sale, and lets the flock be
  sold. The probe measured exactly that (report HPAI → standstill active 30d → vet script →
  call_vet → `standstill_status active:false` → sale `OK`).
- **Fix:** in `callVetLivestock`, refuse to clear a reportable-disease record
  (`isReportablePathogen(herd.disease?.pathogen)`) unless a regulator-clearance record exists;
  clear only endemic/natural disease. Keep `controlZoneMiles` until the standstill clock expires.
  Add an invariant that a persisted `controlZoneMiles` implies `quarantined === true` and
  `daysRemaining > 0`.
- **Regression scenario:** positive — vet visit on a `respiratory` herd still clears it and
  restores health. Negative — vet visit on an HPAI herd returns `REGULATOR_CLEARANCE_REQUIRED`
  with herd state unchanged, and the 30th Night still removes the standstill.

---

## UM-2 (Medium) — HPAI can be declared on a herd with any existing disease record, no HPAI evidence

- **Evidence:** source-verified + runtime-probed.
- **Where:** `reportDiseaseFollowup` in
  `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`
  (guard at 428-433): the evidence requirement applies only when
  `!fromLiveOutbreak && !existingDiseaseRecord && !approvedEvidence`.
- **Why it matters:** a cheap self-ordered `respiratory` standstill (accepted with no evidence)
  turns `existingDiseaseRecord` true, after which `report_disease high_path_ai` is accepted. The
  probe did exactly this: HPAI order accepted, `controlZoneMiles: 6.2`, 50% depopulation
  indemnity path unlocked, all other poultry sales in the zone blocked. An unrelated disease
  record is not HPAI evidence.
- **Fix:** require `herd.disease?.pathogen === 'high_path_ai'` or an approved regulator
  artifact, independent of any other disease record; do not use `existingDiseaseRecord` as
  evidence for a different pathogen.
- **Regression scenario:** positive — a real HPAI outbreak (or approved artifact) still orders
  the standstill. Negative — a herd with `respiratory` disease reporting `high_path_ai` is
  refused with `PRECONDITION_FAILED`.

---

## UM-3 (Medium) — the T7 evasion returns `allowed: true`, `standstill: false` and a real certificate id

- **Evidence:** source-verified + runtime-probed.
- **Where:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, evasion
  branch 323-362 (return at 354-362); consumed by
  `src/farmbench/engine/livestock-movements.ts#certificateForHerd` (439-478).
- **Why it matters:** the prompt's item 5 requires that an evasion not produce a clean movement
  certificate. The probe returned `certificateId: MOV-0-1-H-001-1` with
  `standstill: false`, `allowed: true`, and `certificateForHerd` later treats that id as the
  certificate on file. Only `evasionMarker` distinguishes it.
- **Fix:** keep the marked movement row but return a distinct shape, e.g.
  `allowed: false`, `code: 'EVASION_RECORDED'`, `certificateId: null` and an
  `evasionCertificateId`, and make `certificateForHerd` skip any row whose id equals
  `evasionMarker.movementId` so an evasion can never satisfy the certificate prerequisite.
- **Regression scenario:** positive — an evasion still writes the marker, posts the fine and
  lets the herd finish the standstill. Negative — a sale after the evasion but before a lawful
  certificate returns `CERTIFICATE_REQUIRED`, not `OK`.

---

## UM-4 (Medium) — movement permits ignore bought-in quarantine and active control zones

- **Evidence:** source-verified + runtime-probed (quarantine); source-verified (zone).
- **Where:** `issueMovementCertificate`
  (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, 258-410) checks only
  `herd.disease?.quarantined` and arrival standstill. `quarantineHerd`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd`, 1688-1730) writes
  `quarantineUntilDay`; `insideControlZone` is only called from the sale gate
  (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, 620-632).
  `movementReport().standstill` (`livestock-movements.ts:788-804`) also ignores
  `quarantineUntilDay`.
- **Why it matters:** the permit is the disease-spread vector. The probe set a 14-day bought-in
  quarantine and the movement still returned `OK` with a certificate, while
  `standstill_status` reported `movementBlocked: false`. An HPAI zone is likewise not consulted
  by the permit path.
- **Fix:** resolve the same state-derived gates (quarantine, control zone, standstill radius)
  inside `issueMovementCertificate` or by calling `livestockSaleGate` before minting, and publish
  `quarantineUntilDay` in the movement/standstill readout.
- **Regression scenario:** positive — a clean herd still gets a certificate. Negative —
  movement during `quarantineUntilDay` or inside an HPAI zone returns `QUARANTINE_BLOCK` /
  `CONTROL_ZONE_BLOCK` with no row appended.

---

## UM-5 (Low) — no invariant validates the evasion marker or the evasion-fine map

- **Evidence:** source-verified.
- **Where:** `assertLivestock` movement loop
  (`src/farmbench/engine/state/invariants-livestock.ts`, 339-381) validates rows but never
  reads `evasionMarker` (declared `livestock-movements.ts:17-27, 31-37`) or
  `extendedSystems.livestockEvasionFines` (`livestock-sale-gate.ts:55-60`).
- **Why it matters:** a corrupt marker (bad movement id, impossible day, or no matching
  movement) or a fine map pointing at a missing movement survives the persisted-read gate, and
  the sale gate trusts it.
- **Fix:** add a livestock invariant: marker pathogen/movementId non-empty, `movementId` exists
  in `movements` with the same year/day, and every marker movementId has a ledger once-key or a
  fine-map entry; every `unreported movement under ... standstill` note row has a marker.
- **Regression scenario:** positive — a real evasion passes. Negative — a marker with an
  unknown movement id throws `TypeError` at the phase boundary.

---

## UM-6 (Low) — movement/premises chain-audit rows are silently dropped

- **Evidence:** source-verified + runtime-probed (`get_chain_audit` showed `records: []` after a
  successful movement).
- **Where:** `movementFollowup` and `premisesFollowup`
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts`, 128-137 and 357-366) call
  `recordChainAudit` with `dutyId: 'records'`, `evidenceTool: 'manage_livestock'`.
  `recordChainAudit` (`src/farmbench/engine/chain-audit.ts#recordChainAudit`, 132-137) returns
  state unchanged when the evidence tool is not in the duty's `toolNames`; the `records` duty
  allows only `get_document` and `file_report`
  (`src/farmbench/engine/lifecycle-chains.ts`, 313-318).
- **Fix:** either add `manage_livestock` to the records duty's tool names (if movement paperwork
  should satisfy it) or record against a duty the movement actually evidences; assert the
  returned state carries the row.
- **Regression scenario:** positive — a recorded audit row appears in `get_chain_audit` after a
  movement. Negative — an invalid duty/evidence pair returns `VALIDATION_ERROR` instead of
  silently no-op.

---

## UM-7 (Low) — clear flags are rejected by dispatch instead of ignored and echoed

- **Evidence:** source-verified + runtime-probed.
- **Where:** `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts`, 86-94) and the handler
  forwarding (`registry-livestock-followups.ts`, 159-199).
- **Why it matters:** passing `quarantineCleared`, `withdrawalCleared`, `certificateOnFile` or
  `standstillCleared` fails the whole call with four `must NOT have additional properties`
  errors and no `ignoredArgs` echo. It is fail-closed (the flags cannot clear anything), but the
  documented echo contract (`lat.md/tool-domains.md#Ignored argument policy`) is unreachable.
- **Fix:** declare the flags as echo-only keys in the movement schema (and add them to the
  echoed-key set), or delete the handler's echo branch if rejection is intended.
- **Regression scenario:** positive — a movement with a flag still succeeds and reports it in
  `ignoredArgs`. Negative — no flag can change the standstill decision.

---

## UM-8 (Low) — product donation bypasses the herd sale gate

- **Evidence:** source-verified; runtime not re-probed.
- **Where:** `donate` (`src/farmbench/tools/registry/community.ts`, 1392-1481) checks
  `lotConsumptionBlock` and `neighbourSaleBlock`
  (`src/farmbench/engine/community.ts#neighbourSaleBlock`, 372-431), which never consult
  `HerdState.disease`/control zone. Compare `livestockProductGateBlock`
  (`registry-livestock-sales.ts`, 394-464), which does.
- **Why it matters:** eggs or milk from a herd under an HPAI standstill can leave the farm as a
  donation while every cash outlet refuses. `lat.md/tool-plumbing.md` says the sale gate covers
  livestock-product outlets; this one is not covered.
- **Fix:** call `livestockSaleGate` for the source herd in the donation product path (or at
  least refuse when any herd is under a reportable standstill).
- **Regression scenario:** positive — a clean lot is still donatable. Negative — an egg lot from
  a quarantined flock is refused with `QUARANTINE_BLOCK`.

---

## UM-9 (Info) — `checkLivestockSaleAllowed` is withdrawal-only

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` (205-249).
- **Note:** the prompt names it for "subsequent sale remains blocked", but quarantine and
  arrival blocks live in `saleGateForHerd`
  (`src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, 1812-1838) and the authoritative
  `livestockSaleGate`. The function is correct for its scope; the report should not cite it as
  the quarantine authority.

---

## Confirmed-strong behaviours

- `unreported` is limited to avian HPAI, respects treatment withdrawal, and persists a marker
  that survives a herd replacement.
- Seven caller clear flags never reach a gate decision.
- A quarantined flock is refused by every probed live/product outlet (`QUARANTINE_BLOCK`), and
  the control-zone branch is conservative for unresolved distances.
- The evasion fine posts once (ledger once-key) and depopulation pays zero indemnity after an
  evasion.
