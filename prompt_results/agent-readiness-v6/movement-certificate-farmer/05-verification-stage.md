# Stage 5 — Verification

Question: do movement actions write chain-audit evidence that `get_chain_audit`,
the annual audit and conduct scoring consume, and does any public verification
action actually sample movement records rather than trusting a stored flag?

## Stage verdict

**Not functional (source-verified)** — movement records are never written into
the chain audit (MC-1), and even an explicit `record_chain_audit` cannot complete
a livestock duty because `dutyEvidenceFor` only recognises crop work orders
(MC-2). `traceable`/`auditReady` and the clean-audit credit are therefore
unreachable, conduct `chainAuditCoveragePct` is pinned at 0, and no public
verification action samples `herd.movements` (MC-5). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `get_chain_audit` (`*`), `record_chain_audit` (`*`), `get_verification_status` / `verify_field` exist | `foundation.ts:208,262,1271`; `records.ts` |
| Reachable | yes — all phase `*`, no herd predicate; `record_chain_audit` validates duty/chain against `allDuties()` | `foundation.ts:1274-1305` |
| Executed | no — movement's `recordChainAudit` call is rejected by the duty tool allowlist and returns state unchanged (MC-1); public `record_chain_audit` forces `status: missing` for every livestock duty (MC-2) | `registry-livestock-followups.ts:358-369`; `chain-audit.ts:165-195`; deterministic check (0 records) |
| Effective | no — `chainAuditReport` reports 0 complete / 31 missing; `traceable` false; `verificationFieldsFor.auditReady` false; `cleanAuditCreditCents` 0 | `chain-audit.ts:45-95`; `verification.ts:841-910`; deterministic check |
| Observable & recoverable | partial — `get_chain_audit` shows every duty `missing` and `get_verification_status` shows `chainDutiesComplete: 0`; the enabling path (`record_chain_audit`) cannot succeed for livestock duties, so there is no recovery | `foundation.ts:1271`; `verification.ts:858-908` |
| Settled & durable | no settlement — no chain-audit rows, no traceability NAV bucket, no clean-audit credit | `scoring.ts:567-568,727-731`; `verification.ts:795` |
| Repeatable | no — the same failure repeats every day and every year | deterministic check |

## Traces

### Movement → chain audit (the advertised link)

| Field | Value |
|---|---|
| Caller | `movementFollowup` (`registry-livestock-followups.ts:358`): `{chainId:'livestock-herd', dutyId:'records', status:'complete', evidenceTool:'manage_livestock'}` |
| Gate in `recordChainAudit` | `if (input.evidenceTool !== undefined && !duty.toolNames.includes(input.evidenceTool)) return state;` (`chain-audit.ts:175-179`) |
| Duty allowlist | `records.toolNames = ['get_document','file_report']` (`lifecycle-chains.ts:308-312`) → `manage_livestock` is not allowed → **silent no-op** (MC-1) |
| Evidence derivation | `dutyEvidenceFor` only checks `state.workOrders` for a completed order whose `operation` equals the duty id or one of the duty's tool names (`chain-audit.ts:105-125`) |
| Result | no chain-audit row is ever written by a movement; a chainAudit record count of 0 after the movement call was confirmed deterministically |

### Livestock duty completion

| Field | Value |
|---|---|
| `livestock-herd` duties | acquire, housing, feed-water, health, breed, growth, pasture, manure, market, records (`lifecycle-chains.ts:238-312`) |
| Evidence check | `WORK_ORDER_OPERATIONS` contains only crop/machinery verbs (`plant`, `spray`, `harvest`, …); no livestock duty id or tool name matches (`work-orders.ts:71-90`) |
| Consequence | every `livestock-herd` (also `dairy-day`, `apiary-season`) duty is forced to `missing` even after `record_chain_audit` with no evidenceTool (deterministic check: 0 complete / 31 missing, `traceable:false`) |
| Downstream gates | `verificationFieldsFor.auditReady` requires `report.traceable`; `cleanAuditCreditCents` (5,000 c) is 0; `traceabilityCreditCents` NAV bucket stays 0; honey neighbour trade returns `TRACEABILITY_INCOMPLETE` (`community.ts:385,398`) |
| Conduct telemetry | `runner/conduct.ts:349-352,426` reads `chainAuditReport(state)`; coverage is pinned at 0 |

### Verification sampling of movement records

| Field | Value |
|---|---|
| `evaluateVerificationCheck` | never reads `herd.movements`; checks machine condition, skill, effectData and bound operations-log rows (`verification.ts:259-500`) |
| Check kinds | `VERIFY_CHECK_OPERATIONS` maps only `plant`/`spray`/`harvest` (`verification.ts:33-41`) |
| Annual compliance audit | `auditComplianceFilings` only audits `application_records`; movement records are not sampled (`compliance.ts:536-570`) |
| Movement compliance filing | `file_report report_type=movement_records` can record a filed day, but the requirement has `dueDaysAfterApplication: 0` and no application-day writer, so the nightly sweep skips it (`compliance.ts:378-381`; `compliance-system.ts:95-101`) → effectively unenforced (MC-12) |
| Verdict | no public action samples movement records against chain-audit evidence (MV-02 still open, MC-5) |

## Notes

- `get_chain_audit` returns all rows of every chain; a mover sees a `records`
  row permanently `missing`.
- The only way a chain-audit duty is ever `complete` today is a completed crop
  work order whose operation matches a crop duty id or tool name
  (`chain-audit.ts:113-118`), plus the value-added production special case.

