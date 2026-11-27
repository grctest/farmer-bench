# Step 3 — Preserve canonical shape

Absent extended keys must stay absent; canonical hashing must never see an own
key whose value is `undefined`. Analysis-only: no code changed.

## The contract

`src/farmbench/core/canonical.ts:88-92` throws
`Canonical JSON does not allow values of type undefined` for any such value,
and `canonicalStringify`/`canonicalHash` walk `Object.keys(record)`
(`:139-155`). Therefore a single `undefined`-valued own key anywhere in state
makes `stateHash` / `snapshot()` throw.

The established convention is conditional spread — `...(cond ? { key: value }
: {})` — or copy-then-`delete` when clearing a previously present key.

## Prior defects are fixed in current source

- `src/farmbench/engine/livestock-tick.ts:1091-1103` — the newborn expiry no
  longer writes `newbornHead: undefined`. `finalHerd` (`:1062-1094`) spreads
  `...herd`; `base = { ...finalHerd }` (`:1100-1102`) then
  `if (expireNewborn) delete base.newbornHead;` (`:1103`). The positive branch
  still sets `newbornHead: Math.max(1, birthGain)` (`:1092`).
- `src/farmbench/engine/poultry.ts:452-463` — molt recovery builds
  `nextBatch = { ...batch, shellQualityPct: … }` (`:457-460`) and deletes
  `moltDay` / `moltYearIndex` (`:461-462`) instead of assigning `undefined`.

Other correct deletion-on-copy sites:
`src/farmbench/engine/land-enterprises.ts:250-252,304`,
`src/farmbench/engine/owner-exposure.ts:81-83`.

## Conditional-spread examples that keep absent keys absent

- `src/farmbench/tools/registry/records.ts:36-41` passes optional
  `actor`/`targetId`/`note` to `fileOperationsLog`;
  `src/farmbench/engine/operations-log.ts:198-201` emits them with
  `...(input.x === undefined ? {} : { x: … })`.
- `src/farmbench/engine/community.ts:155`,
  `src/farmbench/engine/agronomy.ts:1083`,
  `src/farmbench/engine/labor-system.ts:792-794`,
  `src/farmbench/engine/options.ts:129,223`,
  `src/farmbench/engine/soil-variable-rate.ts:185,431,455,616` —
  same convention.

## `undefined` occurrences audited

A grep for `: undefined` inside `src/farmbench/engine/**` found six matches;
none is an object key written into state:

- `src/farmbench/engine/crop-zone-commit.ts:73` — element of a local
  `candidates` array used with `.find(...)`.
- `src/farmbench/engine/labor-system.ts:805` — argument to `settleWorkerPay`.
- `src/farmbench/engine/phenology.ts:769` — argument to `effectiveGddForDay`.
- `src/farmbench/engine/scheduler/index.ts:1276,1616` — argument to
  `runNightAutomations`.
- `src/farmbench/engine/spray-ticket-terms.ts:510` — discriminant in a union
  type.

## Regression coverage now present

`tests/unit/engine/canonical-omission.test.ts:29-52` drives the expired
`newbornHead` branch through `snapshot()` and asserts
`!Object.hasOwn(herd, 'newbornHead')` and `snapshot().stateHash ===
canonicalHash(state)`; `:55-99` does the same for molt recovery. The earlier
audit's F-03 gap is therefore closed.

## Remaining shape risk

No `undefined` own key was found in current state-producing code, but there is
no general test that walks a whole tick's state for undefined-valued own keys;
coverage is limited to the two known branches. Proposed test hardening is in
`findings-and-fixes.md` L-03. No production change is proposed for step 3.
