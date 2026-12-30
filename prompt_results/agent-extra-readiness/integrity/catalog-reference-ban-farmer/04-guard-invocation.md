# 04 — Guard invocation

**Question:** trace `assertNoCatalogReferences`; is it actually called on commit and reload?

**Evidence class:** `runtime-probed` (`seed 1`) + `source-verified`.

## Live-caller chain (every call site in `src/`)

| Site | When it runs |
|---|---|
| `src/farmbench/runner/dispatcher.ts:424` | `createSession` — session boot for a new, restored or resumed run |
| `src/farmbench/runner/dispatcher.ts:1665` | `invokeToolCore` — before any state-changing tool commit (`!isReadOnlyTool || nextState !== run.state`) |
| `src/farmbench/engine/facade.ts:222` | `createRun` — opening state |
| `src/farmbench/engine/facade.ts:272` | `restoreRun` — before the `structuredClone` (so a shared alias cannot be hidden by cloning) |
| `src/farmbench/engine/facade.ts:282` | `restoreRun` — after the clone, before returning the run |
| `src/farmbench/engine/facade.ts:306` | `endPhase` — entry check on the input run |
| `src/farmbench/engine/facade.ts:349` | `endPhase` — after `detachCatalogReferences(runTick(...))` |
| `src/farmbench/engine/facade.ts:387` | `applyFieldZones` — the zone writer boundary |

`assertNoCatalogReferences` (`src/farmbench/engine/state/catalog-reference.ts`)
calls `sharedCatalogReferences`, which walks state with
`collectObjectReferences` and compares object identity against a `WeakMap`-cached
catalog object graph, plus a row-fingerprint/content-hash backstop for shallow
copies. It throws `TypeError: farm state embeds N catalog object reference(s)`.

## Does anything bypass the commit guard?

- `invokeTool` (`dispatcher.ts:1665`) is the single public execution core; the
  scripted `invokeDirectTool` (`runner/scripted.ts:1006`) delegates to
  `invokeToolCore`, so it shares the same guard.
- Read-only tools that return the *same* state object skip the guard by design;
  a read-only tool that returns a *new* state object is still checked
  (`nextState !== session.run.state`).
- `restoreRun` and `createSession` cover the two reload paths. `replay --resume`
  rebuilds sessions via `createSession` (`src/farmbench/cli/commands/replay.ts:259`,
  `:368`, `:510`) and therefore gets both `assertCatalogHashMatches` and
  `assertNoCatalogReferences`.
- Observable gap: `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts:62`)
  serializes state without calling the guard itself; it relies on the state
  having passed the dispatcher boundary. Recorded as LOW in
  `findings-and-fixes.md`.

## Seed-1 probe — rejection behaviour

```
bun /tmp/catprobe/probe5.ts
```

| Contamination | Result |
|---|---|
| live catalog object attached to a copy of a day-4 state | `TypeError: farm state embeds 22 catalog object reference(s)` |
| shallow copy `{...cropRow}` attached | `TypeError: farm state embeds 22 catalog object reference(s)` |
| same contamination after `detachCatalogReferences` | no throw |
| same contamination after a JSON reload of the run | still rejected |

The 22-count is the crop definition's nested object subtree (one catalog row),
not 22 independent rows.

## Suite check

```
bun test tests/unit/runner/commit-catalog-guard.test.ts \
  tests/unit/engine/catalog-reference-detach-durability.test.ts \
  tests/unit/livestock-purchase-catalog-detach.test.ts \
  tests/unit/livestock-breed-catalog-detach.test.ts \
  tests/property/engine/state-canonical.test.ts
→ 22 pass, 0 fail (14.1 s)
```

Notable cases: a stub handler returning a catalog leaf is rejected and nothing
commits; `applyFieldZones` rejects a zone carrying a catalog object; a detached
clone stays clean after a JSON reload.

## Status

- Runtime probe: performed (seed 1)
- Outcome: **works** — guard is live on every commit and reload boundary
