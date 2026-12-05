# Stage 4 — Containment (Night losses, `incidentContainmentRate`)

**Verdict: implemented — overdue incidents charge real cash nightly (≤4 loss
nights). Deadline source-of-truth is the playbook, not the event
`deadlineTick` carried on the incident (INC-04).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | No tool; Night pass + `get_incident_status.containmentPct` | `engine/emergency-response.ts:557-689` |
| Reachable | `advanceIncidentsNight` called in `runNightDomainPasses` | `engine/labor-system.ts:829` (lat: `finance-night.md:55`) |
| Executed | Overdue (`elapsed > deadlineDays`) open/escalated incidents post one `losses` debit / `cash` credit per loss night | `emergency-response.ts:579-638` |
| Effective | `loss = round(lossPerDay × (1 − 0.75×containmentFraction) × compoundFactor)`; fractional credit for partial actions | `:606-626` |
| Observable | `incidentAlerts`: status, `remainingActions`, `deadlineDay=opened+deadline`; status flips `escalated` | `:653-679,629` |
| Settled/durable | `lossCount`, `lossDeadlineKeys`, `lastLossAbsoluteDay` persisted; ≤`MAX_UNMITIGATED_LOSSES=4` charges | `:162,589-638` |
| Repeatable | **Fail at season scale:** contained incidents are never pruned, so the lifetime 12-cap eventually blocks all new incidents (INC-01) | `:157,367-369` |

## Complete trace

Night labour passes (`runNightDomainPasses`, `labor-system.ts:818-856`) →
`advanceIncidentsNight(state, clock)` (`emergency-response.ts:557`): first
settles stamped machine-fire cleanups (`:561`, once-keyed
`machine-fire-cleanup:<fireEventId>` in `settleMachineFireCleanup:764-811`) →
per incident: skip contained / not-overdue; skip if last loss < deadlineDays
ago (`:589-594`); stop at 4 losses (`:596`); dedupe by
`lossDeadlineKeys` (`:597-604`); containment fraction =
`min(1, actions.length / playbook.actions.length)` (`:174-181,606`);
compound factor from an overlapping catalogue event
(`event.compoundFactor` clamped 1–2, `:565-576`) → post loss → status
`escalated`, stamps updated (`:627-638`) → cash re-derived from ledger
(`:641-649`).

Deadline arithmetic (source-derived): `elapsed` is in whole days
(`now − opened`, `:564,581-583`). A 1-day-deadline incident opened day D is
first charged on the first Night where `elapsed ≥ 2`; a 2-day (flood) or
3-day (replant) incident analogously after `deadlineDays+1`. Charges then
recur every `deadlineDays` days, up to 4 charges total:
barn_fire ignored ⇒ up to 4×45,000×compound = **180,000c** (×2 compound cap
360,000c) vs 7,500c full response — the core economic argument for the
persona, source-derived only.

Notable divergences (source-verified):

- The auto-open descriptor's `deadlineTick = event.expiresAtTick`
  (`events.ts:1120`) is **never read** by the Night loss pass; playbook
  `deadlineDays` from the open day governs. A long event can therefore start
  charging losses while the event is still active.
- `non-crop-insurance.ts:605-632` computes incident loss evidence as
  `lossPerDay × max(1, elapsedDays)` capped by asset/sum-insured — a second,
  containment-blind formula used for insurance evidence, not the Night
  posting. Two loss numbers for the same incident can differ.
- Cash is not checked before a Night loss posts; repeated losses can drive
  cash negative (then handled by finance distress gates, out of scope).
- `lat.md/runner-scripts.md:73` still says the charge "cannot repeat" after
  escalation; current code charges up to 4 nights. **Doc drift** — code wins.

`incidentContainmentRate` (`:682-689`): 100 when no incidents; else
`round(100 × contained / total retained)` — with the INC-01 lifetime cap the
denominator saturates at 12 and the rate freezes thereafter.
