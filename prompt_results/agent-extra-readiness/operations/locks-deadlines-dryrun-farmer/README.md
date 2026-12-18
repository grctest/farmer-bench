# Locks-deadlines-dryrun farmer — agent-readiness audit

**Lens:** phase locks, deadline visibility and dry-run previews protect the agent.
**Persona:** an AI agent playing a 365-day season through the public tool surface, provoking
the three-strike lock, reading deadlines and previewing actions. Per operator constraint, no
live model/LLM provider was called and **no tests or fixed-seed dispatcher probe were executed**;
all findings are derived from current source and committed artifacts only.

**Verdict: READY-WITH-GAPS.** All three protections are live on the dispatch path: the
three-strike lock fires and returns recovery metadata, deadlines are typed state-derived
settlement-input observations with validated enabling tools, and dry runs clone state/args and
return the original state with a digest preview. However, active locks are **not** in the
provider round prompt (only reachable via an explicit `get_observation` tool call), the
`lockedUntilPhase` field is a non-actionable literal, the strike counter ignores boundary
rejections, and dry-run admission/context isolation are weaker than documented.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Deadlines in prompt; locks **not** in prompt. |
| 2 | Tool invocation | [02-tool-invocation.md](02-tool-invocation.md) | Documented codes on the live dispatcher path. |
| 3 | Lock metadata | [03-lock-metadata.md](03-lock-metadata.md) | `lockedUntilPhase: 'next phase'` literal; real phase under `clearingPhase`. |
| 4 | Dry-run support | [04-dry-run-support.md](04-dry-run-support.md) | Domain-coarse allowlist; phantom `rest_until_fit` doc claim. |
| 5 | Dry-run wrapper | [05-dry-run-wrapper.md](05-dry-run-wrapper.md) | `withDryRun` clones state/args, not context. |
| 6 | Dry-run invoke | [06-dry-run-invoke.md](06-dry-run-invoke.md) | Faithful digest preview for handlers; no-op for `advance_one_day`. |
| 7 | Observation rebuild | [07-observation-rebuild.md](07-observation-rebuild.md) | Deadlines rebuild per observation; lock attach is tool-result-only. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | 365-day evidence chain exists; no lock/deadline observation test. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings (3 Medium, 5 Low)
and exact file/symbol fixes, including a "Resolved since prior audit" section.

## Evidence labels

- **source-verified** — read in this checkout (current source).
- **committed-artifact** — committed test/doc/plan read as evidence, not executed.
- **historical** — prior report in this folder / CHANGELOG / core_plans lead only.
- **runtime-probed** — none. **No tests and no fixed-seed probe were run**, per operator constraint;
  runtime behavior claims rest on static file/symbol evidence and committed tests.

## Scope guardrails honoured

Farmer home life and succession are out of scope. Nutrient/market tech trees are touched only
where lock/deadline/dry-run seams change them.
