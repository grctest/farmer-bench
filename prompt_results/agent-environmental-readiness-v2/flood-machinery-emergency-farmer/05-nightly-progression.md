# 05 — Nightly progression

## Question

`advanceIncidentsNight`; do unmitigated incidents worsen and damage assets?

## What works

- `advanceIncidentsNight` runs from the Night domain passes (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`), checks elapsed days against the playbook deadline, and posts one `losses` debit with a balancing `cash` credit under `settlement:incident-loss:<incidentId>:<deadlineKey>` (`src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`, `#incidentLossOnceKey`).
- The loss is `lossPerDayCents × (1 − 0.75 × containment) × compoundFactor`. It escalates the incident, tracks `lossCount` (cap 4), retains up to four deadline keys and can heal a dropped marker from the ledger.
- A contained incident has status `contained`, so no nightly loss posts. A partially contained open incident pays a reduced loss.
- The finance ledger and cash balance are mutated by the posting (`finance.cashCents` recomputed from `accountBalanceCents`), so the consequence is real and visible in NAV/cash.

## What is broken or missing for an AI agent

- **Losses continue after the flood event expires.** For seed 15 the flood event lasts three days (12 ticks), but the open incident posted four consecutive deadline losses on days 252, 254, 256 and 258. There is no check that the hazard is still active; an agent that ignores the flood keeps paying for a week. This is the documented nightly progression behaviour, but it is not tied to the actual flood window.
- **Nightly loss is not tied to asset exposure.** `advanceIncidentsNight` charges the incident loss even if all exposed assets were already damaged and the flood has passed; conversely, `applyFloodAssetExposure` requires an open flood incident, so a closed incident suppresses remaining exposure. The two consequences are separate.
- **The "one-shot incident loss" caveat remains.** The implementation charges one loss per missed deadline up to four times; it is not a single one-shot charge for the incident. The previous audit flagged this; it remains true in current source.
- **Containment progress is invisible to the nightly loss calculation until the last action.** There is no intermediate `containment` field; it is derived from the completed action list. That works numerically, but an agent sees only the action count and the loss is not recomputed until Night.
- **No failure-path alert names the next deadline or amount in `incidentAlerts`.** The alert exposes remaining actions and deadline, but not the current projected loss; the player has to call `get_incident_status` or derive it from the playbook.

## Evidence

- Source: `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (loss formula, deadline keys, status escalation, MAX_UNMITIGATED_LOSSES = 4); `src/farmbench/engine/labor-system.ts` call site.
- Runtime `/tmp/flood_probe4.json` neglect arm: four `settlement:incident-loss` postings of 22,000¢ each (total 88,000¢), incident `status: escalated`, `lossCount: 4`, `lastLossDay: 257`.
- Runtime `/tmp/flood_probe4.json` partial-mitigation arm: four postings of 16,500¢ each (one of three actions done) and incident `status: escalated`.
- Runtime `/tmp/contain_probe.ts`: all three actions completed → `status: contained`; after advancing the clock by 10 days, `advanceIncidentsNight` posted zero losses.

## Fixes

See F-04 and F-05 in [findings-and-fixes.md](findings-and-fixes.md), plus F-08 for the missing end-to-end evidence. Tie the loss window to the active event (or explicitly model cleanup liability), publish the projected next loss in `incidentAlerts`, and add a test that a contained incident is stable across later Nights.

