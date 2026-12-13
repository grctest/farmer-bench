# The tool-result-truncation-auditability farmer - audit report

Prompt: `prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md`
Lens: an oversized tool read must become an auditable digest and preview that
still preserves decision-critical fields.
Project: `/workspace/farmer-bench`.
Evidence: **source-only**. No dispatcher probe, no live model, no app run. Runtime
behavior is *not re-probed* (see [verification.md](verification.md)).

## Overall verdict

**PARTIAL - the bound is real and the envelope is auditable, but the digest path
can throw and the critical slice is not size-bounded.**

`boundToolResultData` has a live caller in the dispatcher (`dispatcher.ts:979`),
returns small payloads untouched, and for oversized ones emits
`{truncated, bytes, limit, digest, critical, preview}` with a SHA-256 canonical
digest of the pre-truncation payload, a 2,000-char preview and a structured
critical slice (up to 8 high/critical alerts, 8 deadlines, cash flow, due herd
care, plus dropped counts/ids). The estimator is conservative for plain JSON.

Defects:

- the digest is `canonicalHash(data)`, which throws on values that
  `JSON.stringify` accepts (`undefined` property values, `NaN`/`Infinity`,
  `Date`/custom prototypes, symbol keys), and the call is not guarded - an
  oversized read can fail instead of returning an envelope;
- the `critical` slice is not size-bounded, so the returned envelope can still
  exceed the 512 KiB cap;
- only high/critical alerts are preserved; a medium alert carrying the only
  enabling tool or deadline is dropped without a count or id;
- the estimator under-counts objects with `toJSON` (e.g. `Date`);
- the digest cannot be verified from persisted artifacts because the
  pre-truncation payload is discarded.

Economic result: not assessed - the lens is truncation auditability.

## Findings summary

| id | severity | title |
|----|----------|-------|
| TR-01 | Medium | Digest computation throws on JSON-legal but canonical-illegal values |
| TR-02 | Low | The `critical` slice is unbounded - the envelope can exceed the cap |
| TR-03 | Low | Critical survival is severity-biased; medium alerts with enabling tools are dropped unflagged |
| TR-04 | Low | `estimateJsonBytes` under-counts objects with `toJSON` (e.g. `Date`) |
| TR-05 | Low | The digest is not verifiable from persisted artifacts |
| TR-06 | Info | The 512 KiB limit is not advertised to the agent before the read |
| TR-07 | Info | The envelope omits the canonicalization version and the preview is a raw text slice |

Counts: 0 High, 1 Medium, 4 Low, 2 Info. Details and exact fixes in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| stage (prompt section 3) | document |
|---|---|
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Conservative sizing | [stage-02-conservative-sizing.md](stage-02-conservative-sizing.md) |
| 3 Digest and preview | [stage-03-digest-and-preview.md](stage-03-digest-and-preview.md) |
| 4 Critical survival | [stage-04-critical-survival.md](stage-04-critical-survival.md) |
| 5 Cache honesty | [stage-05-cache-honesty.md](stage-05-cache-honesty.md) |

## Key design documents

- `lat.md/runner-internals.md#Turn transcripts`
- `lat.md/runner-internals.md#Observation and result caching`
- `lat.md/providers.md#Fidelity and perturbation`
- `lat.md/providers.md#Prompt module`
- `README.md` (project root)
