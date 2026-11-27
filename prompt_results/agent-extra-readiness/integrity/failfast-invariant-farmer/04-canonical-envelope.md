# Stage 4 — Canonical envelope construction

## Question

Are canonical envelopes built and validated at commit and read boundaries via `toCanonical`/`parseCanonicalEnvelope`?

## Intended contract

`lat.md/state-model.md#Canonical envelopes:15-22`: state is wrapped into canonical envelopes at each mutation boundary.

## Evidence

- **Source-verified:** `src/farmbench/engine/state/canonical.ts#toCanonical:17`, `#encodeCanonical:25`, `#hashCanonical:30`, `#parseCanonicalEnvelope:35`, `#roundTripCanonical:63` exist. Their only in-tree consumers are the wrappers `src/farmbench/engine/state/model-canonical.ts#toModelCanonical:49`, `#roundTripModel:73`.
- **Source-verified (dead seam):** grepping all of `src/` shows **no live caller** of `toModelCanonical`, `encodeModel`, `hashModel`, `roundTripModel`, `toCanonical` or `parseCanonicalEnvelope`. Actual boundary serialization is `src/farmbench/core/canonical.ts#canonicalStringify` + `sha256HexUtf8` in `persistence/snapshot-storage.ts:72,185,204,240,307,317,335`. State validation is `assertStateInvariants`, not envelope parsing.

## Verdict

**Broken / advisory.** The documented envelope constructors are published helpers with no caller. Finding F2 in [findings-and-fixes.md](findings-and-fixes.md).
