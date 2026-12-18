# Stage 9 — Observation and alerts

Verdict: **partially functional** (two Medium sunflower-parity gaps, DBS-01/DBS-02).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon. All evidence
`source-verified`.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `scout_field`, `get_field_status`, `get_spray_stop_status`, `get_observation`, `get_crop_guide` all registered |
| Reachable | pass | read tools are phase `*`; alerts published in observation tail |
| Executed | pass | scouting publishes profile/threshold; alerts published via `observe-views.ts#allAlerts`-equivalent array |
| Effective | pass (dry_bean) / **partial** (sunflower) | sunflower pressure hidden in two status tools; no sunflower spray-window deadline |
| Observable / recoverable | pass but incomplete | severity/action and enabling tool `spray_field` present; sunflower needs parity fixes |
| Settled / durable | pass | observations are reads; alerts are derived from persisted state |
| Repeatable / economical | pass (static) | deterministic from state |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Scouting discloses profile, threshold, pressure, stage | `field-work-advisory.ts#pestEpidemiologyAdvice` lines 257–288; `field-work.ts#scout_field` lines 824–840 | source-verified |
| `pestObservationAlerts` published with `spray_field` enabling tool | `pests.ts#pestObservationAlerts` lines 735–800; spread into observation at `observe-views.ts:5077` | source-verified |
| `crop:head_rot` alert covers **both** hosts | `observe-alerts.ts` lines 1411–1428 (`cropId === 'sunflower' || cropId === 'dry_bean'`) | source-verified |
| `get_field_status` publishes `sclerotiniaPressure` for dry_bean **only** | `observability.ts` lines 696–705 (`cropId === 'dry_bean' ? … : null`) | source-verified |
| `get_spray_stop_status` publishes `sclerotiniaPressure` for dry_bean **only** | `observability.ts` lines 2880–2892 (same gate) | source-verified |
| No other tool publishes a sunflower `sclerotiniaPressure` | grep of `sclerotiniaPressure` in `src/farmbench` returns only `crop-quality.ts:883/1164/1168` and the two dry-bean-gated spots above | source-verified |
| `CROP_SPRAY_WINDOWS` has no sunflower rule | `pests.ts#cropSprayWindowFor`/`CROP_SPRAY_WINDOWS` lines 1351–1392 — keys only `dry_bean`, `barley`, `potato` | source-verified |
| `cropSprayWindowAlert` returns null for sunflower | `observe-alerts.ts:1444–1451` calls it with `cropId` = stand crop; rule lookup fails for sunflower | source-verified |
| Settlement nonetheless uses the **dry-bean** window for sunflower protectant credit | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` lines 313–327 (`const sclerotiniaWindow = CROP_SPRAY_WINDOWS.dry_bean` for both hosts) | source-verified |
| `get_crop_guide` alias map includes sunflower pod fill | `lat.md/tool-domains.md` documents `stageAliasMap` for dry_bean/soybean/canola/sunflower; source at `observability.ts#getCropGuide` | source-verified |
| Alerts/enablement validated against registered names | `enabling-tool-integrity.ts#validateRegisteredToolReference`; `spray_field` registered in `field-work.ts` | source-verified |

## Complete trace

- **Public tool / action & schema:** `get_observation` (order 0), `get_field_status`
  (1.5), `get_crop_guide` (7.5), `get_spray_stop_status` (1.96), `scout_field` (17.5).
  Read-only tools are generated with narrowed key sets by `registry.ts`; paging caps
  at 200 / 25 as documented in `lat.md/tool-catalog.md`.
- **Registration & availability:** all phase `*`; no placeholder; `observabilityToolEntries`
  in `observability.ts#observabilityToolEntries`.
- **Handler:** `getFieldStatus` row builder in `observability.ts` lines ~600–724;
  spray-stop handler lines ~2790–2896.
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** alerts are assembled from persisted state in
  `observe-alerts.ts`, called from `observe-views.ts` observation assembly.
- **Persisted state / invariants:** observations derive from `field.cropStand`,
  `field.scoutingHistory`, `state.workOrders`, catalog; no new persistence.
- **Observation / alert:** `pestObservationAlerts`, `crop:infection`, `crop:head_rot`,
  `crop:spray_window`; enabling tools `spray_field`, `get_spray_stop_status`,
  `manage_work_windows`.
- **Ledger / NAV:** none directly; the alert is what makes the treatment/NAV path
  reachable in time.
- **Exact symbols for the gaps:** `tools/registry/observability.ts#getFieldStatus`
  row builder (line 697) and spray-stop handler (line 2880);
  `engine/pests.ts#CROP_SPRAY_WINDOWS` / `#cropSprayWindowFor` (lines 1351–1392);
  `engine/observe-alerts.ts` spray-window pressure gate (line 1434).

## Findings referenced

- **DBS-01 (Medium)** — sunflower sclerotinia pressure not published by the two
  field-level status tools.
- **DBS-02 (Medium)** — sunflower has no crop-bound fungicide-window alert/deadline
  although settlement credits the dry-bean window for sunflower.
- **Resolved since prior audit:** the prompt's post-remediation note holds —
  `pestObservationAlerts` publishes and `pestTreatmentDecision` feeds the
  threshold-alert path; the prior report's blanket "Stage 9 fully functional" is
  narrowed here by the two host-parity gaps above, which are re-derived from current
  source, not carried over from the prior report.
