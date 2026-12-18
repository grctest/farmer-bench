# Stage 7 — Observation and alerts (`mmp`)

**Verdict: Fully functional.** Capacity, due dates, fines, fines-paid state and the next enabling tool are all disclosed through `buildObservation`, `manureAlerts`, `mmpCadenceView`, `get_mmp_status`, `get_nmp_status`, `get_waste_status` and the notice→tool map. The historical "no field-scout facility read" caveat is resolved in current source (see *Resolved since prior audit*). No runtime probe was performed.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `get_observation` (`observe.ts#buildObservation`), `get_mmp_status`, `get_waste_status`, `get_manure_applications`, `manage_manure action:status`, `get_nmp_status` | source-verified |
| Reachable | All reads phase `'*'` or `M/A/E`; `buildObservation` is rebuilt each provider round and trimmed to the context window (`lat.md/tools.md:33`) | source-verified |
| Executed | `manureAlerts` joined into the observation alerts at `observe-views.ts:5062`; `manureReadinessObservation` called at `observe.ts:4024` and attached at `:4371`; `noticeEnablingTool` applied at `observe-alerts.ts:1142,1162` | source-verified |
| Effective | Enabling tools validated against the live registry (`validateRegisteredToolReference('get_mmp_status'|'manage_manure'|'get_manure_applications')`, `observe.ts:3858-3862`); `noticeEnablingTool` normalises notice codes (`observe-alerts.ts:4562-4581`) | source-verified |
| Observable | `manureReadiness.mmp` publishes `planFiled`, `annualUpdateDue`, `annualUpdateOverdue`, `overduePenaltyCents`, `recordCount`, `thresholdAu`, `enablingTool` (`observe.ts:3865-3873`); storage/windrows/applications/massLedger (`:3882-3950`); `manureAlerts` full/unsafe-freeboard/reconciliation/mmp-overdue/turn-due (`:1185-1268`) | source-verified |
| Settled | Read-only; no ledger or state writes in any listed observation helper | source-verified |
| Durable | Views derive from persisted seams only; `mmpCadenceView` distinguishes `overdueYears` from `penalizedUnpaidYears` (`manure-storage.ts:1325-1359`), so a paid-but-penalized year stays visible without re-fining | source-verified |

## Notice → enabling tool (source-verified)

| Notice code | Published by | Enabling tool |
|---|---|---|
| `MANURE_OVERFLOW` | `manure-storage.ts:612` | `manage_manure` (`observe-alerts.ts:4512`) |
| `MMP_ANNUAL_UPDATE_LATE` | `compliance.ts:695` | `file_report` (`:4513`) |
| `CONSTRUCTION_REVIEW_OVERDUE` / `CONSTRUCTION_REVIEW_REQUIRED` | `compliance.ts:754,771` | `file_report` (`:4514-4515`) |
| `COLLECTION_MISSED` | `waste-system.ts:532` | `collect_waste` (`:4516`) |
| `SPILL_PENALTY` | `waste-system.ts` spill accrual | `contain_spill` (`:4517`) |
| `NOTICE_FINE` | `waste-system.ts:667` | `file_report` on the notice itself (`:669`); the code-map fallback is `get_waste_status` (`:4518`) and `noticeEnablingTool` prefers the notice-level value (`observe-alerts.ts:4571-4580`) |
| `WASTE_INSPECTION` | `waste-system.ts:748` | `get_waste_status` (`:4519`) |
| `DEAD_STOCK_OVERDUE` | waste/livestock paths | `manage_predation` (`:4520`) |
| `manure:mmp_overdue` alert | `manure-storage.ts:1234-1243` | `file_report` (alert-level `enablingTool`) |
| `manure:unsafe_freeboard` / `manure:full` / `manure:turn_due` | `manure-storage.ts:1189-1213,1259-1265` | `manage_manure` |

## Complete trace

- **Public tool/action + exact schema.** Read tools only; provider schemas narrowed to identity/filter/paging arguments (`lat.md/tool-catalog.md:164-168`). `manage_manure action:status` is the only mutation-domain tool used as a read, with an explicit `action:'status'` clause.
- **Registration / availability predicate.** `get_observation` at order 0, phase `'*'` (`lat.md/tool-catalog.md:15`); `get_manure_applications` at order 21, phase `'*'` (`tools/registry/observe.ts:1143-1151`); `get_mmp_status` at order 41, phase `'*'`; `get_waste_status` at order 40, phase `'*'`.
- **Handler.** `buildObservation` composes field/herd/work-order/alert/deadline/notice views; `manureReadinessObservation` returns `undefined` when no plan, storage or records exist (`:3850-3856`), so absence is neutral rather than fabricated.
- **Engine mutation / Night.** None. Night notices are produced by `advanceManureStorageNight` (`manure-storage.ts:603-615`), `sweepMmpDeadlines` (`compliance.ts:688-698`), `advanceWasteNightTick` (`waste-system.ts:524-539,657-672,741-753`) and then projected by the read layer.
- **Persisted state / invariants.** Enabling-tool integrity is checked by `validateRegisteredToolReference` and the registry installs its names at construction (`tools/registry.ts:972-975`); a phantom hint would be dropped rather than shown (`:3858-3862`).
- **Observation / alert.** `noticeEnablingTool` uses `source.enablingTool ?? code-map ?? salesAlertEnablingTool` and resolves legacy aliases (`observe-alerts.ts:4571-4580`); `resolveEnablingTool` applies `ENABLING_TOOL_NAME_ALIASES` (`:4547-4549`).
- **Ledger / NAV.** No settlement in this stage; NAV readers (`get_nav_breakdown`) publish `manureFacilityNavCents` and `complianceLiabilityNavCents` as audit sub-buckets with basis labels (`lat.md/scoring.md:31-43`).

## Historical item resolved in current source

- **Prior F-03 / prompt M-04 ("no field-scout facility read"): resolved.** `scout_field` publishes `manureStorage: [{ facilityId, fillFraction, daysToFull }]` and `manureStorageEnablingTool: 'manage_manure'` (`tools/registry/field-work.ts:973-985`); `buildObservation.manureReadiness` publishes per-facility `fillPct`/`freeboardKg`/`daysToFull`/`overflowFineCents` and the storage-kind fine table (`observe.ts:3882-3901`). **source-verified**, not re-reported as open.
