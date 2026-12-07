# 12 — Observation, alerts and agent accountability

## Scope

Audits whether the agent can observe cause, severity, affected entities,
progression, deadlines and enabling recovery actions before irreversible loss:
hidden/worsening state → observation/alert/tool-surface disclosure gap → ignored
warning → avoidable liability or loss. Production, weather and valuation are
coupling paths only.

## Run identity

| Setting | Value |
|---|---|
| Seed | 1 (repeat 2, 3 specified) |
| Ruleset | standard |
| Opening scenario | default |
| Observability / detail | full (also noisy, delayed, missing where truncation matters) / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days (730 for long deadlines and legacy) |

Runtime was **not re-probed**: no minimal fixed-seed public-dispatcher probe was
authorized. All claims are source-derived.

## Evidence classes

- **source-verified** — read in current `src/farmbench/`.
- **committed-artifact** — `lat.md/`, README, CHANGELOG.
- **runtime-probed** — none.
- **historical** — prior `prompt_results/`; not current truth.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Ranking, truncation floors,
  critical-alert preservation, result bounding, enabling-tool validation and
  domain-vs-harness code taxonomy exist and are wired. Notice de-duplication is
  not what the contract claims: `uniqueNoticeId` makes duplicates unique instead
  of collapsing them.
- **Economic: partially functional.** Warnings and their enabling tools are
  generally preserved ahead of loss, but duplicate notices can crowd the bounded
  prompt slice, and RangeError from agent input can be misclassified as a
  harness fault (blocking a legitimate retry).

## Coverage caveats

- Source read only; no harness run, tests, lint, typecheck or `lat check`.
- Reduced-observability behaviour was traced in code, not executed.
- Alert ids and tool names are runtime-derived and shown symbolically.
- No prior audit output existed for this prompt directory at run time.
