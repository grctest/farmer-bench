# 39 - The specialty contract farmer

Scope: specialty programmes, identity preservation, filed documents and
cleanout/off-type gates, traced through the public tool surface over a 365-day
season.

Fixed evidence setup (audit brief): seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe was run;
runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional; re-verification did not change it)

Enhancement pass: 7 original findings re-verified against current source - 7 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01 Medium malting shortfall dropped, NEW-02 Low malting settlement misreported). Enhanced totals: High 1, Medium 2, Low 6. See findings-and-fixes.md.

- Technical support: **Partial.** Signing, document filing, sampling,
  isolation recording, terms reading and settlement are all registered tools
  with real state mutation. Identity gates are rebuilt from state, and caller
  marks are largely ignored. The document gate is only applied when the agent
  names a contract id, so a sampled-identity lot can settle without any filed
  documents.
- Economic result: **Partial.** Programme premiums are real per-bushel cash when
  gates pass and the failed-lot discount is real when they fail, but the
  paperwork precondition advertised by the programme can be bypassed and the
  programme table is a hard-coded engine constant rather than catalog data.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 5 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Terms | [stage-2-terms.md](stage-2-terms.md) | Partial (hard-coded table) |
| 3 Identity gates | [stage-3-identity-gates.md](stage-3-identity-gates.md) | Functional |
| 4 Caller marks | [stage-4-caller-marks.md](stage-4-caller-marks.md) | Functional with one exception |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Functional |
| 6 Tools | [stage-6-tools.md](stage-6-tools.md) | Functional |
| 7 Probe | [stage-7-probe.md](stage-7-probe.md) | Not run; source-derived expectations |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Partial |

Method, queries and evidence classes: [verification.md](verification.md).

Design references: `lat.md/compliance-trade.md#Specialty contracts and identity preservation`,
`lat.md/marketing-channels.md#Specialty contracts`, `lat.md/catalog-domains.md`,
root `README.md`.
