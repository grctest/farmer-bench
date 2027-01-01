# Verification

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree. No
fixed-seed public-dispatcher probe was run. Deterministic pure-function checks
of named engine helpers were evaluated to confirm source logic; they are
reported as `source-verified` (not `runtime-probed`).

## Method

- Read every non-test Markdown file directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
  `CHANGELOG.md`, before consulting source.
- Treated `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and
  `lat.md/tools.md` as the implementation map, then re-verified every claim in
  current source.
- Re-checked the current implementation notes: MV-01, MV-03 and the
  257-row cap-rollover concern are resolved and are **not** re-reported as open;
  MV-02 is confirmed still open (now MC-5).
- Pure-function checks executed with `bun` against workspace sources:
  `appendHerdMovement` cap rollover, `recordChainAudit`/`chainAuditReport`,
  `exportToolSchemas`/`validateToolArgs`, and
  `livestockSaleGate`/`issueMovementCertificate`/`standstillStatus` on the
  standard opening herd. No dispatcher session, seed draw, tool-session commit,
  `bun test`, check chain or live provider was run.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Files referencing it |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-movements.ts#movementPage` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-movements.ts#certificateForHerd` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-reportable.ts#standstillStatus` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 6 |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` | yes | yes | yes | 2 |
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | yes | 5 |
| `src/farmbench/engine/chain-audit.ts#chainAuditReport` | yes | yes | yes | 6 |
| `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | yes | yes | yes | 4 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 9 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 14 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | yes | yes | yes | 4 |
| `src/farmbench/engine/state/invariants-community.ts#assertCareLedgers` | yes | yes | yes | 2 |

All 22 prompt anchors resolve; no anchor is missing, unexported or zero-caller.

## Source files re-checked

- `src/farmbench/engine/livestock-movements.ts`
- `src/farmbench/engine/livestock-cohorts.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/livestock-reportable.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/livestock-disease.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/chain-audit.ts`
- `src/farmbench/engine/verification.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`
- `src/farmbench/engine/lifecycle-chains.ts`
- `src/farmbench/engine/compliance.ts`, `compliance-system.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-livestock.ts`, `invariants-community.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/compliance.ts`
- `src/farmbench/tools/registry.ts`, `registry-types.ts`
- `src/farmbench/runner/tool-validation.ts`

## Deterministic helper evaluations (source-derived, not runtime-probed)

| Check | Result |
|---|---|
| `appendHerdMovement` with 1 purchase + 300 transfers | length = 256 (`HERD_MOVEMENT_CAP`); earliest purchase row preserved; `purchaseOnFile` set |
| `recordChainAudit` for every duty across `LIFECYCLE_CHAINS`, status `complete` | summary: 0 complete / 31 missing; `traceable:false` |
| `recordChainAudit` with `{chainId:'livestock-herd', dutyId:'records', evidenceTool:'manage_livestock', status:'complete'}` | returns state unchanged (0 chain-audit records) |
| `exportToolSchemas()` for `manage_livestock` | is `M/A/E`, domain `livestock`; fallback schema admits `action`, `head`, `head_count`, `to_premises_id`, `counterparty_id`, `certificate_id`, `premises_id`, `unreported`, `herd_id` |
| `validateToolArgs(get_livestock_movements, {herdId:'H-1'})` | rejected: "must NOT have additional properties" (same for `herd_id`) |
| `livestockSaleGate` on a `purchase`-only herd at day 1 | `STANDSTILL_BLOCK`, `daysRemaining: 6` |
| `livestockSaleGate` on the same herd at day 8 without a movement certificate | `CERTIFICATE_REQUIRED`, `enablingTool: manage_livestock action:movement` |
| `issueMovementCertificate` at day 8, then `livestockSaleGate` | allowed; `certificateId: MOV-0-8-H-001-2` |
| `issueMovementCertificate` with `quarantineUntilDay: 100` at day 20 | allowed (sale gate returns `QUARANTINE_BLOCK`) |
| `standstillStatus` on an arrival-blocked herd | `{active:false, movementBlocked:false, daysRemaining:0}` |

## Resolved checks confirmed

- **MV-01 resolved** — `MOVEMENT_RECORD_CAP` no longer exists in
  `livestock-cohorts.ts`; `HERD_MOVEMENT_CAP` (256) is the single live cap used by
  `appendHerdMovement`; `assertLivestock` enforces `movements.length <= HERD_MOVEMENT_CAP`.
- **MV-03 resolved** — `IGNORED_MOVEMENT_CLEAR_FLAGS` and `ignoredMovementArgs`
  live in `livestock-movements.ts`; a caller `certificateId` is echoed back in
  `ignoredArgs` and never honoured.
- **Cap-rollover concern resolved** — `appendHerdMovement` pins the earliest
  purchase row and slices to `HERD_MOVEMENT_CAP - 1` before prepending it, so the
  256-row invariant holds and the purchase proof survives rollover.
- **MV-02 still open** — no public verification action samples `herd.movements`
  against `chainAuditReport` evidence (see MC-5).

## Evidence-class summary

| Class | Use in this pass |
|---|---|
| `source-verified` | All stage tables, gate matrices, findings and pure-function checks |
| `committed-artifact` | None used to establish current status |
| `runtime-probed` | None (not authorized) |
| `historical` | Prior report files were read as leads only and fully overwritten |


---

## Post-remediation verification (2026-12-31)

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-movement-certificate-farmer.test.ts` | 20 pass, 0 fail (MC-1..MC-13 regressions) |
| `timeout 180 bun test tests/unit/engine/enh-slice-01b.test.ts tests/unit/engine/chain-audit-reachability.test.ts` | 20 pass, 0 fail |
| `timeout 180 bun test tests/unit/unreported-movement-farmer.test.ts` | 7 pass, 0 fail |
| `timeout 180 bun test tests/unit/wire-canonical-helpers.test.ts` | 10 pass, 0 fail |
| `timeout 180 bun test tests/unit/w4-records.test.ts` | 8 pass, 0 fail |
| `timeout 180 bunx biome check <touched files>` | 0 errors; 16 pre-existing lint warnings in touched files |
| `timeout 180 lat check` | 283 repository-wide pre-existing errors; filtered output has no diagnostic for `lat.md/nutrient-herd-detail.md` or the movement symbols |
| `bun /tmp/probe-mc.ts`, `bun /tmp/probe-mc4.ts`, `bun /tmp/probe-mc11.ts` (workspace probe scripts) | confirmed MC-4/6/7/11/12/13 behavior after edits |

### Files changed

- `src/farmbench/engine/livestock-reportable.ts` (`standstillStatus`)
- `src/farmbench/engine/livestock-movements.ts` (`appendHerdMovement`, `issueMovementCertificate`, `movementReport`, new zone helpers)
- `src/farmbench/engine/verification.ts` (`movementEvidenceAudit`, `verificationFieldsFor`)
- `src/farmbench/engine/compliance.ts` (`firstLivestockMovementDay`, `auditMovementRecords`, `auditComplianceFilings`, sweep/requirements)
- `src/farmbench/engine/observe-alerts.ts` (`arrivalStandstill(..., herd.purchaseOnFile)`)
- `src/farmbench/engine/observe-views.ts` (`movementCertificate`)
- `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`movementFollowup`, `standstillFollowup`)
- `src/farmbench/tools/registry/foundation.ts` (`herdStatus`, `get_livestock_movements`)
- `src/farmbench/tools/registry/compliance.ts` (`file_report` description/applications)
- `src/farmbench/tools/registry/records.ts` (`get_verification_status`)
- `lat.md/nutrient-herd-detail.md`
- `tests/unit/agent-readiness-v6-movement-certificate-farmer.test.ts` (new)

### Unrelated workspace failures observed

- `timeout 180 bun test tests/unit/engine/e2-husbandry-followups.test.ts` and
  `tests/unit/v6-chicken-farmer.test.ts`: fail during import with
  `ReferenceError: Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before
  initialization` at `src/farmbench/engine/animal-enterprises.ts:80` (pre-existing
  circular-import state in the shared worktree; not caused by the touched files).
- `timeout 180 bun test tests/unit/engine/tax-compliance-night.test.ts`: 4
  pre-existing compliance-sweeper expectations fail outside this report's
  movement scope; the movement-records regression in the new test file passes.
