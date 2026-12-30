# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that all four
guarantees held, or is the mechanic cosmetic?

## Contract

`lat.md/information-programs.md#Professional consultations` promises fees, lagged replies,
bounded confidence and per-specialist caps. `lat.md/scoring.md` and
`lat.md/validity-evidence.md` describe the settlement/evidence channel that should make a
season's behavior auditable.

## Source trace (source-verified)

- All four mechanics are live in the engine and reachable through the dispatcher: fee
  (`postLedgerEntry`), latency (`advanceConsultationNight` from `finance-system.ts:182`),
  scope (`SPECIALIST_TOPICS`), vocabulary (`CONSULT_SUGGESTIONS`), cap
  (`MAX_CONSULTS_PER_SPECIALIST`), plus the state invariant `assertConsultationState`.
- Consultation records are retained in `state.extendedSystems.consultations.requests`;
  `consultationAlerts` projects them into `buildObservation` alerts.
- **No annual consultation evidence exists.** `rg -n "consult" src/farmbench/runner/
  scripts/` returns only a file-size baseline entry — the shipped scripted reference-year
  driver (`runner/scripted.ts`, `runner/scripted-day-loop.ts`, `scripts/reference-year-
  common.ts`) never calls `manage_consultation`. `scoring.ts`, `validity-evidence.ts` and
  the attempt manifest have no consultation bucket/summary. The record collection is also
  trimmed to 24 by `pruneResolvedForRetention`.
- The 120-lens counterfactual artifact (`lat.md/validity-evidence.md`) carries no
  consultation lane.

## Fixed-seed probes (`--seed 1`)

- **Dispatcher 9-day window** (morning day 1 → morning day 9, via `end_phase`×3 + `end_day`
  per day):
  - 7 bookings total: 6 specialists + 1 alias; fees `107000c` debited, ledger balanced.
  - All 7 replies resolved within the window (vet/agronomist/nutritionist/accountant/
    lawyer/union reps), with confidences in `[0.3,1]` and suggestions inside the closed
    vocabulary.
  - 7 `ready` consultation alerts in `buildObservation`; lawyer and union-rep hints
    misroute to `record_crop_plan` (F2).
  - Per-specialist cap observed: 6 OK, 7th `RECORD_CAP_EXCEEDED`.
- **Full 365-day dispatcher year:** attempted; measured cost ≈ 10 s/day
  (`10 advance_one_day calls → 100,354 ms`), i.e. ~60 min/year, so the full year was not
  completed within the audit budget. The 9-day window plus the engine-level resolution probe
  establish that the mechanics are not cosmetic.
- **Engine-level year probe:** requesting vet on day 1 and looping `endPhase(validate:false)`
  confirmed resolution at day 4 morning; the run was stopped by the probe timeout before
  day 365.

## Verdict

**Partial — live mechanics, missing year-level evidence channel.** The consultation
contract is real and observable through tools/observation/alerts within the year, so it is
not cosmetic. But a fixed-seed 365-day run produces **no** dedicated consultation evidence:
the scripted/reference driver never exercises it, the attempt manifest/validity evidence
has no consultation summary, and the only persisted trace is the retained
`ConsultationRecord` list in state (trimmed to 24). An evaluator cannot read from the
scored year whether fees were charged, how many replies resolved, whether caps bound, or
whether latency was honored.

### Fix

Add a `consultations` evidence summary to the attempt manifest/validity evidence (or
`get_season_manifest`): `requests`, `resolved`, `feesCents`, `perSpecialist`,
`capRejections`, `lateReplies` (with the corrected latency clock), and a
`consultationLane` in the reference driver so a fixed-seed year records at least one
booked/resolved consult.
