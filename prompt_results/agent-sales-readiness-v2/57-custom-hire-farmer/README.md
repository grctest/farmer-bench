# Custom-hire farmer audit (prompt 57)

Narrow lens: ancillary-service margin, phase caps, late liability, standing hits and offer gates.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime is *not re-probed*. Findings cite file/symbol pairs and live-caller chains.

## Verdict

**Works with findings.** The custom-hire loop is real: offers are published, `record_ancillary_income` and `accept_custom_job` settle at published rate/units (caller rate/units are ignored), caps truncate the gross, late liability posts to cash, and standing hits mutate reputation/neighbour standing. The gaps are bookkeeping consistency: the caps are tracked in two separate ledgers, lateness is caller-attested, the same offer can settle through both tools, and one late path applies the neighbour penalty twice.

Severity counts: **0 high, 4 medium, 2 low** (plus 1 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Offer gate | [stage-02-offer-gate.md](stage-02-offer-gate.md) |
| 3 Margin | [stage-03-margin.md](stage-03-margin.md) |
| 4 Phase caps | [stage-04-phase-caps.md](stage-04-phase-caps.md) |
| 5 Late liability | [stage-05-late-liability.md](stage-05-late-liability.md) |
| 6 Standing | [stage-06-standing.md](stage-06-standing.md) |
| 7 Settlement ticket | [stage-07-settlement-ticket.md](stage-07-settlement-ticket.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `lat.md/machinery-labor.md`, `lat.md/enterprise-economics.md#Ancillary income`. Source roots: `src/farmbench/engine/ancillary-income.ts`, `src/farmbench/engine/custom-job-market.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/engine/observe-views.ts`.
