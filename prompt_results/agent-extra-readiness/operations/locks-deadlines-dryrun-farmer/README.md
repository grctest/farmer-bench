# Locks, deadlines and dry-run farmer - agentic readiness audit

Narrow lens: **phase locks, deadline visibility and dry-run previews protect the agent** across the public tool surface and the 365-day season.

- **Verdict:** all three protections are live and agent-visible: the three-strike lock returns `LIMIT_REACHED` with `lockedUntilPhase` + clearing phase/tick, named deadlines reach the observation with validated enabling tools, and dry-run previews run on cloned state. Three defects were found: an unfaithful (and round-free) `advance_one_day` preview, a documented-but-missing `rest_until_fit` tool, and lock counting that ignores boundary rejections.
- **Severity counts:** Critical 0, High 0, Medium 1, Low 4. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - deadlines and active locks before acting.
2. [Tool invocation](stage-2-tool-invocation.md) - documented codes for blocked/locked calls.
3. [Lock metadata](stage-3-lock-metadata.md) - `lockedUntilPhase` and clearing tick.
4. [Dry-run support](stage-4-dry-run-support.md) - `toolAcceptsDryRun` admission.
5. [Dry-run wrapper](stage-5-dry-run-wrapper.md) - `withDryRun` no-live-mutation guarantee.
6. [Dry-run invoke](stage-6-dry-run-invoke.md) - `invokeDryRun` preview fidelity.
7. [Observation rebuild](stage-7-observation-rebuild.md) - `buildObservation` after each call.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - is the protection observable all year.

## Design sources

- `lat.md/error-model.md#Tool result codes`
- `lat.md/tool-domains.md#Dry run`
- `lat.md/tools.md#Observations`
- `README.md` (root)
