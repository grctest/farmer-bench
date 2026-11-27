# Stage 8 — Evidence and settlement

## Question

Does the fixed-seed 365-day year produce evidence that state is unaffected by catalog edits, or can a held reference silently mutate stored runs?

## Intended contract (docs)

`lat.md/provenance-integrity.md#Canonical hashing:7-11` says canonical JSON + SHA-256 gives stable identity independent of key order; `#Snapshot integrity:13-17` says snapshots re-verify their hash on every read. `lat.md/validity-evidence.md#Automated evidence assembly:43-47` says evidence is collected and pinned, not asserted in prose. `lat.md/design-decisions.md#Evidence over claims:37-41` makes the same point.

## What works

- Observable evidence exists for bundle identity and season identity: `catalog check` hash `22b2ffe4…`, CLI no-op year `finalHash 284b2217… / navCents 24825861`, and a dispatcher season ending at tick 1460 with the same final hash prefix `284b2217…`.
- The property suite contains the correct *shape* of the intended guarantee: `tests/property/engine/state-canonical.test.ts:132-161` checks no shared refs at opening, rejects a planted catalog record, and proves a catalog-clone mutation does not change opening state.
- A rehashed catalog edit round-trips through `restoreRun` without changing stored ids or state hash when that helper is called directly (`mutationFixed.stateHashSame: true`, `idsSame: true`).

## What is broken or missing for an AI agent

- **The evidence is opening-state-only and therefore misleading.** The passing property test says "state holds no catalog references" while a seed-1 season acquires 1–3 references (stage 7) and a catalog edit mutates stored state (stage 5). The claim in `lat.md/state-seams.md#Catalog references:33` is not true for mid/late-season state.
- **Settlement evidence can be stale.** The mutation probe showed `stateHash` unchanged after the catalog edit while fresh `canonicalHash` and the JSON snapshot both reflected it. Any provenance that trusts `stateHash` at commit would record the pre-edit state.
- **There is no agent-visible settlement of the ban.** No tool returns `sharedCatalogReferences` count, guard verdict, or catalog-hash match status, so the persona cannot prove "my stored run is unaffected" through the public surface (stage 1).

## Fix

1. Promote the property test to a season-level check: after advance phases, assert `sharedCatalogReferences === []`, `assertNoCatalogReferences` does not throw, and a catalog edit leaves `canonicalHash(state)` and serialized state unchanged.
2. At `commitSessionPhase`, persist both a fresh `stateHash` and a `catalogReferences: 0` evidence field; make `verifyRunManifest`/`verify-run` fail if a stored snapshot has aliased catalog state.
3. Add a read-only `get_catalog_integrity` tool returning `{ catalogHash, stateHash, sharedCatalogReferences, guardOk }` so the agent can settle the guarantee before and after a catalog edit.

## Evidence citations

`src/farmbench/core/canonical.ts#canonicalHash:41`; `src/farmbench/engine/facade.ts#stateHash:328-330`; `src/farmbench/persistence/run-manifest.ts#verifyRunManifest:103`; `tests/property/engine/state-canonical.test.ts:130-161`; `--seed 1` probes `silentMutation.*`, `hashCache.*`, `season.checkpoints.*`, `catalogIdentity.*`, and CLI `catalog check` / `run --seed 1`.
