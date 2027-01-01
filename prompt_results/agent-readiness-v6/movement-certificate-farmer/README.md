# Prompt: The movement-certificate farmer

Agent-readiness v6 audit of `prompts/scenario-prompts/74-movement-certificate-farmer.md`,
re-derived from current `src/` and current `lat.md/` on 2026-12-29. No runtime
public-dispatcher probe was run.

## Current verdict (post-remediation, 2026-12-31)

**Fully functional** (source-verified and covered by targeted regression tests;
no fixed-seed 365-day dispatcher probe was run).

| Axis | Result | Evidence class |
|---|---|---|
| Technical support | Fully functional: the movement-permit loop (purchase → 6-day arrival standstill → movement certificate → sale) is exposed, state-derived, gate-parity checked and observable; movement chain-audit evidence persists, non-crop chain duties complete from persisted state, quarantine/zone geography blocks the permit, the standstill read includes arrival/quarantine, the bounded ledger retains the newest certificate, and the annual movement audit samples persisted movement records | `source-verified`, `regression-tested` |
| Economic result | Not re-probed. Source-derived: a movement certificate costs no cash and no ledger entry; economic viability over a fixed-seed 365-day season was not measured | `source-derived arithmetic` (not `runtime-probed`) |

All findings MC-1..MC-13 are implemented and verified. Regression coverage lives
in `tests/unit/agent-readiness-v6-movement-certificate-farmer.test.ts` (20
passing tests); exact commands and results are in
[verification.md](verification.md). Per-finding implementation detail is in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

| Finding | Status |
|---|---|
| MC-1, MC-2, MC-3, MC-7, MC-11 (aliases) | Implemented in current source; regression tests added |
| MC-4, MC-6, MC-8, MC-11 (observation) | Implemented and regression-tested |
| MC-5, MC-10, MC-12, MC-13 | Implemented and regression-tested |
| MC-9 | lat.md corrected; `lat check` reports no error for the edited file |

The original 2026-12-29 audit evidence is preserved below as a pre-remediation
snapshot.

## Pre-remediation audit snapshot (2026-12-29)

**Partially functional** (source-verified).

| Axis | Result | Evidence class |
|---|---|---|
| Technical support | Partially functional: the everyday mover loop (purchase → 6-day arrival standstill → movement certificate → sale) is exposed, reachable, executed and effective across every sale outlet, but the paperwork evidence chain is dead (chain-audit writes never persist and livestock chain duties can never complete), the movement permit ignores two quarantine sources, and the arrival standstill is invisible to the dedicated standstill read | `source-verified` |
| Economic result | Not re-probed. Source-derived: a movement certificate costs no cash and no ledger entry, so the persona's edge is purely the sales it unlocks; economic viability over a fixed-seed 365-day season was not measured | `source-derived arithmetic` (not `runtime-probed`) |

No fixed-seed public-dispatcher probe was run: the prompt permits one only with
explicit operator authorization, which was not granted in this pass. Nothing
below is claimed as `runtime-probed`, and no source-only result is presented as
proof that a dispatcher path succeeds end-to-end.

## Run model recorded for this audit

| Field | Value |
|---|---|
| Seed | `1` (recorded for the planned run; no dispatcher probe executed, so no draw was consumed) |
| Ruleset | `realism_v1` (`resolveRunConfig`, `src/farmbench/engine/run-config.ts:236`) with `livestock.detail: 'individual'` (`resolveLivestockDetail`) |
| Opening scenario | canonical `standard` opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`): one layer herd `H-001` (60 head) plus cash, operating line and one management-zone field |
| Active domains | `livestock` is present at opening; movement/certificate routes unlock on `state.livestock.length > 0` |
| Horizon | 365 days = year 0 day 1 → year 1 day 1; 1,460 phase ticks (morning/afternoon/evening/night) |
| Persona goal | never trip a standstill, keep movement paperwork current, sell legally and turn a profit |

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` on 2026-12-29, plus
  deterministic pure-function evaluation of named engine helpers (no dispatcher).
- `committed-artifact` — not relied on for current status.
- `runtime-probed` — none in this pass.
- `historical` — prior audit reports were used only as leads, never as proof.

## Findings summary (pre-remediation snapshot)

| ID | Severity | Finding |
|---|---|---|
| MC-1 | High | `manage_livestock action=movement` calls `recordChainAudit` with an `evidenceTool` the `records` duty does not allow, so the call silently returns state unchanged and never writes a chain-audit row |
| MC-2 | High | `dutyEvidenceFor` only recognises completed crop work orders, so every `livestock-herd` (and `dairy-day`/`apiary-season`) chain duty is forced to `missing`: `chainAuditReport.traceable` is unreachable, so `auditReady`, the clean-audit credit and the honey neighbour-trade traceability gate are dead |
| MC-3 | High | `livestockProductGateBlock` drops `gate.state` on the success path, so an unreported-movement evasion fine posted by the gate is discarded on `sell_product` (eggs/dairy) instead of settling |
| MC-4 | Medium | `standstillStatus` (and `get_herd_status.standstill`, `get_livestock_movements.standstill`) reports only the disease quarantine; the 6-day arrival standstill reads `active:false, movementBlocked:false` |
| MC-5 | Medium | No public verification/audit action samples `herd.movements` against `chainAuditReport`; the annual compliance audit only audits `application_records` (MV-02 still open) |
| MC-6 | Medium | `issueMovementCertificate` ignores `herd.quarantineUntilDay` (`quarantine_herd`) and persisted control-zone/standstill-radius geography, so a quarantined or zone-blocked herd can still be issued a movement permit while sales are blocked |
| MC-7 | Medium | The provider schema for `get_livestock_movements` rejects `herdId`/`herd_id` ("must NOT have additional properties") even though the handler reads it, so one herd's movement page cannot be requested |
| MC-12 | Medium | The `movement_records` compliance requirement has no due day and no application-day writer, so the 7,500 c/day obligation is effectively dormant |
| MC-13 | Medium | Only the earliest purchase row is pinned through the 256-row cap; the newest movement certificate can roll off after 256 sale/birth/death rows, so a later legal sale returns `CERTIFICATE_REQUIRED` |
| MC-8 | Low | Observation alert and `herdDecisionProjection` call `arrivalStandstill(movements, ordinal)` without `herd.purchaseOnFile`, drifting from the gates (legacy purchase-only herds) |
| MC-9 | Low | `lat.md/nutrient-herd-detail.md` still describes a legacy `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts` that no longer exists |
| MC-10 | Low | `file_report` description names only nmp/application_records/mmp/construction_review; the `movement_records` requirement id is not advertised |
| MC-11 | Low | Movement aliases (`movement_permit`, `movement_paperwork`) dispatch but are absent from `MANAGE_LIVESTOCK_ACTIONS`; the observation `movementCertificate` reads the latest row (often a `sale`), so `hasCertificate` can read `false` after a legal sale |

Full detail, exact fixes and regressions are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — re-derivation method, anchors, evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions
- [01-orientation.md](01-orientation.md) — stage 1: orientation and read consistency
- [02-logging-and-certificates.md](02-logging-and-certificates.md) — stage 2: movement action, aliases, cap and paging
- [03-arrival-discipline.md](03-arrival-discipline.md) — stage 3: purchase, standstill, certificate timing and release
- [04-standstill-and-quarantine.md](04-standstill-and-quarantine.md) — stage 4: reportable orders, Night clock, evasion guard
- [05-verification-stage.md](05-verification-stage.md) — stage 5: chain audit, audits and verification
- [06-sale-interplay.md](06-sale-interplay.md) — stage 6: outlet parity across every sale path
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md) — stage 7: bounded history, repeatability and economics

## Method

- Worked source-first: all stage findings come from the current `src/` tree and
  the current `lat.md/` design docs, with `lat.md/` treated as the map rather
  than proof of runtime success.
- Ran only deterministic pure-function checks of named engine helpers
  (`appendHerdMovement` cap rollover, `chainAuditReport` after `recordChainAudit`,
  `validateToolArgs` / `exportToolSchemas` for the movement reads, and
  `livestockSaleGate` / `issueMovementCertificate` on a starting-state herd).
  These are source-derived, not fixed-seed dispatcher probes.
- Did not run `bun test`, the full check chain, or a live model provider.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
- Did not touch `prior/` or `probes/` (none exist in this folder).

