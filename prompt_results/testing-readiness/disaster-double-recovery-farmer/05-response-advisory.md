# Path 5 - Response score is advisory

**Claim under test:** a response score must not mint cash or silently erase an
unmitigated loss.

## Design docs read

- `lat.md/scoring.md#Failure attribution` (lines 65-71): keeps terminal
  failure classes distinct; it does not grade response quality. The prompt's
  pointer is loose - the response advisory is documented in
  `lat.md/web-client.md:822` ("The response score never mints cash or erases
  loss") and `lat.md/environmental-systems.md:79` (disaster recovery readouts
  project posted aid and the response recap).
- `lat.md/events-markets.md#Events` (lines 31-37): event lifecycle, incident
  handoff and scoring.

## Source evidence

- `src/farmbench/engine/events.ts#scoreEventResponse`
  (`events.ts:1382-1395`) is pure: severity base (1 / 0.6 / 0.3), then
  `mitigated -> base`, `monitored -> base*0.6`, `none -> base*0.4` (warning) or
  `base*0.2`, `ignored -> 0`; a `watch` or `resolved` stage returns `base`
  before the response is read (`:1388`).
- Its only caller is `respond_to_incident`
  (`src/farmbench/tools/registry/emergency-response.ts:89-109`), which returns
  `responseScore` as data (`responseBasis: 'event'`) or
  `responseBasis: 'ADVISORY_ONLY'` when no severity is linked. The tool does not
  post the score.
- `src/farmbench/engine/emergency-response.ts#respondToIncident`
  (`emergency-response.ts:443-572`) charges each playbook action to
  `repairs`/cash behind `incidentResponseOnceKey` (`:432-440`, `:469-523`) and
  records actions/containment. It never credits cash for containment.
- `#advanceIncidentsNight` (`emergency-response.ts:622-734`) posts at most
  `MAX_UNMITIGATED_LOSSES` (4) losses per incident, each behind
  `incidentLossOnceKey`, reduced by `1 - 0.75 * containment` and the compound
  factor, and escalates the incident. A posted loss is never refunded by a
  later response.
- `#incidentContainmentRate` (`:766-773`) and the disaster desk recap
  (`src/farmbench/engine/disaster-recovery-view.ts:244-269`) are read-only
  views.

## Runtime probe

`/tmp/opencode/probe-disaster.ts` matrix for high severity:

| Stage | mitigated | monitored | none | ignored |
|---|---|---|---|---|
| watch | 1 | 1 | 1 | 1 |
| warning | 1 | 0.6 | 0.4 | 0 |
| active | 1 | 0.6 | 0.2 | 0 |
| resolved | 1 | 1 | 1 | 1 |

The probe confirms the function is data-only and shows the stage short-circuit
(I1).

## Observed state changes

Responding: incident action records, `repairs`/cash ledger debit, status
`open`/`contained`, `respondedByTick`, physical asset flags (flood-safe,
flood-protected, cold-store) and, for replant actions, stand/inventory changes.
Night: one once-keyed `losses`/cash posting per missed deadline and
`escalated` status.

## Rejection codes

`UNKNOWN_ID`, `PRECONDITION_FAILED` (repeat action / closed incident),
`VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`.

## Score effect

The response score itself has no NAV or cash effect. Real economic effects are
the action costs (cash down), avoided future losses (containment), and posted
unmitigated losses (cash down). Containment cannot reclaim an already posted
loss.

## Verdict

**PASS.** The response score is advisory data; no path mints cash from it or
erases a posted loss. The stage short-circuit and the two different
`responseScore` scales (0..1 severity-weighted in the tool vs 0..100 completion
in the disaster recap) are advisory-only quality issues recorded as I1.
