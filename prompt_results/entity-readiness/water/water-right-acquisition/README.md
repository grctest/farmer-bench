# Water-right acquisition (`WR-<fieldId>` / `WELL-<fieldId>`) — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, priced acquisition, work-order gates, energy settlement, Night hazards and NAV capital are wired to live state; the setback gate has no data producer, the drought path can persist an invalid well, winterisation is free, and several documented helpers are advisory-only. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe was authorized; the published scripted-year baseline is a committed-artifact for the whole farm, not this entity. |

Method: read-only, source-first. All non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md` were read for intent; findings were formed from current `src/` and catalog data before any prior report was consulted. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

one priced, dated right: acquisition formula, expiry, acreage/volume/capacity/burst/soil gates and non-destructive rejection. One 365-day persona was recorded (seed 3, `standard`, canonical opening, four phases) but not executed.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Direct reading of current source/catalog with exact symbols and line numbers. |
| `committed-artifact` | Dated prose/JSON in `lat.md/`, `README.md`, `CHANGELOG.md`; not proof of today's runtime. |
| `runtime-probed` | Fixed-seed dispatcher run. **None in this audit.** |
| `historical` | Prior audit claims; not used to establish status. |

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 1 | 1 | 7 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WF-01 | Critical | Buying a surface right during an active drought writes a zero-capacity well and crashes invariants |
| WF-02 | High | The irrigation setback gate is wired but its three distance inputs have no producer |
| WF-06 | Medium | Two electricity tariff authorities diverge |
| WF-08 | Medium | Feasibility ignores drought but settlement applies it |
| WF-09 | Medium | Drought severity is binary, so the published graded cuts are never exercised |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Identity and acquisition | PASS with noted partials |
| [stage-02-right-acquisition-cost.md](stage-02-right-acquisition-cost.md) | Right acquisition and cost | PASS with noted partials |
| [stage-03-feasibility-gates.md](stage-03-feasibility-gates.md) | Feasibility gates | PASS with noted partials |
| [stage-04-source-selection-drought.md](stage-04-source-selection-drought.md) | Source selection under drought | PASS with noted partials |
| [stage-05-volume-energy-stage-weights.md](stage-05-volume-energy-stage-weights.md) | Volume, energy and stage weights | PASS with noted partials |
| [stage-06-yield-effect-uniformity.md](stage-06-yield-effect-uniformity.md) | Yield effect and uniformity | PASS with noted partials |
| [stage-07-frost-winterisation-burst.md](stage-07-frost-winterisation-burst.md) | Frost, winterisation and burst pipe | PASS with noted partials |
| [stage-08-setbacks-environmental.md](stage-08-setbacks-environmental.md) | Setbacks and environmental gates | FAIL on an applicable gate |
| [stage-09-drainage-interaction.md](stage-09-drainage-interaction.md) | Drainage interaction | PASS with noted partials |
| [stage-10-observation-alerts.md](stage-10-observation-alerts.md) | Observation and alerts | PASS with noted partials |
| [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) | Ledger, NAV and settlement | PASS with noted partials |
| [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Profit, invariants and repeatability | NOT VERIFIABLE |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — documents read, trace chain, caller searches, what was not probed, and the gate summary.
