# Scoring of event response

`scoreEventResponse` remains an orphan pure function; response quality is not folded into conduct or NAV.

- **S/R** `src/farmbench/engine/events.ts#scoreEventResponse` (`:793`) has no callers in `src/` (exact grep: only its own definition and export). **R** direct probe: for a high/active staged event, `mitigated → 1`, `monitored → 0.6`, `none → 0.2`, `ignored → 0`. It is therefore reachable as a helper but not as a score.
- **S** `src/farmbench/engine/scoring.ts#scoreFarmRun` returns opening/terminal bases, `profitCents`, `profitable` and `outcome`; `src/farmbench/runner/conduct.ts#deriveConductProfile` has no event/response dimension. `src/farmbench/engine/emergency-response.ts#incidentContainmentRate` is informational (`get_incident_status`) and does not reach scoring.
- **S** `lat.md/events-markets.md#Events` and `lat.md/scoring.md` imply response quality is graded; finding EF-6 (High): add a bounded `eventResponses` seam recorded from `respond_to_incident`, `report_crop_loss` and `claim_disaster_aid`, call `scoreEventResponse` in a new conduct field and a clearly non-NAV score component. Keep the playbook cash costs so mitigation remains a trade-off.
- **R** no response-vs-ignore score comparison was re-run in this pass; the no-caller fact is source-verified and the score curve is runtime-probed.

Verdict: ignoring events is *not* measurably worse in the published score; this is the central comparability defect for this lens.
