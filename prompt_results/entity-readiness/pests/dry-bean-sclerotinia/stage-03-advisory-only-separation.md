# Stage 3 — Advisory-only separation (the advisory trap)

Verdict: **fully functional**, with one documented advisory-only gap (DBS-05, Low).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon. All evidence
`source-verified` from current source caller graphs.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | all five named helpers exported from `pests.ts` |
| Reachable | pass | advisory tools and observation surfaces call the advisory subset |
| Executed | pass | advisory helpers run in `field-work-advisory.ts` and `observe-views.ts` |
| Effective | pass | only the production helpers affect persisted loss; advisory helpers do not |
| Observable / recoverable | pass | advisory output is explicitly labelled `advisoryOnly: true` / `advisory: true` |
| Settled / durable | pass | settlement uses `pestSettlementEconomics`, not advisory-only helpers |
| Repeatable / economical | pass (static) | advisory reads derive from the same state authorities |

## Evidence matrix — production callers (grep of `src/farmbench/**/*.ts`, excluding `pests.ts`)

| Helper | Current callers | Role | Evidence class |
|---|---|---|---|
| `pestDegreeDayPressure` | `observe-alerts.ts:2188`, `observe-views.ts:3295`, `field-work-advisory.ts:232` | observation band / threshold alert / forecast — advisory | source-verified |
| `pestDailyGrowth` | **none** | advisory-only | source-verified |
| `pestLossBand` | `pests.ts#pestSettlementEconomics:831` (settlement), `observe-views.ts:3299` (advisory band) | live settlement + advisory | source-verified |
| `projectResistanceTrajectory` | **none** | advisory-only multi-season calculator | source-verified |
| `pestTreatmentDecision` | `field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts#pestObservationAlerts:785` | advisory + observation alert | source-verified |
| `pestSettlementEconomics` | `crop-completion-harvest.ts:1392` | **live harvest settlement** | source-verified |
| `sclerotiniaDiseasePressure` | `crop-completion-harvest.ts:328` (settlement), `observe-alerts.ts:1415/1435`, `observability.ts:699/2884` (observation) | live + observation | source-verified |

## Advisory-only separation — verified, not credited as settlement

- `field-work-advisory.ts#pestEpidemiologyAdvice` returns `advisoryOnly: true`
  (line 267) and supplies `forecastUnavailableReason` when the forecast horizon
  exceeds the year (lines 276–285). It is reached only from `scout_field`.
- `observe-views.ts` degree-day band entries (corn rootworm 550, fusarium head
  blight 400) are `advisoryOnly: true` and priced with `pestDegreeDayPressure`
  plus `pestLossBand`; they enter no settlement path. This matches the documented
  V-03 caveat and is **not** a defect in this entity audit.
- `projectResistanceTrajectory` remains a hypothetical calculator with no
  production caller; real resistance is `agronomy.ts#fieldMoaResistance` (Stage 7).
- `pestDailyGrowth` has no caller at all; it is a published lattice helper only.

## Complete trace

- **Public tool / action & schema:** `scout_field` advisory block; `get_observation`
  / `get_field_status` advisory limiters; no mutation tool consumes `pestDailyGrowth`
  or `projectResistanceTrajectory`.
- **Registration & availability:** advisory helpers are engine/tool-module
  exports; no registry entries of their own.
- **Handler:** `field-work-advisory.ts#pestEpidemiologyAdvice` lines 116–288.
- **Engine mutation:** none from advisory helpers.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** advisory output is not persisted as settlement
  truth; `pestIncidentAdvisory` (`observe.ts:4412`) is explicitly an observation-only
  seam and never a `FarmState` member.
- **Observation / alert:** `pestObservationAlerts` uses `pestTreatmentDecision`
  with **state-derived** `cost`/`efficacy` (profile defaults) — no caller-forged
  economics (see Stage 5 and finding DBS-06 for the latent override surface).
- **Ledger / NAV:** advisory helpers post nothing.

## Findings referenced

- **DBS-05 (Low)** — degree-day band is advisory-only; keep labelled, do not count
  as loss. This is the prompt's stated remaining caveat ("V-03").
- **Resolved since prior audit:** the prompt's post-remediation note holds —
  `pestSettlementEconomics` reaches harvest and `pestObservationAlerts` publishes;
  an audit crediting `pestDailyGrowth`/`projectResistanceTrajectory` as settlement
  would be wrong, and an audit finding the live path missing would also be wrong.
