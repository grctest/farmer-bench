# Weather-spray-stop-breaches farmer - agentic readiness audit (fresh run)

Lens: whether rain and wind spray stops are live and consequential - obeying stop rules mid-job and
understanding breach pricing and drift physics - or advisory only. Source-first audit of
`src/farmbench`; `lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/tool-domains.md` and
`lat.md/tool-catalog.md` read as design intent. Runtime behavior was **not re-probed** (no
dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** Stop rules are compared against real field weather, a breach
records a violation and routes a seeded drift complaint, and a rebook debit posts to the ledger;
drift deposition is genuine geometry from wind direction, distance and buffer. The consequential
weaknesses are that the stop weather is regime-blind (it bypasses the climate-aware resolver the
field actually experiences), that there is no post-spray rainfast washoff, that a mid-job stop
only exists when the agent opts into `ticketPolicy: strict`, and that omitting a stop rule
avoids breach pricing entirely.

- Technical result: stop comparison, breach pricing, drift geometry and rainfast gates are wired.
- Economic result: breaching is priced; obeying is only automatic under the strict ticket policy.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Ticket/weather/drift terms readable; stop status via preview tool |
| 2 Stop rules | [stage-2-stop-rules.md](stage-2-stop-rules.md) | Real comparison; regime-blind weather |
| 3 Breach pricing | [stage-3-breach-pricing.md](stage-3-breach-pricing.md) | Real violation, complaint and ledger debit |
| 4 Drift term | [stage-4-drift-term.md](stage-4-drift-term.md) | Real geometric deposition; seeded complaint odds |
| 5 Job wiring | [stage-5-job-wiring.md](stage-5-job-wiring.md) | Pause only under strict policy; else post-hoc fine |
| 6 Rainfast | [stage-6-rainfast.md](stage-6-rainfast.md) | Pre-spray gate real; no post-spray washoff |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Breach priced; strict stop is voluntary |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 0,
Medium 4, Low 2) and [verification.md](verification.md).

## Primary evidence

- `src/farmbench/engine/spray-ticket-terms.ts` - `weatherForSprayStop`, `sprayStopBreach`,
  `priceSprayStopBreach`, `applySprayTicketDriftTerm`, `scoreSprayTicketInstruction`.
- `src/farmbench/engine/crop-operations.ts` - completion-time stop pricing and rebook debit.
- `src/farmbench/engine/scheduler/index.ts` - strict-policy pause on breach.
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`.
- `src/farmbench/engine/weather.ts#driftDepositionFactor`.
- `src/farmbench/engine/application-constraints.ts#rainfastMet`, `#checkApplicationLabel`.
- `src/farmbench/tools/registry/observability.ts` - spray stop status preview.
