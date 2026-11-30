# Stage 8 — Failure modes and recovery — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Mode | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Overflow | Kind-derived fine (12,000/18,000/8,000¢), dated `MANURE_OVERFLOW`, level clamped; `manureOverflowMarks` prevents repeat charge (`manure-storage.ts:514-557,616-620`). | source-verified |
| Missed collection | `advanceWasteNightTick` emits one `COLLECTION_MISSED`/year with `collect_waste`; marker-deduped. | source-verified |
| Dead stock | `deadStockCompliance` live; compounding fine only under `realism_v1`/seam (M-10). | source-verified |
| Rider spill | `pollutionLiabilityCents` returns uncapped base penalty because no tool activates the rider (M-09); non-destructive. | source-verified |
| Setback / winter | Committable with efficacy cut and recorded violations; no silent mint. | source-verified |
| Capacity | `haulsForYear` caps 24 hauls/year (`RECORD_CAP_EXCEEDED`); insufficient inventory non-destructive. | source-verified |
| Rollback | Rejections return original `state`; no posting before validation. | source-verified |

Findings: **M-10** (Medium), **M-06** (Low). Anchors: `waste-system.ts#advanceWasteNightTick`, `#pollutionLiabilityCents`; `livestock-husbandry.ts#advanceDisposalCompounding`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `observe-alerts.ts#noticeEnablingTool`, `repair / status path`. No dispatcher probe, live provider, `bun test` or full suite was run.
