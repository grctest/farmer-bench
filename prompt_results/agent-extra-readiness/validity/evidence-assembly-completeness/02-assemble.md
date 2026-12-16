# Stage 2 - Assemble

## Call `buildValidityEvidence` with a partial input: are absent sections left absent?

**Yes (source-verified).** Every section in `buildValidityEvidence`
(evidence.ts:116-185) is emitted through a conditional spread, e.g.

```ts
...(input.outcomes === undefined ? {} : { v2: { outcomes: input.outcomes } }),
```

There is no default object per gate. `v1` is special: it requires both
`committedSeedSetHash` and `models`; supplying one alone yields no `v1` section
rather than a half-filled one (evidence.ts:120-133).

## Normalization

`normalizeEvidenceInput` (evidence.ts:296-394) accepts a flat input or a nested
`evidence` object with `v1..v13` keys, throws `TypeError` for a `v\d+` key whose
value is not an object (299-303), and maps `v11 -> nightly`, `v12 -> disclosure`.
It also accepts flat `collectDeterministicChecks`, `secrets` and
`publicPayloads`.

## Consequence

An absent section reaches `evaluateValidityGates` as `undefined` and is rendered as a failing gate, not skipped - for the mandatory set. V10-V12 are the exception: they are skipped entirely when absent (gates.ts:570-587).
