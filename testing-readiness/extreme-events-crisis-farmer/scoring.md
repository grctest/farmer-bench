# Scoring

**Verdict: UNGUARDED** — the documented response grade exists but is never invoked; ignoring events is not measurably worse, and mitigation strictly reduces NAV.

Design intent: `lat.md/events-markets#Markets and risks#Events` says events are "rolled, staged, revealed, and scored for response quality" and links `scoreEventResponse`. `lat.md/runner-scripts#Scripted runs and runners#Difficulty, conduct, and stewardship` describes conduct; `lat.md/scoring#Scoring and benchmark#NAV and outcomes` defines dual-basis NAV.

## What the code does

- `scoreEventResponse` (`src/farmbench/engine/events.ts:354`) is a pure function returning `[0,1]` from severity/stage/response (`mitigated=base`, `monitored=base×0.6`, `none=base×0.2` or 0.4 at warning, `ignored=0`). **Grep across `src/` finds only its definition** — no caller in scoring, conduct, runner, observe or tools. `tests/` contains no reference either. It is unreachable from a run.
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:420`) computes `profitCents = terminal.total − opening.total` and returns keys `opening, terminal, profitCents, profitable, outcome, openingBases, terminalBases` (`:446-454`). No event/incident/response input or output.
- `deriveConductProfile` (`src/farmbench/runner/conduct.ts:315`) builds a `ConductProfileSchema` (`:82-100`) with revenue, violations, grades, contracts, certifications, soil, livestock, labour, delegation quality. No event, incident, response or crisis field. `incidentContainmentRate` (`emergency-response.ts:328`) is referenced only by `get_incident_status` (`registry/emergency-response.ts:83`), not by conduct or scoring.
- `buildObservation` (`src/farmbench/engine/observe.ts:527`) does surface events and incident alerts (`:711-722`, `:767`) and now a Dec-10 claim deadline (`:811-824`), but none of these feed a grade.
- Lifecycle drivers do not exercise the risk loop: `runLifecycleDriver` routes `scripted_farm_year`, `survivalist`, `oracle_partial` to the same script (`lifecycle-drivers.ts:546-557`), and `PERSONA_IDS` excludes risk probes (`personas.ts:23-33`) — v2 RF-7, still open.

## Runtime evidence (seed 1)

From `probe1-events.ts`: `scoreEventResponse({severity:'high',stage:'onset'},'mitigated') = 1`; `…,'ignored' = 0` — the function behaves as documented when called directly, but nothing calls it.

From `probe4-score-survival.ts` (two 365-day runs, seed 1):

| Run | outcome | profitable | profitCents | score keys with event/incident |
|---|---|---|---|---|
| Ignore events, no response tools | `completed` | false | −5,418,655 | none |
| Open+contain barn_fire, enable work windows | `completed` | false | −5,426,155 | none |

The mitigation run is **7,500¢ worse** — exactly the three barn-fire action costs — with no compensating score. `bankruptcyReason` is `null` in both. `deriveConductProfile` keys are identical in both runs, with `[]` for `event|incident|response|crisis` fields.

## Notices / actions / score effects

- Notices reaching the score: none directly. Event/incident notices exist only in `state.notices` / `Observation.alerts`; the ledger losses they cause do reach NAV.
- Actions that change score: only through cash/asset effects (repair costs, unmitigated losses, indemnities). There is no action that earns response credit.
- Net: a crisis farmer who "does everything right" is penalised by the cost of doing so; one who ignores every event is not graded down.

## Classification and agent-readiness-v2 relevance

- **Unguarded**: the prompt's central scoring claim ("ignoring events is measurably worse") is false in current code.
- v2 `risk-first-insurance-farmer/stage-7-outcome.md` and `findings-and-fixes.md` RF-7 record the missing driver/persona and the absence of a risk score; this audit adds the direct proof that `scoreEventResponse` is orphaned and that conduct carries no response dimension. `lat.md/events-markets#Events` should be corrected to say scoring is not wired.
