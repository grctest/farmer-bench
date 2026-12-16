# Stage 7 — NAV comparability

Question: can equal NAV still hide hash drift, and do equal NAV runs produce equal stateHash under differing spatial overrides?

## What works

- **source-verified** NAV is computed from state (`computeNav`, `scoring.ts`) and the snapshot carries `{ navCents, navBasis }`; the state hash is independent (`facade.ts#stateHash`).
- **source-verified** the two are intentionally different: `navSnapshot` avoids hashing and caches by state identity, while `stateHash` serializes the whole state, so NAV equality cannot imply hash equality in general.

## Gaps

- **Confirmed suspected seam.** A `gridEnabled: false` override (or any hashed-but-inert flag) changes `stateHash` with zero NAV or physics difference - the exact "different hash, identical NAV" case. Conversely, hash drift can hide inside NAV equality because many hashed details (config flags, notices, ids) do not price.
- No ranking or comparability gate compares hashes across attempts; rankability rests on seeds/evidence, so the hash drift is currently only a debugging/comparability hazard, not a scoring one.

## Fix

- Make the neutral flags non-hashed (stage 5), and add a validity evidence check that two attempts with the same seed and same catalog produce the same stateHash chain (already claimed for single-mode determinism) - the spatial override must never be part of a ranked run's differing state.
