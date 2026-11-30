# Stage 8 — Failure modes and recovery — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Mode | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Overflow | Night sweep charges the kind-derived fine (12,000/18,000/8,000¢), emits dated `MANURE_OVERFLOW` and clamps level; `manureOverflowMarks` prevents repeat charging on an unchanged herd (`manure-storage.ts:514-557,616-620`). | source-verified |
| Missed collection | `advanceWasteNightTick` emits one `COLLECTION_MISSED`/year with `collect_waste`; marker-deduped, non-destructive. | source-verified |
| Dead stock | `deadStockCompliance`/`advanceDisposalCompounding` (`livestock-husbandry.ts:1425-1497`) post a compounding fine only under `realism_v1`/seam (M-10, waste-duty entity). | source-verified |
| Setback / winter | Committable with efficacy cut and `manure_runoff`/`manure_window` violations; no silent mint (`manure-storage.ts:937-964`). | source-verified |
| Spreader capacity | `haulsForYear` caps 24 hauls/year with `RECORD_CAP_EXCEEDED` (`:687-689`); insufficient inventory returns `INSUFFICIENT_INVENTORY` unchanged. | source-verified |
| Caller-forged nutrients | `apply_manure` derives nutrients from state and ignores caller nutrient keys (`tools/registry/manure.ts:180-195`). | source-verified |
| Rollback | All rejection paths return the original `state`; no ledger posting before validation. | source-verified |

## Findings touching this stage

- **M-06 (Low, open)** — prompt identity premise stale (three distinct tables).

## Source anchors

`manure-storage.ts#advanceManureStorageNight`, `#haulsForYear`, `#applyFinishedCompost`; `tools/registry/manure.ts`; `livestock-husbandry.ts#advanceDisposalCompounding`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `observe-alerts.ts#noticeEnablingTool`, `repair / status path`. No dispatcher probe, live provider, `bun test` or full suite was run.
