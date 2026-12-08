# Tool-result-truncation-auditability farmer audit

Lens: an oversized tool read must be truncated into an auditable digest and preview that still preserves decision-critical fields.

- Prompt: `prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md`
- Fixed setup: seed 42 (source audit; prompt suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no field-zone read captured, no dispatcher probe).

## Overall verdict

**Partially functional -> Partially functional (unchanged).** The core contract holds on the traced path: sizing is conservative before serialization, an oversized result is replaced by `{truncated, bytes, limit, digest, critical?, preview}`, the digest is `canonicalHash` of the original and therefore recomputable, and decision-critical alerts/deadlines are front-loaded into the preview. Audibility is incomplete for payloads whose loss is not algebraic: an unserializable result has no digest at all, the critical extraction only understands four top-level shapes, and the preview cannot be checked against the digest by the agent alone. The enhancement pass adds one code-path finding: the digest line itself can throw for JSON-serializable but non-canonical payloads.

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed). Counts: **6 confirmed / 0 corrected / 0 invalidated / 1 new**. Findings: [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary). The verdict is unchanged; three fixes were assessed as needing improvement (F-13-01, F-13-04, F-13-06) and NEW-01 was added.

Technical result: truncation is bounded and mostly auditable; some losses are silent.
Economic result: not measured.

## Document index

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | agent sees the limit and that a read was bounded |
| [stage-2-conservative-sizing.md](stage-2-conservative-sizing.md) | estimator over-counts before serialization |
| [stage-3-digest-preview.md](stage-3-digest-preview.md) | digest/preview fields and verification |
| [stage-4-critical-survival.md](stage-4-critical-survival.md) | alerts, deadlines, enabling tools survive |
| [stage-5-cache-honesty.md](stage-5-cache-honesty.md) | caches do not reintroduce untruncated/stale data |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was verified and what was not |
