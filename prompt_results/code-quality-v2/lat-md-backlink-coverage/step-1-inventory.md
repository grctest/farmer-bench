# Step 1 — Inventory of exports and backlinks

All 16 symbols named in prompt §4 were checked directly against current source; every one exists. Backlink adjacency was checked in the five lines preceding each declaration. [source-verified]

| Anchor | Exists | Adjacent `// @lat:` |
|---|---|---|
| `facade.ts#createRun`, `#endPhase`, `#snapshot` | yes | `snapshot` **now present** (`facade.ts:385`); the other two rely on prose links |
| `tick.ts#runTick` | yes | prose-linked, no declaration comment |
| `registry.ts#TOOL_REGISTRY`, `dispatcher.ts#invokeTool` | yes | prose-linked |
| `scoring.ts#scoreFarmRun`, `orchestration.ts#orchestrateSeason` | yes | `orchestrateSeason` has JSDoc only (`orchestration.ts:173-177`), no `@lat:` |
| `rng.ts#RNG_STREAMS`, `canonical.ts#canonicalHash` | yes | prose-linked |
| `tick.ts#assertSameSystemSet` | yes | JSDoc only (`tick.ts:109-113`), no `@lat:` |
| `validity/gates.ts#evaluateValidityGates` | yes | JSDoc only (`gates.ts:189`), no `@lat:` |
| `dispatcher.ts#invokeToolCore`, `#isSuccessfulEnvelope`, `#isFailedEnvelope` | yes | JSDoc only, no `@lat:` |
| `tool-codes.ts#canonicalToolCode` | yes | JSDoc only (`tool-codes.ts:893-897`), no `@lat:` |

## Previously reported, now fixed

- **snapshot** — `src/farmbench/engine/facade.ts:385` now carries `// @lat: [[design-decisions#Design decisions#Immutable state]]` immediately above the declaration. The prior L-01 sub-finding no longer reproduces. [source-verified]

## Still open

`orchestrateSeason`, `assertSameSystemSet`, `evaluateValidityGates`, `invokeToolCore`, `isSuccessfulEnvelope`, `isFailedEnvelope`, `canonicalToolCode` remain without an adjacent backlink. See [step-2-section-coverage.md](step-2-section-coverage.md).

## Do-not-mass-add note

`lat.md/` prose names a bounded set of architectural anchors; catalog schema bags are not anchors. The prior recommendation to avoid a bulk backlink sweep is retained. [source-verified]
