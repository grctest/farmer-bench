# Resilient-power and automation farmer audit (agent-readiness v6)

Source-first audit of the uptime-engineer tech tree. Prompt:
`prompts/scenario-prompts/39-resilient-power-automation-farmer.md`.

## Fixed evidence setup

- `seed`: 42
- `rulesetId`: current ruleset
- opening scenario: `standard diversified farm`
- horizon: 365 days
- runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, check chain,
  model provider or `lat` CLI in this run)

## Overall verdict

**Partially functional -> Partially functional** (re-verified against current source; no
change warranted).

- Technical support: the power seam, generator install/auto-transfer, nightly fuel burn,
  availability bucket, automation asset purchase/service/sale, carry-over resume gates and
  NAV capital inputs all exist and are wired. Fuel is burned on outage nights even when the
  generator cannot carry the installed load (M-39-A), and maintenance is capitalised
  (L-39-B).
- Economic result: **not established** (no 365-day run authorized).

## Stage index

| Stage | File | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source) |
| 2 Power | [stage-2-power.md](stage-2-power.md) | Partially functional |
| 3 Automation rules | [stage-3-automation-rules.md](stage-3-automation-rules.md) | Functional (source) |
| 4 Carry-over | [stage-4-carry-over.md](stage-4-carry-over.md) | Functional (source) |
| 5 Capital and NAV | [stage-5-capital-nav.md](stage-5-capital-nav.md) | Partially functional |
| 6 Failure drills | [stage-6-failure-drills.md](stage-6-failure-drills.md) | Functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economics) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 1 Medium, 2 Low; plus a note that
the carried M-39-1 lead does not reproduce in current source.
Verification: [verification.md](verification.md).

## Finding summary by severity

- Critical: 0
- High: 0
- Medium: 1 (M-39-A)
- Low: 2 (L-39-B, NEW-01)
- Stale lead: M-39-1 (not reproducible; see findings)

## Enhancement pass

Verdict: `Partially functional -> Partially functional`. Counts: confirmed 1 (M-39-A),
corrected 1 (L-39-B: NAV mechanism wrong, core ledger defect confirmed), invalidated 0,
new 1 (NEW-01, Low). Runtime not re-probed. See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
