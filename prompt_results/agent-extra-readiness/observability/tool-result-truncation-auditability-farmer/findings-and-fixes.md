# Findings and fixes — Tool-result truncation auditability

Lens: an oversized tool read is bounded into an auditable digest and preview that preserves decision-critical fields. Re-verified against current `src/` this run; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| TR-01 | High | Estimator under-counts JSON escaping; oversized payload returned unbounded | OPEN — runtime-probed (bun, this run) |
| TR-02 | Medium | Digest is recomputable only by an operator holding the original payload | OPEN — source-verified |
| TR-03 | Medium | Critical slice caps alerts/deadlines at eight and ignores nested `changes` | OPEN — source-verified |
| TR-04 | Low | `critical` key is omitted when no critical fields exist | OPEN — source-verified |
| TR-05 | Low | No fixed-seed probe executed | RESOLVED — bun available this run |

**Open findings: 4 (1 High, 2 Medium, 1 Low). One scope note resolved.**

## Detail

### TR-01 — Estimator under-counts JSON escaping (High; runtime-probed)

- **source-verified** — `src/farmbench/runner/dispatcher-transcript.ts:133-134` counts `byteLength(string)+2` without escaping; `boundToolResultData:207` returns `data` when the estimate is under the cap.
- **runtime-probed** — 43,000 strings of ten `"` characters: estimate `516,002 ≤ 524,288`, serialized `989,001 > 524,288`, `boundToolResultData` returned the raw array unbounded.
- **Fix** — count `"`/`\`/control-character escaping in `estimateJsonBytes` or serialize near the cap; add a quote-heavy regression probe.

### TR-02 — Digest verification is operator-side (Medium; source-verified)

- `dispatcher-transcript.ts:228` hashes the original value; the agent never sees that value.
- **Fix** — add a digest of the retained preview plus byte count and store the original digest in the transcript.

### TR-03 — Critical slice is not shape-aware (Medium; source-verified)

- `dispatcher-transcript.ts:166-203` reads top-level keys only; `observe.ts:2824-2841` nests critical fields under `changes` in delta mode; caps are eight each.
- **Fix** — inspect both shapes and record bounded dropped-critical ids/counts.

### TR-04 — Optional `critical` key (Low; source-verified)

- `dispatcher-transcript.ts:229` emits `critical` only when defined.
- **Fix** — always emit `critical: null` or document the optional key in the provider-facing type.

### TR-05 — Scope note resolved (Low)

- The stale claim "bun is unavailable, no runtime probe possible" no longer holds: `/workspace/.bun/bin/bun` v1.4.5 reproduced TR-01 deterministically. TR-02's digest recomputation was likewise confirmed by direct `canonicalHash` call in the earlier verification pass.

## Now-fixed items (previous claims that no longer hold)

- " No runtime evidence is possible for this lens " — **resolved**: TR-01 now carries a direct runtime probe under bun; the estimator defect is confirmed on current source.
- No source fix was observed for TR-01..TR-04; all remain open.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5 deterministic pure-function probe (`estimateJsonBytes`, `boundToolResultData`); no live model provider invoked.
