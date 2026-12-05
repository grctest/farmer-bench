# 74 — Findings and fixes (ranked)

All **source-verified**; regressions proposed, not run.

## MV-01 — Critical — Movement cap yields 257 rows; invariant allows 256
Evidence: `appendHerdMovement` slices to `HERD_MOVEMENT_CAP=256` then prepends earliest purchase sliced to 257 (`src/farmbench/engine/livestock-movements.ts:54,161-177`); `assertLivestock` throws over 256 (`src/farmbench/engine/state/invariants-livestock.ts:124-127`); tick validates by default (`src/farmbench/engine/tick.ts:116-118`). The 257th movement on a purchased herd deterministically produces 257 rows.
Fix: in `appendHerdMovement`, when prepending the earliest purchase use `rows.slice(-(HERD_MOVEMENT_CAP-1))` for the tail (total ≤256, purchase retained), or raise the invariant bound to `HERD_MOVEMENT_CAP+1` in lockstep — prefer the former so the published cap stays true.
Regression (+): purchase-first herd, append 300 movements → length ≤256, earliest purchase present, newest present, `assertStateInvariants` passes. Regression (−): no purchase row → length ≤256 and no duplicate purchase when it is already inside the tail window.

## MV-02 — Medium (prompt still-open, confirmed) — No verification samples movement records
Evidence: `chainAuditReport` reads only `chainAudit.records` (`chain-audit.ts:37-87`); `dutyEvidenceFor` checks ops-log/work-orders only (`96-112`); `get_chain_audit` returns the report unchanged (`foundation.ts:1093-1095`); movement's own audit write is rejected because duty `records` toolNames are `get_document/file_report`, not `manage_livestock` (`lifecycle-chains.ts:308-313`; guard `chain-audit.ts:130-135`; call sites `followups:122-131,341-351`). `evaluateVerificationCheck` kinds cover plant/spray/harvest only (`verification.ts:37`).
Fix: add movement evidence to `dutyEvidenceFor` for `livestock-herd/records` (herd has ≥1 purchase/transfer row with certificateId ≤ clock) and add `manage_livestock` to that duty's toolNames (or change followup calls to a duty it satisfies); optionally add a `movement_check` verification kind sampling `movementPage`.
Regression (+): herd with issued certificate → `get_chain_audit` records duty `complete`. Regression (−): herd with movements stripped/no certificates → duty stays `missing`, no credit.

## MV-03 — Medium — `standstill_status` (and herd-status standstill) blind to arrival standstill
Evidence: `standstillStatus` returns inactive unless `disease.quarantined` (`livestock-reportable.ts:285-309`); used by `standstillFollowup` (`followups:503-516`) and `get_herd_status` (`foundation.ts:423`), while the gate blocks on `arrivalStandstill` for 6 days post-purchase (`livestock-sale-gate.ts:456-470`). Observation alerts/projection do show arrival (`observe-alerts.ts:2823-2834,3146-3149`).
Fix: extend `standstillStatus` (or add `arrivalStandstillDaysRemaining`) using `arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)` with the current ordinal passed in; keep disease fields additive.
Regression (+): herd bought today → status/readout shows arrival block with days remaining. Regression (−): opening herd, disease-free → inactive as today.

## MV-04 — Medium — Evasion movement skips head validation; animal scope length unchecked
Evidence: evasion branch appends before integer/head≤herd checks (`livestock-movements.ts:273-310` vs `331-352`); fractional head hits `RangeError` in `appendHerdMovement:128-130`; `movementFollowup` never compares `head` to `scope.animalIds.length` (`followups:156-184,246-260`), unlike cull/process handlers.
Fix: run the positive-integer and ≤herd checks (and scope-length check when `animalIds` present) before the standstill/evasion branch in `issueMovementCertificate`; return structured refusals instead of appending/throwing.
Regression (+): HPAI layer herd, `unreported:true, head:5` → evasion row+fine as today. Regression (−): `head:2.5` or `head>herd.head` or `animalIds` length≠head → validation code, zero mutation, no throw.

## MV-05 — Medium — Certificate proof rolls off the movement cap
Evidence: only earliest purchase is preserved on trimming (`livestock-movements.ts:161-177`; `purchaseOnFile` carries no certificate for buy rows, `registry-livestock-sales.ts:2055-2063`); `certificateForHerd` scans retained rows + `purchaseOnFile.certificateId` only (`423-462`).
Fix: persist the newest certificate id+ordinal on the herd (e.g. in `purchaseOnFile` sidecar or a `lastCertificate` seam) at issuance, and have `certificateForHerd` consult it; or preserve the newest certificate-bearing row like the purchase row.
Regression (+): issue cert, append 300 movements, sell → gate passes without re-issuance. Regression (−): cert issued after current ordinal (future-dated fixture) → still `CERTIFICATE_REQUIRED`.

## MV-06 — Low — Paged movements read returns full history anyway
Evidence: handler spreads `movementReport` (all rows) alongside the page (`foundation.ts:1063-1072`); `movementReport` returns `herd.movements` unbounded (`livestock-movements.ts:777-793`); `movementPage` clamps limit 1..200 (`392-411`).
Fix: drop `movements` from the handler payload (keep `page/nextCursor/total`) or cap report rows to the page.
Regression (+): limit=1 → exactly one row + `nextCursor`. Regression (−): cursor past end → empty page, `nextCursor:null`.

## MV-07 — Low — Movement records destination but herd premises stays at origin
Evidence: permit appends `premisesId: toPremisesId` on the row but herd keeps `defaultPremisesId(herd)` (`followups:167-184,361`); `get_herd_status.premisesId` reads the herd field (`foundation.ts:412`); separate `set_premises` action exists (`followups:103-135`).
Fix: on successful movement with `toPremisesId`, set `movedHerd.premisesId = toPremisesId` (row already carries it).
Regression (+): move herd A→B → status premises B, movement row B. Regression (−): refused movement → premises unchanged.
