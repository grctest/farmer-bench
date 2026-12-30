# 05 — Mutation probe

**Question:** alter a catalog register between sessions and check whether a stored run's behaviour changes.

**Evidence class:** `runtime-probed` (`seed 1`) + `source-verified`.

## Setup

Because the loaded bundle is deep-frozen (`freezeCatalogBundle`,
`src/farmbench/catalog/loader.ts:197-213`), an in-place edit throws
`TypeError: Attempted to assign to readonly property` (probe 4, observed).
A real between-session edit therefore arrives as a freshly loaded bundle with a
different content hash. The probe reproduces that exactly:

1. `createRun({seed:'1'})` + `createSession`; advance through the dispatcher to
   day 4 evening (11 `end_phase` + 3 `end_day` calls; the session enters a
   reflection phase at the day boundary and `end_phase` is refused with
   `PHASE_NOT_ALLOWED phase=reflection` until `end_day` is called).
2. Snapshot `stateHash` and the state JSON.
3. Deep-clone the catalog, edit two register values, recompute the hash:
   - `crops.crops[0]` (`alfalfa`) `base_price.amount_cents`: 15000 → 20000;
   - `markets.channels[1].price_premium_pct`: 2 → 32;
   - `hashCatalogBundle(edited)` → `dd428f57a96be29d18a87a64ee05b23ad39bbb621474aa95400a5498b4d9d083`
     (recorded: `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`).
4. Reopen the stored state against the edited catalog, and against the pristine
   catalog.

## Observed result

```
bun /tmp/catprobe/probe6.ts   (seed 1, 26 s)
bun /tmp/catprobe/probe7.ts   (seed 1, 2.6 s — createSession resume shape)
```

| Check | Observed |
|---|---|
| `hashChangedByEdit` | true (`052868c4…` → `dd428f57…`) |
| stored state hash after the edit | unchanged |
| stored state JSON after the edit | byte-identical |
| `sharedCatalogReferences(state, editedCatalog)` | 0 |
| `restoreRun({state, catalogHash: original, catalog: edited})` | `TypeError: run snapshot catalog hash does not match loaded catalog` |
| `restoreRun({state, catalogHash: original, catalog: pristine})` | accepted; same state hash; 0 shared refs |
| `createSession({catalogHash: original, catalog: edited, state})` (the `replay --resume` shape) | `TypeError: run catalog hash 052868c4… does not match loaded catalog dd428f57…: replay/resume requires the catalog the run was created with` |
| `createSession({catalogHash: original, catalog: pristine, state})` | accepted |
| live catalog object re-attached to the reloaded state | `TypeError: farm state embeds 22 catalog object reference(s)` |

## Interpretation

- The stored run holds **no live reference** to the catalog, so changing a
  catalog value leaves the stored state bytes and hash identical.
- A stored run cannot be reopened against an edited catalog: both reopen seams
  fail closed on the pinned hash before any tick runs
  (`src/farmbench/engine/facade.ts#restoreRun` and
  `src/farmbench/runner/dispatcher.ts#createSession` →
  `assertCatalogHashMatches`).
- The `hashCatalogBundle` identity is content-bound: a change in any of the 32
  tables changes the pin, so the block is not an accident of a stale cache.

## What works

- A between-session catalog edit cannot silently change a stored run's meaning;
  it is refused loudly.

## What is missing / notes

- The refusal is an error, not a diagnostic: `createSession`/`restoreRun` throw a
  bare `TypeError` with the two hashes; the agent-facing CLI surfaces it as a
  message. No structured "catalog changed" tool code exists (`tool-codes.ts` has
  no catalog-pin code). Acceptable for the lens, but a code would be clearer.

## Status

- Runtime probe: performed (seed 1)
- Outcome: **works** — edit refused, stored state decoupled
