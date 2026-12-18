# Stage 4 — Containment

**Stage verdict: Partially functional.** The loss formula is live, bounded and posts real cash once per overdue deadline, and `incidentContainmentRate` has live readers. But contained incidents are never archived (F113-03), so containment rate and the shared 12-record cap drift permanently, and the protection flags stamped by responses (F113-02) are consumed only by a narrow real-flood condition.

Gate table:

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_incident_status` publishes `containmentPct`; `incidentContainmentRate` called by the disaster-recovery view |
| Reachable | Pass | Night pass calls `advanceIncidentsNight` whenever incidents exist |
| Executed | Pass | One `losses`/`cash` posting per overdue deadline under `incidentLossOnceKey` |
| Effective | Pass | Containment fraction reduces the loss up to 75%; cash changes scored NAV |
| Observable and recoverable | Pass | `lossPosted`, `lastLossDay`, `lossCount`, `lossDeadlineKeys`, alerts and status view |
| Settled and durable | Pass | Once-key + journal healing; cap `MAX_UNMITIGATED_LOSSES = 4` |
| Repeatable and economical | **Fail (F113-03)** | Contained records retained forever inflate containment rate and exhaust the cap |

## Loss arithmetic (source-verified)

In `engine/emergency-response.ts#advanceIncidentsNight` (622–734):

- `now = yearIndex*365 + day`; `elapsed = now - (openedYearIndex*365 + openedDay)`.
- A record is charged only when status is `open|escalated` and `elapsed > profile.deadlineDays`; a further charge requires `now - lastLossAbsoluteDay >= deadlineDays` and `lossCount < MAX_UNMITIGATED_LOSSES (4)`.
- `deadlineKey = ${kind}:${opened + deadlineDays * deadlineIndex}`, once-key `incidentLossOnceKey(id, deadlineKey)`.
- `containment = incidentContainmentFraction = min(1, actions.length / totalActions)` (181–188); `lossCents = round(lossPerDayCents * (1 − 0.75*containment) * compoundFactor)`, with `compoundFactor` clamped 1–2 from active event state (630–641).
- Posting: `losses` debit / `cash` credit, then `status:'escalated'`, `lossPosted:true`, `lastLossDay`, `lastLossAbsoluteDay`, `lossCount+1`, bounded `lossDeadlineKeys` (`.slice(-4)`).
- If the journal already holds the once-key but the marker is missing, the marker is healed without a second debit (669–682).

`incidentContainmentRate` (766–773) returns 100 with no incidents, otherwise `round(contained / all * 100)` over **every retained record**, including contained ones.

## Complete trace

| Element | Current-source detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + exact schema | Read-only `get_incident_status` (`phase:'*'`, no args) returns `incidents`, `alerts`, `containmentPct`, `enablingTool`. Disaster-recovery view publishes `response: {advisory:true, gradePublished:false, containmentRatePct, incidents}`. | `registry/emergency-response.ts` (115–135); `engine/disaster-recovery-view.ts` (244–279) | source-verified |
| Registration / availability | Order 95.3, readOnly, all phases; view layer is engine-side, not a mutating tool. | `registry/emergency-response.ts` | source-verified |
| Handler / Night caller | `advanceIncidentsNight` is called from `runNightDomainPasses` at `engine/labor-system.ts#runNightDomainPasses` line 531, itself invoked only when `isNight` (1173–1175). | `engine/labor-system.ts` (519–549, 1173–1175) | source-verified |
| Engine mutation | One bounded incident record mutated per overdue deadline; `losses`/`cash` ledger entry; `finance.cashCents` refreshed from the ledger; `settleMachineFireCleanupsAtNight` runs first in the same helper. | `emergency-response.ts#advanceIncidentsNight` (621–734), `#settleMachineFireCleanupsAtNight` (591–608) | source-verified |
| Persisted state + invariants | `lossDeadlineKeys` capped at `MAX_UNMITIGATED_LOSSES`; `assertIncidentState` bounds count/actions/ids; no archive seam exists for contained records. | `emergency-response.ts` (166, 718–721); `invariants-extra.ts#assertIncidentState` (2132–2154) | source-verified |
| Observation / alert | `incidentAlerts` filters `open` or `escalated`; `get_incident_status` publishes `containmentPct`; `disaster-recovery-view` publishes per-incident `responseScore` from action count and `crewCostCents`. | `emergency-response.ts#incidentAlerts` (737–763); `disaster-recovery-view.ts` (244–279) | source-verified |
| Ledger / NAV settlement | `postOnceKeyedLedgerEntry` with `incidentLossOnceKey`; `hasLedgerOnceKey` dedupe; `accountBalanceCents` cash refresh; `computeNav` reads cash. | `emergency-response.ts#incidentLossOnceKey` (610–619), `advanceIncidentsNight` (669–731); `scoring.ts` 839 | source-verified |
| Protection consumption | Flood protection from `applyPlaybookAssetEffect` is consumed by `applyFloodAssetExposure` only at night when a *real* active flood event and an open flood incident coexist; otherwise the flags persist. Bounded counterpart `protectAssetsFromFlood` sets `floodProtectedThroughDay`/`floodProtectedYearIndex`, which are only projected to observation views. | `events.ts#createEventSystem` (1203–1223); `infrastructure-assets.ts#applyFloodAssetExposure` (1740–1950), `#protectAssetsFromFlood` (1663–1735); `observe-views.ts` (2832–2855) | source-verified |

## Evidence matrix

| Material claim | Class | Source |
|---|---|---|
| Night posts exactly one loss per overdue deadline and escalates | source-verified | `advanceIncidentsNight` 644–731; `labor-system.ts` 531, 1173–1175 |
| Containment fraction bounds loss to `1 − 0.75*containment`, capped at 4 charges | source-verified | `incidentContainmentFraction` 181–188; `advanceIncidentsNight` 630–690, `#MAX_UNMITIGATED_LOSSES` 166 |
| Response grade is not a settlement authority; containment rate is a view | source-verified | `disaster-recovery-view.ts#response` 270–279; no incident symbol in `scoring.ts` |
| Loss posts change cash and therefore NAV | source-verified | `advanceIncidentsNight` 725–733; `scoring.ts` 839, `#computeNav` 1032 |
| Contained incidents are retained and counted forever; no archive writer found | source-verified | append-only writes at `emergency-response.ts` 410/546/732; readers at 746/767; `MAX_INCIDENTS` 161 |
| Protection flags from responses lack ids/expiry and are consumed only under a real flood | source-verified | `applyPlaybookAssetEffect` 257–285; `events.ts` 1203–1223 |
| Night loss charges post exactly once at runtime | **not re-probed** | no dispatcher probe authorized |
| Prior audit said `incidentContainmentRate` was dead | historical | prompt resolved-item note; re-confirmed live |

## Findings touching this stage

- **F113-03 (Low):** no archival of contained incidents — fix with a bounded `incidentArchive` seam written in `advanceIncidentsNight`, active-list pruning, and rate/cap computed over active records only; update `assertIncidentState` for the archive.
- **F113-02 (Medium):** persistent, hazard-free protection stamps (see `02-playbook.md`); fix by routing playbook protection through `infrastructure-assets.ts#protectAssetsFromFlood` with explicit ids and a bounded `throughDay`.

Full fixes and paired regression scenarios: `findings-and-fixes.md`.
