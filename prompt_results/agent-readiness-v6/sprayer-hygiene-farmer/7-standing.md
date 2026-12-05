# Stage 7 — Standing (drift, complaints, inspection)

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Path | Mechanism | Persisted state | Observation | Ledger | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|
| Drift deposition | `driftDepositionFactor` (weather.ts owner): zero inside buffer or >60° off-wind; cos² alignment × distance decay × wind push | none (pure) | drift risk readouts | none | `engine/weather.ts#driftDepositionFactor/#driftSetbackDistanceM` | source-verified | Pass |
| Complaint filing at completion | `applySprayDriftComplaints`: per neighbour, seeded roll vs probability (exposure×1.5×guard-cover×ticket-multiplier×(1+risk)); notice id per order+neighbour dedupes replays; `recordDriftComplaint` → `adjustNeighbourStanding` with magnitude from `sprayComplaintMagnitude` | neighbour standing/complaint counts/chains | `SPRAY_DRIFT_COMPLAINT` notice | none direct (standing prices future sales/work) | `engine/crop-interventions.ts#applySprayDriftComplaints`; `engine/community.ts#recordDriftComplaint/#adjustNeighbourStanding/#driftComplaintRisk/#sprayDriftDecision` | source-verified | Pass |
| Booking drift gate | `spray_field` handler: `driftComplaintRisk` on **regional** daily weather → `sprayDriftDecision` tolerance 0.25 ⇒ PRECONDITION_FAILED HOLD with enablingTool get_drift_risk | none on refusal | refusal payload | none | `tools/registry/field-work.ts` spray invoke (367-394); `application-constraints.ts#sprayDriftDecision` via community delegate | source-verified | Partially — booking uses regional weather, completion uses field-geometry weather; verdicts can disagree (Low) |
| Inspection lottery | Night: each uninspected violation 10% × (1+0.15×prior same-kind) draw; caught ⇒ fine = kind fine × (1+0.25×repeat) **capped at current cash**, marked inspected, reputation hit when any caught | violations inspected/fineCents | `INSPECTION_FINE` notice per caught entry | fines debit/cash credit via applyEffects once per caught entry | `engine/finance/compliance-night.ts#inspectionLotteryNight`; `engine/compliance.ts#INSPECTION_FINE_CENTS` | source-verified | Pass with cash-cap forgiveness note |
| Mitigation effects | spray-guard assignment halves complaint odds same-day (`sprayGuardCoverFactor`); complete spray ticket quarters drift odds (0.5 factor); clean equipment avoids contamination efficacy debit (Stage 3) | tickets on effectData | warnings at booking | stop-breach rebook debit 2h×hourly when ticket stop-rule breached at completion | `crop-interventions.ts`; `engine/spray-ticket-terms.ts#priceSprayStopBreach` | source-verified | Pass |

## Trace

Clean vs dirty application outcomes differ measurably: clean pass — no contamination debit, residue recorded for next changeover, drift roll still applies (geometry-driven, vendor-neutral); dirty override pass — 45% contamination roll adds 0.06–0.14 efficacy debit (future passes), residue overwritten, booking violations from label cuts enter lottery. Complaints are not duplicated per completion: notice-id guard per (order, neighbour) plus standing dock once per filed complaint; a replayed completion of the same order cannot re-file (order completes once in scheduler).

Fine cash cap: `fineCents = min(max(0,cash), computed)` — a cash-zero farm pays nothing and the violation is still marked inspected (forgiven remainder, no AP). Repeat offences escalate probability and fine multiplier via prior inspected counts of the same kind, read live during the pass.

Mitigation changes future outcomes: standing multiplier feeds spray pricing (`pricedSprayStandingMultiplier` stamped at booking) and sale prices; guard/ticket factors reduce complaint probability multiplicatively at the single completion call site — verified, not merely advisory.

## Gate verdict: Partially functional
