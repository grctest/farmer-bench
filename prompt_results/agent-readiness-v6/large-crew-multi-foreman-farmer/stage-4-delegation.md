# Delegation — large-crew multi-foreman farmer

**Verdict: Fully functional for technical delegation — exhausted-hand recovery resolved (CRE-02).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `delegate_work_order` (`delegation.ts:590`), task tools (`registry/delegation.ts`) | schemas live | source-verified |
| Gates | `APPROVAL_REQUIRED`, `FOREMAN_TASK_ALLOWLIST`, no re-delegation of spray/harvest | live | source-verified |
| Progress | scheduler-owned progress/fuel/wear, `WORK_ORDER_REASSIGNED` | live | source-verified |
| Recovery | `OPERATOR_EXHAUSTED` → `rest_worker` (`workforce.ts:255,419`) | CRE-02 resolved | source-verified |
| Night | `advanceDelegationNight:379` fails closed on unreviewed critical work | live | source-verified |

## Trace

Delegated work converts proposed to queued and completes under the allowlist/approval gates; exhausted hired hands now get a real recovery tool (CRE-02 resolved).

## How to fix

No fix needed for the resolved recovery item; keep the worker-specific enabling tool.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Now fully functional — CRE-02 closed by the current symbols listed below. Current relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
