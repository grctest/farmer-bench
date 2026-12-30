# Stage 3 — Call translation

**Question:** does `translatePerturbedCall` restore the canonical tool name and
every argument field name exactly?

## What the contract says

`lat.md/runner-internals.md#Session snapshots and perturbation` states that
`translatePerturbedCall` maps calls back before dispatch and that "unknown
names are preserved so `UNKNOWN_TOOL` still fires".
`lat.md/providers.md#Fidelity and perturbation` says the perturbation rewrites
names and field labels while translating calls back to canonical form.

## Live caller chain

- `translatePerturbedCall` (`src/farmbench/runner/perturbation.ts#translatePerturbedCall`,
  lines 178–199) is called by:
  - `runProviderDay` (`src/farmbench/providers/session.ts`, lines 1126–1128)
    immediately before `invokeBatch`;
  - `submitPlayCalls` (`src/farmbench/runner/play.ts`, lines 222–224) for the
    human play surface.
- `runProviderDay` is invoked from `executeAttempt`
  (`src/farmbench/season/attempt.ts`, line 590), which forwards
  `options.perturbation` through `OrchestrationOptions`.

## What works (runtime-probed)

`probes/probe-02-tool-list-reversibility.seed1.ts` shows:

```json
"translateExact": {
  "name": "order_input",
  "args": { "product": "seed-corn_early", "quantity": 100, "nested": { "fieldId": "F-001" } },
  "callId": "call-1"
}
```

- The `_v2` suffix is stripped from the tool name.
- Argument keys (including nested keys) are preserved byte-for-byte.
- `callId` is preserved.
- No field is renamed on the `renamed` profile, so `args` must equal the
  original payload; it does.
- `probes/probe-01-roundtrip-provider-day.seed1.out` confirms the dispatch
  path: `_v2` calls arrive as canonical calls in `batchResults`

## What is broken

### M1 — translation evidence is not recorded on successful rounds

`runProviderDay` reconstructs `toolCallTranslations` at
`src/farmbench/providers/session.ts` lines 1129–1136:

```ts
const toolCallTranslations = rawCalls.flatMap((call, index) => {
  const canonical = canonicalCalls[index]?.name;
  return canonical !== undefined && canonical !== call.name
    ? [{ requested: call.name, canonical }]
    : [];
});
```

The field is spread into the transcript entry only in the batch-error branch
(lines 1254–1272). The successful transcript entry (lines 1300–1330) contains
`toolCalls: toolNames` but not `toolCallTranslations`.

Probe 1 confirms this: the renamed adapter emitted
`['order_input_v2', …]`, the recorded transcript calls are canonical
`['order_input', …]`, and `toolCallTranslations` is `[]` for every successful
profile.

**Impact:** the audit trail that should prove an alias was translated is
discarded on every normal round. Only a dispatcher batch failure preserves it.

**Fix:** add

```ts
...(toolCallTranslations.length === 0
  ? {}
  : { toolCallTranslations }),
```

to the successful transcript entry alongside `toolCalls` and `toolCallArgHashes`.

### Note — canonical names are accepted under `renamed`

`canonicalToolName` (`src/farmbench/runner/perturbation.ts`, lines 119–134)
returns the input unchanged when it does not end in the suffix. Therefore a
model that ignores the renamed prompt and calls `order_input` still succeeds
under `renamed`. This is not a state mismatch, but it means the renamed
profile cannot detect a model that ignores the aliasing. If the benchmark
intends to test name translation strictly, the renamed profile should require
the visible alias for agent-supplied calls (preserving `UNKNOWN_TOOL` for
unseen names) rather than accepting both spellings.

### Note — `units` hectare input is keyed to undeclared fields

`translateMetricAreas` (`src/farmbench/runner/perturbation.ts`, lines 152–175)
recognises only `area_hectares` and `areaHectares`. No live tool schema
declares those field names; the profile's own prompt hint says to submit
`acres`. This does not affect the `renamed` profile, but it means the hectare
branch has no live input channel outside tests.

## Verdict for this stage

**Pass for exact name and argument restoration; FAIL for retained translation
evidence (M1).** The translation itself is lossless; the evidence around it is
not.
