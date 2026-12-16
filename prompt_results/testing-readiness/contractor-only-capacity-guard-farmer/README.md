# Contractor-only capacity-guard farmer - testing-readiness record

Prompt: `prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md` (file 9 of 15).

## Scenario

- Fixed seed: `1`; zero owned machines (sell/ignore the opening fleet); get planting, spraying and harvesting done through contractor booking; cancel one booking; observe reputation effects.
- Evidence labels: **source-verified** (read this session), **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench requires Bun and this environment has only Node, so no booking was executed.

## Documents

| Document | Covers |
|---|---|
| [quote-book-cancel.md](quote-book-cancel.md) | quoting, crew-day pool, booking, postings, cancellation |
| [capacity-reputation-deadend.md](capacity-reputation-deadend.md) | scheduler capacity, reputation, work-order settlement, dead ends |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

Contractor capacity is a real seeded physical pool with quotes, cancellation penalties and standing effects, and `hire_contractor` applies field effects directly. But two structural gaps remain: contractor crew-days are not part of scheduler capacity, and the synthetic completed work order it appends is bound to sentinel ids (`CONTRACTOR`) that the work-order invariant does not exempt - a likely session-level dead end that needs a runtime regression test.
