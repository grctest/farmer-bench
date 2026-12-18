# Tool-result truncation auditability - farmer audit

Lens: an oversized tool read must be truncated into an auditable digest and
preview that still preserves decision-critical fields.

Persona: an agent whose field-zone read returns more data than the tool-result
cap. The persona's job is to capture the bound payload, verify its digest
against the original, and check whether the critical alerts and enabling tools
survived. This run was executed as a **static, read-only audit**: no tests,
benchmarks or season simulations were run, per the runner brief. The prompt
allows a fixed-seed `--seed 1` dispatcher probe as evidence; the brief instead
directs file/symbol-level live-caller chains, which are what every finding
below cites.

## Verdict: NOT READY

The 512 KiB bounding function itself is careful: the estimator over-counts for
plain JSON, real byte length is re-checked before truncating, and a canonical
digest is attached. But the *agent-visible* pipeline loses the audit trail in
ways the agent cannot detect or verify:

- The provider conversation re-cuts **every** tool result at 2,000 characters
  with a bare `…[truncated]` marker, long before the 512 KiB digest path can
  engage (`conversation.ts#toolResultContent`).
- `mode:'delta'` diffs against the **unbounded** previous projection, so content
  hidden by a truncated read is never re-delivered (`LAST_PROJECTED_OBSERVATION`).
- The digest cannot be verified by the agent: the original payload is not
  persisted, no tool can page it back, and the preview is a JSON prefix rather
  than a reconstructable payload.
- The critical slice never matches herd care, because it looks for a top-level
  `herdCare` while the observation nests it under `readiness`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | The cap, digest fields and `mode:'delta'` are undocumented to the agent. |
| 2 | Conservative sizing | [02-conservative-sizing.md](02-conservative-sizing.md) | Estimator holds for plain JSON; shared refs and `toJSON` are the edges. |
| 3 | Digest and preview | [03-digest-and-preview.md](03-digest-and-preview.md) | Digest is a commitment, not a verification handle; preview is cut again at 2,000 chars. |
| 4 | Critical survival | [04-critical-survival.md](04-critical-survival.md) | Alerts and deadlines survive in the structured block; herd care never does; enabling tools drop past 8. |
| 5 | Cache honesty | [05-cache-honesty.md](05-cache-honesty.md) | The delta baseline records what the agent never saw; fidelity transforms diverge per tool. |

Full severity-ranked list: [findings-and-fixes.md](findings-and-fixes.md).

## Findings at a glance

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 7 |
| Low | 6 |

The two High findings are F1 (2,000-character conversation re-truncation with
no digest) and F2 (delta baseline over the unbounded projection).

## Evidence labels

- **source-verified** - read in this checkout: docs under `lat.md/` (excluding
  `tests/`, `plans/`, `deferred/`), root `README.md`, and the cited source
  symbols and their callers.
- **committed-artifact** - a statement that only exists in a committed doc or
  test file; labelled as such.
- **runtime-probed** - none. No dispatcher probe was run; the runner brief
  substitutes file/symbol live-caller chains.
- **historical** - not used.

## Scope

Farming operations and system functionality only. The farmer's home life and
post-death succession are out of scope and are not audited here.
