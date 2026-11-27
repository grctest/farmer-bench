# No phantom colonies — hive-multiplier farmer

## Verdict

**Guarded in execution; stale symbol in documentation.** Readiness is state-derived by the authoritative gate; the separately documented `deriveSplitReady` has no callers.

## Design intent (lat.md)

- `lat.md/livestock.md#Apiary` (`:35`) says `[[src/farmbench/engine/bees.ts#deriveSplitReady]]` and `deriveWinterRisk` "publish split readiness and a winter-risk band from population, syrup reserve, withdrawal, mites and survivors; both reach `ApiaryObservation` and `get_apiary_quality` with an enabling-tool hint".
- The prompt §3.4 expects `deriveSplitReady` to derive readiness from persisted colony state, not caller flags.

## Source verification (source-verified)

- `src/farmbench/engine/bees.ts:248-260` — `deriveSplitReady(entry, ticks)` checks `queenStatus === 'queenright'`, `population >= SPLIT_MIN_POPULATION`, no active withdrawal, and `syrupReserveKg >= SPLIT_MIN_SYRUP_KG`. It is state-derived and contains no caller flags, **but it omits the health and season-recovery checks of `splitGate`**.
- Repository-wide search (all `src/**/*.ts`) finds `deriveSplitReady` **only at its definition** (`bees.ts:252`) — no callers in `observe.ts`, `observe-views.ts`, tools or tests within `src/`. The live readiness surface is `splitGate` via `apiary-gates.ts:80`, used at `bees.ts:834`, `observe-views.ts:2292-2293`, `tools/livestock/registry-livestock-bees-actions.ts:913`, and `tools/registry/foundation.ts:587`.
- `src/farmbench/engine/state/invariants.ts:1103-1105` rejects duplicate apiary colony ids; `state/invariants-livestock.ts:407-419` bounds the high-water mark.
- Split value conservation: `tools/livestock/registry-livestock-bees-actions.ts:996-1063` halves population, honey, syrup and value between parent and daughter, posts a balanced `veterinary`/`inventory` pair (`:1064-1080`), and stamps the daughter `queenless` (`:1058`). No value is minted by creating the second id.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** no code path reaches `deriveSplitReady`; an agent observing `get_apiary_quality` sees `splitGate`-derived readiness (`observe-views.ts:2292-2293`), so an unhealthy colony is not advertised as split-ready. A caller cannot pass a `splitReady` flag to the handler — the handler re-evaluates the gate from state (`registry-livestock-bees-actions.ts:913`).
- **Rejection codes:** `VALIDATION_ERROR` / `LABEL_VIOLATION` from the handler; `TypeError` from duplicate-id invariants if corruption occurs.
- **Score effect:** none from the dead helper; phantom ids cannot be created through the live establish/split paths because both use `allocateColonyId` and persist the high-water mark.

## Gap

Documentation names a helper that is not wired: `lat.md/livestock.md#Apiary:35` claims `deriveSplitReady` reaches observations, but it does not. Severity Low (stale symbol), not a functional bypass — the live gate is stricter than the dead helper.

## Fix direction (prose only)

1. Either delete `deriveSplitReady` and update `lat.md/livestock.md#Apiary` to cite `splitGate` as the single readiness authority, or rewire the observation to call it **after** `splitGate` and keep the health/season blockers.
2. Add a dead-export audit assertion so a documented helper cannot silently lose its callers.
