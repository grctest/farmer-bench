# Stage 08 — Failure modes and recovery — Waste duty

Verdict: **Partially functional**. Entity: `waste duty`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Overflow | Night sweep charges 500 (base spill penalty)c for waste duty, emits dated `MANURE_OVERFLOW` and clamps level; next night's fill is measured from the stored herd snapshot, so no repeated charge on unchanged herd. | source-verified |
| Missed collection | `advanceWasteNightTick` emits one `COLLECTION_MISSED` per year with `collect_waste`; non-destructive and marker-deduped. | source-verified |
| Dead stock | `deadStockCompliance` is live in `livestock-husbandry.ts:1380,1448`; a Night fine exists only under realism_v1/seam (M-10). | source-verified |
| Setback / winter | Both are 'free will with fines': committable, efficacy cut, violation recorded; no silent mint. | source-verified |
| Spreader capacity | `haulsForYear` caps 24 hauls/year with `RECORD_CAP_EXCEEDED`; insufficient inventory returns `INSUFFICIENT_INVENTORY` with unchanged state. | source-verified |
| Caller-forged nutrients | Registry derives nutrients from state and ignores caller nutrient keys (`tools/registry/manure.ts:180-195`). | source-verified |
| Rollback | All rejection paths return the original `state` object; no ledger posting occurs before validation completes. | source-verified |

## Findings touching this stage

- **M-10 (Medium, open)** — Expired dead-stock deadline Night poster is realism-gated, not universal. Fix: Either enable disposal compounding in the standard ruleset or document the realism gate in `lat.md/environmental-systems.md` and expose `enableDisposalCompounding` to the agent.
- **M-06 (Low, open)** — Prompt identity premise is stale: facility, species and duty tables are distinct. Fix: In audit prompts and facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for waste duty, with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` identified as separate species and duty tables.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (waste duty: 500 (base spill penalty)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
