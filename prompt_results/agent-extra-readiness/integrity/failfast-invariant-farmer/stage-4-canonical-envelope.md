# Stage 4 — Canonical envelope construction

Trace `toCanonical` and `parseCanonicalEnvelope` to confirm envelopes are built
and validated at boundaries.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| `toCanonical` exists and validates `kind` | Yes | `src/farmbench/engine/state/canonical.ts:17-22` |
| `parseCanonicalEnvelope` validates version/kind/payload | Yes | `canonical.ts:35-60` |
| Production caller of the typed envelope | No | grep over `src/farmbench` finds only `model-canonical.ts` wrappers, which are called from tests |
| Persistence boundary uses typed envelope | No | `snapshot-storage.ts` uses `canonicalStringify`/`sha256HexUtf8` (`snapshot-storage.ts:335`) |
| Docs acknowledge | Yes | `lat.md/state-model.md#Canonical envelopes` ("no production seam currently calls them") |
| Authority registry classifies | Partly | `validity/authority-map.ts:120-126` lists `toCanonical` as `advisory-with-caller` (internal canonical digest use) |

## Per-stage trace

- **Tool/schema:** no tool boundary; this is a persistence/codec seam.
- **Registration/availability:** exported from `public/core.ts`/engine barrels.
- **Handler:** none.
- **Engine mutation:** none; pure codec.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** actual persisted read is
  `parsePersistedState` + hash check + `assertStateInvariants`
  (`snapshot-storage.ts:328-349`), not `parseCanonicalEnvelope`.
- **Observation/alert:** none.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/state/canonical.ts#toCanonical`,
  `#parseCanonicalEnvelope`, `#encodeCanonical`, `#hashCanonical`,
  `#roundTripCanonical`; `src/farmbench/engine/state/model-canonical.ts`.
- **Evidence class:** source-verified (grep).

## What works

The codec is correct and key-order independent; `toCanonical` is used internally
by `encodeCanonical`/`hashCanonical` and the model-level wrappers.

## What is broken or missing

`parseCanonicalEnvelope` never validates a reloaded snapshot; the typed envelope
is not the persistence contract (F-FF-02). The docs already say this, but the
prompt's "single authoritative envelope constructor used at commit and read" is
not true: `canonicalStringify` is the boundary serializer.

## How to fix

Either wire `parseCanonicalEnvelope` into the snapshot read path, or mark these
helpers `@intentional-unwired` in the authority registry and keep the docs'
explicit "opt-in helper" wording.
