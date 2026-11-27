# 2. Conservative sizing — estimate before serialization

**Verdict: FAIL (runtime-probed)**

## Evidence

- `src/farmbench/runner/dispatcher-transcript.ts:122-160` — estimator over-counts structural punctuation but not escaped string bytes.
- Runtime-probe: estimate 513,892 vs actual 573,891 bytes (>512 KiB cap) → unbounded return (TR-01).

## What works

- Cycles and BigInt return `limit + 1`, which correctly forces the serialize-and-bound path.

## What is broken or missing for an AI agent

- Escaped-string payloads break the guarantee; under-cap estimates can hide over-cap results.

## Fix

- Apply TR-01.

