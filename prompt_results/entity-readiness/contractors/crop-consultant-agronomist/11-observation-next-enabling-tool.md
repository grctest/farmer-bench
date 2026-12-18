# Stage 11 - Observation and the next enabling tool

**Stage verdict: Partially functional.** `buildObservation` discloses pending
and ready consults with reply day, budget, brief quality, conflict and the
`CONSULT_REPLY_READY` notice, and the suggestion vocabulary is bounded and
invariant-checked. But a cleared or applied reply still advertises
`resolve_second_opinion`, `no_action` points at the unregistered tool name
`none`, and the alert type omits several fields the runtime object carries.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| `buildObservation`/`runTick` disclose the pending consult | `observe-views.ts` 5061 fans `consultationAlerts(state)` into the alert list; `runTick` runs the observation slot after finance (`tick.ts` 26-43) | SV | Pass |
| Reply day disclosed | `ConsultationAlert.arrivalDay/arrivalYearIndex` (1392-1394), spread into the alert (1432-1449) | SV | Pass |
| Budget used disclosed | `used/max`, `perSpecialist/maxPerSpecialist`, `lifetimeUsed` (1398-1405, 1441-1445) | SV | Pass |
| Brief quality disclosed | `briefQuality` (1395, 1438) | SV | Pass |
| Conflict flag disclosed | `conflictOfInterest` (1396, 1439) | SV | Pass |
| `CONSULT_REPLY_READY` notice | appended at resolution (749-759); projected into notices (`observe-views.ts` 5184-5199); enabling tool `manage_consultation` (`observe-alerts.ts` 4501) | SV | Pass |
| Suggestion bounded to the five | `CONSULT_SUGGESTIONS` 172-180; `assertConsultationState` 1612-1615 | SV | Pass |
| Low confidence or conflict drives `seek_second_opinion` | low confidence 638-641; conflict only for `treat`/`change_plan` 694-700 | SV | Partial (AGR-AUD-02) |
| Observation names a concrete next tool | `consultEnablingTool` 1186-1199 | SV | Partial (AGR-AUD-09) |
| Ready alert reflects the cleared/applied state | advice filter 1481-1500 does not read `secondOpinion` or `adviceApplied`; message 1492 always names the original suggestion | SV | Fail (AGR-AUD-04) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | observation round-trip; `manage_consultation action=status` | SV |
| Exact schema | `AlertObservation` (`observe.ts` 2005-2041); `NoticeObservation` 2044-2056 | SV |
| Registration/availability | alerts are rebuilt every observation, no phase gate | SV |
| Handler | `consultationAlerts` 1422-1521 | SV |
| Engine mutation | none (pure projection) | SV |
| Scheduler/Night caller | notices written by the Night pass; observation slot runs after finance | SV |
| Persisted state | `state.notices`; consult records | SV |
| Observation/alert | alert fan-in 5036-5107; notices slice 5200-5234 (100-notice cap, actionable-first) | SV |
| Ledger/NAV | none | SV |

## Detail

The pending alert's enabling tool is `manage_consultation action=status` - a
read that cannot advance the lag. The resolved alert names the real next tool
from the map: `treat` -> `spray_field`, `change_plan` -> `record_crop_plan`,
`investigate` -> `scout_field`, `seek_second_opinion` ->
`manage_consultation action=resolve_second_opinion`, `no_action` -> `none`.

`none` is not a registered tool. Nothing validates an alert's `enablingTool`
(the integrity check covers notices, `noticeEnablingTool`), so the value reaches
the provider verbatim. A text-only agent that follows it gets `UNKNOWN_TOOL`.

After `resolve_second_opinion` succeeds, the record still has
`suggestion: 'seek_second_opinion'` and a fresh expiry, so the advice alert
keeps saying "advises seek_second_opinion; enabling tool
manage_consultation action=resolve_second_opinion" even though a second call
would fail `PRECONDITION_FAILED` (1096-1102). The same is true for a
nutritionist record after `apply_advice`.

Finally, `ConsultationAlert` declares `specialistId`, `specialistLabel`,
`topic`, `replyState`, `lifetimeUsed`, `expiresDay` and `secondOpinion`, but
`AlertObservation` declares none of those. They survive at runtime through the
object spread, but any consumer typed to `AlertObservation` cannot see them.

## Findings touching this stage

- **AGR-AUD-04 (Medium)** - stale ready alert after clearance/application.
- **AGR-AUD-09 (Low)** - `no_action` -> `none`; `treat` hint omits scouting.
- **AGR-AUD-11 (Low)** - alert type/schema drift.
- **AGR-AUD-05 (Medium)** - reply-day label off by one.

## Not re-probed

The observation JSON was not generated; the field set is read from the
interfaces and the alert constructor.
