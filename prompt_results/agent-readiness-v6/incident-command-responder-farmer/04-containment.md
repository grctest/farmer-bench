# Stage 4 — Containment

> Gate: `incidentContainmentRate` bounds the loss; an overdue day charges the published
> amount once.

## Verdict

**Partially functional.** Losses post once per deadline key to `losses`/`cash`, are
bounded by the action containment share, and flow to NAV. However: the containment
percentage itself is advisory (the settlement uses a private fraction), the published
`lossPerDayCents` is charged once per deadline window rather than per overdue day
(F113-09), and contained incidents are never archived so the 12-record cap and the
containment denominator accumulate permanently (F113-03).

## Evidence matrix

| Gate | Requirement | Current source | Result | Evidence class |
|---|---|---|---|---|
| Exposed | Containment rate visible to agent | `get_incident_status.containmentPct` (`registry/emergency-response.ts:144`); `disasterRecoveryView` (`disaster-recovery-view.ts:384`) | Pass | source-verified |
| Reachable | Overdue incident reaches Night pass | `advanceIncidentsNight` called by `runNightDomainPasses` (`labor-system.ts:563`) | Pass | source-verified |
| Executed | Loss charged once per deadline | `incidentLossOnceKey` (`:684`) + `postOnceKeyedLedgerEntry` | Pass | source-verified |
| Effective | Loss reduces real cash/state; containment bounds loss | `loss = round(lossPerDayCents * (1 - 0.75*containment) * compoundFactor)`; cash credit; `compoundFactor` 1..2 | Pass | source-verified |
| Observable | Deadline/status disclosed | `incidentAlerts` year/day deadline; status flips to `escalated` | Pass | source-verified |
| Durable | Survives tick and year boundary | absolute day = `yearIndex*365+day`; on-key; keys persisted | Pass | source-verified |
| Bounded | Loss cannot repeat forever | `MAX_UNMITIGATED_LOSSES = 4` | Pass (but undocumented as per-window) | source-verified |
| Economy | Per-overdue-day charge matches published amount | spacing uses `deadlineDays` | **Partial** (F113-09) | source-verified |
| Housekeeping | Contained incidents retired | none | **Fail** (F113-03) | source-verified |

## Complete trace

### Public tool and schema

- `get_incident_status` (`registry/emergency-response.ts:131`) returns
  `{ incidents, alerts, containmentPct, enablingTool }`; `containmentPct` is
  `incidentContainmentRate(state)`.

### Registration and availability

- `get_incident_status` phase `*`, `readOnly:true`.
- Night processor is not a tool; it runs on every night phase through
  `runNightDomainPasses` (`labor-system.ts:551`, called `:665` and `:1211`).

### Handler → engine

- `incidentContainmentRate` (`emergency-response.ts:861`): 100 if no incidents, else
  `round(contained / total * 100)`.
- `incidentContainmentFraction` (`:181`): `min(1, actions.length / total)`.
- `advanceIncidentsNight` (`:695`) is the sole loss writer.
- `disasterRecoveryView` (`disaster-recovery-view.ts:383-386`) publishes the grade and
  containment as `response.advisory = true`.

### Engine mutation (`advanceIncidentsNight`, `emergency-response.ts:695`)

1. Runs `settleMachineFireCleanupsAtNight` first (`:699`).
2. `now = yearIndex*365 + day`; `opened = openedYearIndex*365 + openedDay`.
3. Skips contained incidents and incidents with `elapsed <= deadlineDays`.
4. Spacing: if `now - lastLossAbsoluteDay < deadlineDays`, skip (`:727-732`).
5. Cap: `lossCount >= MAX_UNMITIGATED_LOSSES (4)` → stop (`:733-734`).
6. `deadlineIndex = max(1, floor((elapsed-1)/deadlineDays)+1)`;
   `deadlineKey = kind:(opened + deadlineDays*deadlineIndex)` (`:735-739`).
7. `onceKey = incidentLossOnceKey(id, deadlineKey)` = `settlement:incident-loss:<id>:<deadlineKey>`
   (`:684`). If ledger already has key → heal marker, no charge (`:742-755`).
8. `compoundFactor` from the active event's persisted factor, clamped 1..2 (`:703-714`).
9. `lossCents = round(lossPerDayCents * (1 - 0.75*containment) * compoundFactor)`
   (`:760-763`); post `losses` debit / `cash` credit (`:764-781`).
10. Flip `status:'escalated'`, increment `lossCount`, retain at most 4
    `lossDeadlineKeys`, count dropped keys (`:784-803`).

### Flood asset exposure

- `events.ts:1209-1225`: on a night tick, if a `flood` event is active and a `flood`
  incident is `open`, `applyFloodAssetExposure` (`infrastructure-assets.ts:1940`) runs.
- Protected assets (`floodProtectionActive`, `:707`) are cleared for that night and take
  no damage; unprotected machines/structures take up to
  `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15%) condition loss and cold-store damage.
- Flood protection is only honoured inside `stampedYearIndex*365 + throughDay`, so a
  stale `floodSafe` flag does not prevent later flood damage — but it remains in state
  and projections forever (F113-02).

### Scheduler / Night caller

- `runNightDomainPasses` (`labor-system.ts:563`) calls `advanceIncidentsNight`.
- `events.ts` Night branch calls `applyFloodAssetExposure` (`:1217`).

### Persisted state and invariants

- `incident.status`, `lossPosted`, `lastLossAbsoluteDay`, `lossCount`,
  `lossDeadlineKeys`, `lossKeysDropped` on `extendedSystems.incidents`.
- `assertIncidentState` bounds count and validates `lossPosted` boolean.

### Observation and alerts

- `incidentAlerts` surfaces open/escalated incidents with deadline year/day and remaining
  actions; it omits contained incidents from the alert list but they remain in
  `get_incident_status.incidents` and in the `incidentContainmentRate` denominator.

### Ledger / NAV settlement

- `losses` debit / `cash` credit once per deadline key.
- NAV includes `finance.cashCents` (`scoring.ts:944`); condition damage flows to the
  machinery/structure buckets in `computeNav`.

## Findings in this stage

- **F113-03 (Low, still open):** contained incidents are never archived.
- **F113-09 (Low, new):** `lossPerDayCents` is charged per deadline window and stops
  after `MAX_UNMITIGATED_LOSSES` (4).

---

## Implementation status (2026-12-31)

Audit verdict above is the pre-remediation snapshot. Every finding in this stage is
now **Implemented and verified**; see [README.md](README.md) and
[findings-and-fixes.md](findings-and-fixes.md) for current status and evidence.
