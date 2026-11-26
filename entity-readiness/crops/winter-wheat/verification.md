# Verification record — winter-wheat entity audit

## Method

1. Read the full audit prompt `plan-prompt/crops-04-winter-wheat.md`.
2. Read the allowed design set: all non-test `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, and `CHANGELOG.md`, treating `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the current implementation map. `plans/` and `deferred/` were not used for status.
3. Formed findings **source-first** from current `src/` before consulting prior audits; prior audit folders were not read for status.
4. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for each of the 13 stages.
5. Checked callers of every named helper, duplicate registrations, schema parity, caller-controlled economics, units/integers, ID uniqueness, phase/horizon and tick persistence, with special attention to the Day-365 boundary and the vernalization gate.
6. `lat search` returned no results (semantic search unavailable); `lat locate` and direct reads were used. `lat check` was invoked.

## Audit frame

- Seed: `ww-audit-2026` (fixed, recorded).
- Ruleset: `standard`.
- Opening scenario: opening farm with cash and a managed loam field; one field planted to winter wheat in the autumn window.
- Horizon: 730 days (2 crop years) for the wheat life cycle; the default 365-day horizon evaluated separately.
- Runtime: **not re-probed**. No dispatcher probe, `bun test`, full check chain, or live provider was executed. No runtime success is claimed anywhere in the deliverables.

## Evidence labels used

| Label | Meaning | Used for |
|---|---|---|
| `source-verified` | Read directly from current `src/` this session | All implementation claims, impossibility proofs, wiring/caller checks |
| `committed-artifact` | Dated design/reference text (`lat.md/`, README, CHANGELOG, `docs/reference`) | Intent, documented invariants, historical remediation context |
| `runtime-probed` | Executed dispatcher/season result | **None** |
| `historical` | Prior audit output | Preserving IDs/probes only; not used for status |

Source-derived arithmetic establishes the horizon impossibility (WW-01) and the absence of live callers (WW-04, WW-05, WW-09, WW-12); it does not establish that any dispatcher path succeeds.

## Gate coverage

All seven gates (Exposed, Reachable, Executed, Effective, Observable and recoverable, Settled and durable, Repeatable and economical) were applied to every stage. Summary results are in `README.md`; per-gate evidence is in the evidence matrix of each `stage-N-*.md`.

## Not run (explicit)

- `bun test`, `bun run check`, or any subset of the check chain.
- Any minimal fixed-seed public-dispatcher probe (no operator authorization).
- Any live model provider.
- `farmbench run`/`farmbench season` executions.
- Changes to source, tests, catalogs, configuration, or `lat.md/`.

## `lat check`

`lat check` was invoked and returned **"Check failed"** before any deliverable was written and again after writing. This audit made no changes to `lat.md/`, source, tests, catalogs, or configuration, so the failure is a pre-existing repository condition outside this audit's scope; the hard scope guardrail forbids modifying `lat.md/` to resolve it. No new `lat.md/` sections were added because no implemented functionality, architecture, test, or behavior was changed — only read-only audit documents were created under `entity-readiness/crops/winter-wheat/`.

## Deliverables produced

- `README.md` — index, audit frame, verdicts, counts.
- `stage-1-identity-catalog-discovery.md` … `stage-13-profit-invariants-repeatability.md` — one document per §3 stage, each with an evidence matrix and the full trace (public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with file:line, evidence class).
- `findings-and-fixes.md` — 12 ranked findings (1 Critical / 4 High / 4 Medium / 3 Low), each with an exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — this record.

No sibling folder under `entity-readiness/` was modified; each was treated as concurrently owned by other agents.
