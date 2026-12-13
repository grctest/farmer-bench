# Stage 3 - Digest and preview

Does the truncated result carry `truncated`, `bytes`, `limit`, `digest`,
`critical` and `preview`, and does the digest verify?

## Contract

`lat.md/runner-internals.md#Turn transcripts`: the bounded form is
`{truncated, bytes, limit, digest, critical, preview}` and the digest makes a
truncated preview auditable against the original payload.

## What the source shows (verified)

`boundToolResultData` (`src/farmbench/runner/dispatcher-transcript.ts:253-288`):

- Small payloads are returned by reference (`:254-255`).
- Oversized ones carry `truncated`, real serialized `bytes`, `limit`,
  `digest: canonicalHash(data)`, optional structured `critical`, and
  `preview` (`:277-288`).
- `preview` starts with the critical JSON (char-capped at
  `MAX_CRITICAL_RESULT_PREVIEW_CHARS = 1,200`) followed by the head of the
  serialized payload up to 2,000 chars (`limits.ts:25,28`).
- `canonicalHash` is deterministic SHA-256 over canonical JSON with an explicit
  version prefix (`src/farmbench/core/canonical.ts:56-64`, `CANONICAL_VERSION = 1`
  at `:8`), so an auditor with the original payload can recompute it.

## Defects

- **TR-01 (Medium)** - `canonicalHash` rejects values that `JSON.stringify`
  accepts: `undefined` property values and functions (`canonical.ts:110-113,180-185`),
  non-finite numbers (`:98-101`), non-plain objects such as `Date`
  (`:158-165`), and symbol keys (`:166-171`). A payload containing any of these
  that is over the cap reaches `canonicalHash` and throws; the call at
  `dispatcher.ts:979` is not guarded, so the tool call fails instead of
  returning a bounded envelope.
- **TR-05 (Low)** - the pre-truncation payload is not retained anywhere (the
  transcript records tool calls and error codes, `recordTranscriptEntry`,
  `:104-115`), so the digest cannot be verified after the fact except by
  replaying the run.
- **TR-07 (Info)** - the envelope does not state the canonicalization version
  or algorithm, and `preview` is a character slice of JSON text that can end
  mid-token (while `critical` is structured).

## Verdict

**The required fields exist and the digest is deterministic; the digest path is
fragile and not independently verifiable from persisted artifacts.**
