# No phantom colonies — hive-multiplier farmer

## Verdict

**Guarded.** Neither establish nor split can mint a colony with an unpersisted identity; the documented readiness helper is dead code and the live gate is authoritative.

## Design intent (lat.md)

`lat.md/livestock.md#Apiary` describes split readiness; prompt §3.4 requires readiness to be state-derived, not caller-flagged. `lat.md/invariants.md#Livestock and community` requires duplicate-id rejection.

## Current-source verification

- **source-verified + re-checked** `bees.ts:252-260` defines `deriveSplitReady` (queenright / population / withdrawal / syrup). A repository-wide search confirms **zero callers** in current source. `lat.md/livestock.md#Apiary` still attributes observation to it, while the live surface uses `splitGate` (`observe-views.ts`).
- **source-verified** `deriveSplitReady` omits the `healthPct >= 50` and season-recovery blockers that `splitGate` enforces, so it is a weaker predicate — harmless while dead, risky if rewired.
- **source-verified** both establish and split allocate ids via `allocateColonyId` and transfer value by population rather than minting it; `state/invariants.ts:1103-1105` rejects duplicate colony ids.

## Observed state changes / rejection codes / score effects

- **source-verified:** no path accepts a caller-supplied colony id; a duplicate id is rejected by the invariant sweep. Refusal leaves state unchanged.
- **Rejection codes:** `VALIDATION_ERROR`/`LABEL_VIOLATION` from the live gate, `CAPACITY_EXCEEDED`, plus invariant `TypeError` on a corrupt seam.
- **Score effect:** none on refusal; successful splits conserve total apiary value.

## Gap

No functional gap. The gap is documentation drift: a dead helper is still described as the observation authority and is weaker than the real gate.

## Fix direction (prose only)

Delete `deriveSplitReady` and correct `lat.md/livestock.md#Apiary`, or rewire it as a secondary view that delegates to `splitGate` so there is one readiness authority.

**Evidence: source-verified.**
