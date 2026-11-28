# 2. Conservative sizing — estimate before serialization

**Verdict: FAIL (runtime-probed).** The documented guarantee "an estimate under the cap guarantees the serialized form is under it" is false.

## Contract / docs

`lat.md/runner-internals.md#Observation and result caching` — `estimateJsonBytes` over-counts keys, quotes and punctuation so an under-cap estimate guarantees an under-cap serialized form.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes:133-134` adds `Buffer.byteLength(current,'utf8') + 2` for strings but never counts JSON escaping of `"`, `\` or control characters; line 207 returns `data` unchanged when the estimate is under the cap, without serializing.
- **runtime-probed** — 43,000 strings of ten `"` characters each: `estimateJsonBytes = 516,002 ≤ 524,288`, actual `Buffer.byteLength(JSON.stringify(rows)) = 989,001 > 524,288`; `boundToolResultData(rows)` returned the raw array (`truncated === undefined`, `Array.isArray === true`). A 989 KiB payload reached the agent unbounded (finding TR-01, High).

## What works

Cycles and BigInt return `limit + 1` (lines 139-142), and the estimator is genuinely conservative for keys/numbers/structural punctuation — only string escaping is under-counted.

## What is broken / missing

A string-heavy read can exceed the cap while the estimator says it is under it, defeating the 512 KiB context boundary.

## Fix

Scan strings for `"`/`\`/control characters and add the escaped byte count (or serialize whenever the estimate is within a safety margin of the cap). Add a regression probe with quote-heavy strings asserting `truncated === true`.
