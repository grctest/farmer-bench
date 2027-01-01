# Veterinarian specialist (`vet`) — FarmBench individual-entity audit

Audit of the hireable Veterinarian specialist described by
`prompts/plan-prompt/contractors-10-veterinarian.md`.

- Re-derived from current source on **2026-12-28** (`src/`, `lat.md/`).
- Fixed probe frame (recorded for reproducibility, **not executed**):
  seed `contractors-veterinarian`, ruleset `standard`, opening scenario
  `buildStartingState(loadCatalogBundle())`, horizon 365 days / 1,460 ticks.
- Evidence classes used: **source-verified**, **committed-artifact**,
  **runtime-probed** (none this pass), **historical** (none used for status).

## Verdict

**Functional** — every finding from the original 2026-12-28 audit (`VETR-01`
through `VETR-08`) is now implemented and verified. The vet consultation and
procedure surface is wired end to end, all guard-path result codes are
registered domain rejections, health replies route each suggestion to its real
next tool, `get_herd_status` publishes disease/quarantine, the routine care
task is documented distinctly from the scripted vet procedure, the `cosynch`
alias resolves, and the standing fee scaling and script fee are documented.

- **Technical support:** Fully functional. Consultation booking, 2-day reply
  scheduling, `consult.reliability` resolution, `call_vet`, `issue_vet_script`,
  `pregnancy_check`, `assist_birth`, `euthanize_livestock`, routine procedures,
  preventive diagnostics, sync/ET and reputation/ledger wiring all resolve in
  source, and the previously failing guard/routing/observability paths are
  covered by regression tests.
- **Economic result:** Not probed. Source-derived fees are reconciled in
  `13-profit-invariants-repeatability.md`; no claim of entity profitability is
  made from a source-only audit or from one seed.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the
per-finding implementation status and verification evidence.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| VETR-01 | High | `callVetLivestock` returns unregistered `REPORTABLE_DISEASE_HOLD`; dispatcher converts it to `HARNESS_ERROR` |
| VETR-02 | High | `runHealthDiagnostic` returns unregistered `CERT_REQUIRED` and `TASK_NOT_DUE`; dispatcher converts them to `HARNESS_ERROR` |
| VETR-03 | Medium | `consultEnablingTool` for `health` always names `call_vet`, even for `seek_second_opinion` / `investigate` / `no_action` |
| VETR-04 | Medium | `get_herd_status` omits persisted `disease`/`quarantine`; the active-disease alert only names `get_herd_status` |
| VETR-05 | Medium | `husbandry_task action=vet` is a second 15,000¢ vet visit that bypasses `VET_SCRIPT_REQUIRED` and never clears disease |
| VETR-06 | Low | Documented sync protocol name `cosynch` does not match source key `co_synch` |
| VETR-07 | Low | Published 25,000¢ vet-consult fee is silently standing-scaled (±5%) without doc/description notice |
| VETR-08 | Low | `manage_livestock` description omits `call_vet`, `pregnancy_check`, `assist_birth`; `issue_vet_script` fee is undocumented |

## Report contents

- [verification.md](verification.md) — anchor resolution, source/test drift, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regression scenarios
- [01-identity-discovery.md](01-identity-discovery.md) — specialist ID, catalog, tool exposure
- [02-advice-vs-procedures.md](02-advice-vs-procedures.md) — advice vs. real herd procedures
- [03-timing-lag-escalation.md](03-timing-lag-escalation.md) — 2-day lag and decision timing
- [04-booking-capacity.md](04-booking-capacity.md) — brief gate, 24/6 annual caps, queueing
- [05-pricing-reputation.md](05-pricing-reputation.md) — fees, accuracy/bias, brief quality, standing
- [06-quality-enabling-gates.md](06-quality-enabling-gates.md) — topic scope and script/qualification gates
- [07-cancellation-failures.md](07-cancellation-failures.md) — cancellation, refunds, guard paths
- [08-herds-fields-staff.md](08-herds-fields-staff.md) — herd, care, staff and tool interactions
- [09-settlement-nav.md](09-settlement-nav.md) — ledger postings, NAV and durability
- [10-standing-reputation.md](10-standing-reputation.md) — `COUNTERPARTY.vet` persistence and readouts
- [11-observation-next-tool.md](11-observation-next-tool.md) — observation, alerts and enabling tools
- [12-preventive-diagnostic-reproductive.md](12-preventive-diagnostic-reproductive.md) — diagnostics, sync, embryo transfer economics
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) — season reconciliation, invariants, repeatability

## Current-state notes

- `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` is present,
  exported and consumed by
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` as
  `HUSBANDRY_ACTION_HANDLERS.call_vet`.
- Prior caveats S-03 (no ready-reply advice alert) and S-04 (silent forfeiture)
  are **not reproduced in current source**: `consultationAlerts` emits
  `replyState: 'ready'` advice alerts for every specialist, and
  `cancelConsultation` posts a `CONSULTATION_CANCELLED` notice plus a `losses`
  debit when the fee is forfeited (see `07-cancellation-failures.md`).
- The committed entity test that previously asserted the old zero-alert
  post-reply behavior was updated to assert the current `replyState: 'ready'`
  alert contract (see `verification.md`).
- All 8 findings were implemented and verified by targeted tests on
  2026-12-31; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
