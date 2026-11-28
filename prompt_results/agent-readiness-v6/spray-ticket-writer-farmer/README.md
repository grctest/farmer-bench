# Agent readiness v6 — the spray-ticket writer farmer (prompt 85)

## Overall verdict

Partially functional.

### Technical support

Source-verified: `spray_field` accepts the precision ticket fields with aliases, `extractSprayTicketFields` validates malformed values, and `sprayTicketDriftMultiplier` prices completeness (0.5/0.75 factors) into settlement. Weather/stop reads (`get_spray_stop_status`, `weatherForSprayStop`) are live in observation and `priceSprayStopBreach` is called at completion. But blank/vague tickets still book and run the same path, stop breaches are priced after execution rather than pausing it, and instruction wording is advisory rather than the settlement authority. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no complete-versus-blank-ticket persona A/B exists. Source-only analysis cannot prove a profitable ticket-disciplined season.

## Scope

Prompt 85 stages 1–7; scope limited to spray-ticket instruction quality, drift terms and stop discipline. Pest strategy, label legality and sprayer cleaning are out of scope except where a ticket decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental audits were treated as leads only. Labels: **source-verified** (traced directly in current `src/farmbench`), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 0 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | T-02: stop status is observable, but only priced at completion. |
| 2 ticket writing | [stage-2-ticket-writing.md](stage-2-ticket-writing.md) | Partially functional | T-01: blank and vague tickets book and run untouched. |
| 3 instruction quality | [stage-3-instruction-quality.md](stage-3-instruction-quality.md) | Partially functional | T-03: wording graded but advisory; completeness drives price. |
| 4 drift terms | [stage-4-drift-terms.md](stage-4-drift-terms.md) | Partially functional | T-04: stated buffer can differ from the state-derived legal buffer. |
| 5 stop breaches | [stage-5-stop-breaches.md](stage-5-stop-breaches.md) | Not functional for proactive stop | T-02: breach discovered at completion, not before execution. |
| 6 execution | [stage-6-execution.md](stage-6-execution.md) | Partially functional | T-02: scheduler does not re-evaluate the cutoff mid-pass. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- T-01 (High): blank and vague tickets receive the same booking path as complete tickets
- T-02 (High): stop-breach consequences are discovered at completion rather than before execution
- T-03 (Medium): instruction wording is graded but is not the settlement authority
- T-04 (Medium): buffer/setup values are caller-supplied and only partially bounded

## Now-fixed / resolved items

None of the four v6 findings for this persona were resolved by the recent source commits; all remain open against current source.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
