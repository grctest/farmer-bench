# Verification — manure pit

Scope: source-only; `bun test`, check chain and live model providers not run; no dispatcher probe authorized.

| Check | Method | Result |
| --- | --- | --- |
| `pit` priced with 12,000¢ overflow / 1.2¢ per kg capacity | `manure-storage.ts:86,312` | Pass — source-verified |
| `MAX_MANURE_FACILITIES = 12`; record cap enforced | `:102,355` | Pass — source-verified |
| `advanceManureStorageNight` live via Night | `finance-system.ts:53,147` | Pass — source-verified |
| Mass fill from single herd authority + overflow fine once | `manure-storage.ts:510-557,614-620` | Pass — source-verified |
| `dailyManureKg` vs night fill labelled on status | `tools/registry/manure-storage.ts:76-84` | Now-fixed — source-verified |
| `manureStorageSafe`/`manureReconciliation` live | multiple callers above | Now-fixed — source-verified |
| MMP 500 AU / 25,000¢ filing / annual fee | `manure-management.ts:12,14,219` | Pass — source-verified |
| Construction-review notice tool | `observe-alerts.ts:2310-2311` | Now-fixed — source-verified |
| Setback 30/30/90 m and winter gate | `manure-application.ts:560,630,205` | Pass — source-verified |
| `applyFinishedCompost` → `applySoilAmendment` | `manure-storage.ts:885-900` | Pass — source-verified |
| Facility condition decay | `finance/household-night.ts:40-52` | Now-fixed — source-verified |
| Field-scout facility read | no `scout*` tool reads manureStorage | **M-04** — source-verified |
| Named caps in invariant | literals 12/12/24 | **M-05** — source-verified |
| Fixed-seed 365-day terminal state / profitability | not re-probed | **Not verifiable** |

Evidence: **source-verified** throughout; **committed-artifact** for catalog JSON; **runtime-probed = none**.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `manure-storage.ts#MANURE_STORAGE_KINDS`, `waste-system.ts#WASTE_DUTY_REGULATIONS (distinct tables)`, `engine/finance-system.ts Night path`, `manure-storage.ts#advanceManureStorageNight / #manureReconciliation`, `agronomy.ts#applyFinishedCompost (live weather winter gate)`, `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`, `manure-application.ts gates`, `agronomy.ts winter gate`, `waste-system.ts#manureStorageSafe`, `manure-storage.ts#manureReconciliation (both live)`, `tools/registry/manure-storage.ts action:status`, `observe-alerts.ts#noticeEnablingTool`.
