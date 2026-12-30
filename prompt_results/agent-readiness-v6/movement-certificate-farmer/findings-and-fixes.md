# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/74-movement-certificate-farmer.md`.

Evidence class for every finding below: **source-verified** (current source read
plus deterministic helper evaluation). No fixed-seed dispatcher probe was run,
so no finding claims runtime success.

Ranking: Critical (core-loop blocker / state corruption / harness crash / money
mint) · High (advertised capability dead, materially misleading, economically
exploitable, or major compliance gap) · Medium (partial mechanic, hidden state,
material agent friction) · Low (localized schema/doc/helper drift).

---

## MC-1 — High: movement chain-audit write is a silent no-op

- **Where**: `src/farmbench/tools/livestock/registry-livestock-followups.ts`
  `movementFollowup` (`:358-369`); `src/farmbench/engine/chain-audit.ts`
  `recordChainAudit` (`:175-179`); `src/farmbench/engine/lifecycle-chains.ts`
  `LIVESTOCK_HERD_CHAIN` `records` duty (`:306-312`).
- **Symptom**: the movement action calls `recordChainAudit` with
  `evidenceTool: 'manage_livestock'`, but the `records` duty only allows
  `['get_document', 'file_report']`. `recordChainAudit` returns `state`
  unchanged, so no chain-audit row is ever written by a movement (confirmed:
  zero records after the call).
- **Fix**: in `movementFollowup` either (a) call `recordChainAudit` without an
  `evidenceTool` and extend `dutyEvidenceFor` to accept a movement-evidence
  predicate, or (b) add `'manage_livestock'` to the `records` duty's
  `toolNames` and add a `dutyEvidenceFor` branch that treats a pending
  `transfer` movement with a certificate id as evidence. Keep the engine's
  state-derived evidence rule (never trust the caller's status alone).
- **Regression (positive)**: buy a herd, wait past the arrival standstill, call
  `manage_livestock action=movement`, then `get_chain_audit` — the
  `livestock-herd/records` row is `complete` with an evidence note.
- **Regression (negative)**: call `record_chain_audit {chainId:'livestock-herd',
  dutyId:'records', status:'complete'}` on a herd with no movement row — the
  row stays `missing` (no forged evidence).

## MC-2 — High: livestock/dairy/apiary chain duties can never complete

- **Where**: `src/farmbench/engine/chain-audit.ts` `dutyEvidenceFor`
  (`:105-125`) and `recordChainAudit` (`:186-194`); `src/farmbench/engine/verification.ts`
  `verificationFieldsFor` (`:841-910`) and `cleanAuditCreditCents` (`:911`);
  `src/farmbench/engine/community.ts` `neighbourSaleBlock` (`:385,398`);
  `src/farmbench/runner/conduct.ts` `chainAuditProfile` (`:349-352`).
- **Symptom**: `dutyEvidenceFor` only looks for completed crop work orders whose
  `operation` matches a duty id or the duty's tool names. No `livestock-herd`,
  `dairy-day` or `apiary-season` duty id or tool name is a `WorkOrderOperation`
  (`work-orders.ts:71-90`). Every such duty is forced to `missing` even after
  `record_chain_audit` (deterministic check across all chains: 0 complete / 31
  missing). Consequently `chainAuditReport.traceable` is unreachable,
  `verificationFieldsFor.auditReady` is always false, `cleanAuditCreditCents`
  is always 0, the `traceabilityCreditCents` NAV bucket stays 0, honey neighbour
  trades are always `TRACEABILITY_INCOMPLETE`, and conduct
  `chainAuditCoveragePct` is pinned at 0. Movement does not even feed the
  evidence (MC-1).
- **Fix**: extend `dutyEvidenceFor` in `chain-audit.ts` with a per-chain
  state-derived evidence table for non-crop chains, e.g.:
  `livestock-herd/records` ← a `transfer`/`sale`/`processing` movement row with
  a certificate id; `health` ← a recent treatment record; `market` ← a `sale`
  row; `dairy-day/milk` ← today's `productUnits`; `apiary-season/harvest-sell`
  ← a honey lot / sale. Do not accept an operations-log row alone unless it is
  bound to a persisted record id.
- **Regression (positive)**: a herd with a movement certificate and a sale
  yields `get_chain_audit` `records` complete and `traceable` once other chains
  are complete.
- **Regression (negative)**: a fresh herd with no movement records keeps
  `records` missing; `record_chain_audit` with `evidenceTool` not in the duty's
  allowlist is still ignored.

## MC-3 — High: evasion fine lost on the product-sale outlet

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  `livestockProductGateBlock` (`:399-476`, called at `:841`); the gate's fine
  posting is `livestockSaleGate` (`:810-820`) → `postEvasionFine`
  (`livestock-sale-gate.ts:350-459`).
- **Symptom**: on an allowed herd the gate may have posted the 25,000 c
  unreported-movement fine and returned it in `gate.state`, but
  `livestockProductGateBlock` returns `null` on success and its caller keeps the
  pre-gate state. Eggs/dairy `sell_product` from an evading avian flock therefore
  never persists the fine (the other live-head outlets carry `gate.state`).
- **Fix**: change `livestockProductGateBlock` to return
  `{ state: gate.state, block: null }` (or return the updated state alongside
  `null`) and reassign `state` in `sellLivestockProduct` after the call. Do not
  change the refusal order.
- **Regression (positive)**: a layer herd with an `evasionMarker` sells eggs via
  `sell_product`; the ledger carries exactly one
  `settlement:livestock-evasion-fine:<movementId>` fine and the response echoes
  `evasionFineCents`.
- **Regression (negative)**: a clean herd sells eggs with no fine posting and no
  ledger change beyond the sale.

## MC-4 — Medium: arrival standstill invisible to the dedicated standstill read

- **Where**: `src/farmbench/engine/livestock-reportable.ts` `standstillStatus`
  (`:359-379`); `src/farmbench/tools/registry/foundation.ts` `herdStatus`
  (`:508`) and `get_livestock_movements` (`:1238`); `movementReport`
  (`livestock-movements.ts:788-802`).
- **Symptom**: `standstillStatus(herd)` reads only `herd.disease`, so a herd in
  its 6-day arrival standstill returns
  `{active:false, movementBlocked:false, daysRemaining:0}` (deterministic
  check); the same disease-only value is published as `standstill` by
  `get_herd_status` and `get_livestock_movements`. Only the observation herd
  object and `biosecurity:standstill` alert show the arrival clock.
- **Fix**: add an optional `arrival?: {blocked, daysRemaining}` input (or a
  `movements`/`ordinal` pair) to `standstillStatus` and have the three callers
  pass `herd.movements` + the clock ordinal so `active`/`daysRemaining` include
  the arrival standstill; also include `quarantineUntilDay` days remaining.
- **Regression (positive)**: a purchase at day 1 queried at day 2 returns
  `standstill_status {active:true, daysRemaining:5}` and `movementBlocked:true`.
- **Regression (negative)**: a herd with no purchases and no disease returns
  `active:false`, preserving `CERT-NATIVE` behaviour.

## MC-5 — Medium: no verification action samples movement records (MV-02)

- **Where**: `src/farmbench/engine/verification.ts`
  `evaluateVerificationCheck` (`:259-500`) / `VERIFY_CHECK_OPERATIONS` (`:33-41`);
  `src/farmbench/engine/compliance.ts` `auditComplianceFilings` (`:536-570`).
- **Symptom**: no public verification action reads `herd.movements`;
  `evaluateVerificationCheck` only checks machine condition, skill, effectData
  and bound operations-log rows; the annual compliance audit audits only
  `application_records`. Chain-audit rows are stored status strings with no
  movement sampling.
- **Fix**: add a movement-evidence check kind (or extend `dutyEvidenceFor` as in
  MC-2) that recomputes the last movement's certificate against
  `certificateForHerd` and the days-on-file, then feed it into
  `verificationFieldsFor` and the annual audit; a missing movement stub becomes
  a priced finding rather than a tip.
- **Regression (positive)**: a run with movement records passes the movement
  check; a run with a deleted/missing movement row fails it.
- **Regression (negative)**: a stubbed `record_chain_audit` without a movement
  record does not pass the check.

## MC-6 — Medium: movement permit ignores bought-in quarantine and zone geography

- **Where**: `src/farmbench/engine/livestock-movements.ts`
  `issueMovementCertificate` (`:258-410`); `src/farmbench/engine/livestock-sale-gate.ts`
  `livestockSaleGate` (`:564-700`); `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  `quarantineHerd` (`:1819-1866`).
- **Symptom**: the movement permit checks only `herd.disease.quarantined` and
  the arrival standstill (plus withdrawal). It never reads
  `herd.quarantineUntilDay`, `herd.disease.controlZoneMiles`,
  `herd.disease.standstillRadiusMiles` or the farm-level
  `diseaseControlZones`. Deterministic check: a herd with
  `quarantineUntilDay:100` at day 20 is refused every sale (`QUARANTINE_BLOCK`)
  but is still granted a movement certificate.
- **Fix**: in `issueMovementCertificate`, add the same quarantine/zone predicates
  the sale gate uses (`quarantineUntilDay > ordinal`, `insideControlZone` /
  `insideStandstillRadius` where distance is known, farm-zone check) and return a
  refusal with the enabling tool. Keep `unreported` limited to the documented
  HPAI case.
- **Regression (positive)**: `quarantine_herd` then `manage_livestock
  action=movement` returns `QUARANTINE_BLOCK` until the day passes.
- **Regression (negative)**: a normally cleared herd still receives a
  certificate after the arrival standstill.

## MC-7 — Medium: `get_livestock_movements` schema rejects `herdId`

- **Where**: `src/farmbench/tools/registry/foundation.ts`
  `PLACEHOLDER_TOOLS` entry `get_livestock_movements` (`:183-188`) and its
  `readToolArgKeys` narrowing in `src/farmbench/tools/registry.ts` (`:420-470`);
  handler reads `stringArg(input, 'herdId')` at `foundation.ts:1222`.
- **Symptom**: the exported provider schema has `additionalProperties:false`
  and no `herd_id` property (only `premises_id`, `certificate_id`, cursor,
  limit, etc.). `validateToolArgs(..., {herdId:'H-1'})` (and `herd_id`) fails
  with "must NOT have additional properties", so no caller can scope the page to
  one herd.
- **Fix**: give `get_livestock_movements` a hand-written `inputSchema`
  (`herd_id`, `cursor`, `limit`, optionally `premises_id`) or add a `herdId`
  mention to its description so the generated schema includes `herd_id`.
- **Regression (positive)**: `get_livestock_movements {herd_id:'H-001'}` passes
  `validateToolArgs` and returns only that herd's page.
- **Regression (negative)**: an unknown herd id returns `OK` with an empty
  `herds` list (or `UNKNOWN_ID`), not a full farm dump.

## MC-12 — Medium: movement-record compliance obligation is dormant

- **Where**: `src/farmbench/engine/compliance-system.ts`
  `COMPLIANCE_FILING_REQUIREMENTS` `movement_records` (`:94-101`);
  `src/farmbench/engine/compliance.ts` `sweepComplianceFilings`
  (`:357-390`) and `complianceRequirements` (`:984-1020`); `src/farmbench/tools/registry/compliance.ts`
  `file_report` (`:552-606`).
- **Symptom**: `movement_records` declares `dueDaysAfterApplication: 0` and no
  `dueDay`. The Night sweep skips it while `filedDay === null` and no
  application day exists, and `complianceRequirements` only shows it after
  `file_report` writes an `applied:` marker. Nothing ever writes that marker
  from a movement, so the 7,500 c/day (cap 150,000) penalty is never assessed
  and the agent gets no compliance prompt.
- **Fix**: either give `movement_records` a real due day (e.g. 30 days after the
  first movement of the year) or have `appendHerdMovement`/`movementFollowup`
  record the application day so the existing obligation is enforced; make
  `complianceRequirements` surface it for any farm with movement rows.
- **Regression (positive)**: a farm with movements past the deadline shows a
  `filing:movement_records` requirement and pays the capped penalty.
- **Regression (negative)**: a farm with no movements shows no movement filing
  requirement.

## MC-13 — Medium: bounded history can roll off the only movement certificate

- **Where**: `src/farmbench/engine/livestock-movements.ts`
  `appendHerdMovement` (`:166-199`) and `certificateForHerd` (`:439-481`).
- **Symptom**: only the earliest purchase row is pinned. The newest certificate
  is not. Deterministic check: purchase + one transfer (certificate) + 300
  `sale` rows → 256 rows, no transfer row, `certificateForHerd` returns `null` →
  the next legal sale returns `CERTIFICATE_REQUIRED` until another movement.
- **Fix**: in `appendHerdMovement`, pin the newest row carrying a `certificateId`
  the same way the earliest purchase is pinned (re-prepend it within the 256
  window), or persist a `latestCertificateId` stamp on the herd that
  `certificateForHerd` reads; keep `assertLivestock`'s id-uniqueness and cap.
- **Regression (positive)**: after heavy sale/birth/death traffic the latest
  movement certificate survives and a later sale is allowed.
- **Regression (negative)**: a herd with a purchase and no certificate still
  gets `CERTIFICATE_REQUIRED`.

## MC-8 — Low: observation calls `arrivalStandstill` without `purchaseOnFile`

- **Where**: `src/farmbench/engine/observe-alerts.ts` (`:3646`, `:4999`);
  gate calls in `livestock-movements.ts:265` and `livestock-sale-gate.ts:553`
  pass `herd.purchaseOnFile`.
- **Symptom**: for a legacy herd that has `purchaseOnFile` but no `purchase`
  movement row, the observation alert and `herds[].standstill` report no
  standstill while the sale gate blocks.
- **Fix**: pass `herd.purchaseOnFile` at both call sites.
- **Regression (positive)**: a purchase-only legacy herd raises the standstill
  alert.
- **Regression (negative)**: a herd with neither purchase row nor
  `purchaseOnFile` remains unblocked.

## MC-9 — Low: stale `MOVEMENT_RECORD_CAP` reference in `lat.md`

- **Where**: `lat.md/nutrient-herd-detail.md:43,45` still says the legacy
  `MOVEMENT_RECORD_CAP` exists in `livestock-cohorts.ts`; the constant was
  removed (MV-01 resolved) and `rg MOVEMENT_RECORD_CAP src/` finds nothing.
- **Fix**: delete those two sentences (doc-only; not modified in this audit).
- **Regression**: doc link checker reports no unresolved `#MOVEMENT_RECORD_CAP`
  reference.

## MC-10 — Low: `file_report` description does not advertise `movement_records`

- **Where**: `src/farmbench/tools/registry/compliance.ts` `file_report` entry
  (`:479-490`).
- **Symptom**: the description names only nmp / application_records / mmp /
  construction_review; named requirement ids (`movement_records`,
  `acreage_report`) are accepted by the handler but not advertised.
- **Fix**: append the accepted report types to the description (or generate the
  list from `COMPLIANCE_FILING_REQUIREMENTS`).
- **Regression**: the tool description contains `movement_records`.

## MC-11 — Low: alias/discovery and latest-row certificate drift

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts`
  `MANAGE_LIVESTOCK_ACTIONS` (`:3660-3694`); `registry-livestock-followups.ts`
  `FOLLOWUP_ACTION_HANDLERS` (`:1601-1603`); `observe-views.ts:6633-6660`.
- **Symptom**: `movement_permit`/`movement_paperwork` dispatch but are not in
  the advertised action enum; the observation `movementCertificate` reads the
  latest movement row, which after a legal sale is a `sale` row with no
  `certificateId`, so `hasCertificate` reads `false` even though the certificate
  is on file.
- **Fix**: add the aliases to the enum (or document them), and have the
  observation pick the most recent row carrying a certificate (or set
  `hasCertificate` from `certificateForHerd`).
- **Regression (positive)**: after a legal sale the observation still reports
  the on-file certificate.
- **Regression (negative)**: a herd with no certificate reports
  `hasCertificate:false`.

---

## Resolved items (not open findings)

- **MV-01** — the legacy `MOVEMENT_RECORD_CAP` alias is gone; `HERD_MOVEMENT_CAP`
  (256) is the single cap and `assertLivestock` enforces it.
- **MV-03** — `IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` live in
  `livestock-movements.ts`; caller `certificateId` and clear flags are echoed,
  not honoured.
- **Cap rollover** — `appendHerdMovement` pins the earliest purchase row and
  slices to 255 before prepending, so the 256-row invariant holds (deterministic
  check: 1 purchase + 300 transfers → 256 rows with the purchase preserved).

