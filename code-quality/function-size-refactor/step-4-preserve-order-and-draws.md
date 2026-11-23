# Step 4 — Preserve order and draws

Behavior preservation is the only acceptance criterion for this refactor. The design docs define four frozen orders; extraction must keep each byte-for-byte.

## 4.1 RNG draw order

- `lat.md/design-decisions.md#Determinism first`: every stochastic path is seed-addressed; `src/farmbench/core/rng.ts#uniform` draws by seed, stream, day, phase, and index; canonical serialization excludes object-key order.
- `lat.md/simulation.md#Determinism`: `src/farmbench/core/rng.ts#RNG_STREAMS` isolates domains; "changing one domain never perturbs another."
- Verified in-source draw sites relevant to the proposed extractions:
  - `src/farmbench/engine/livestock-tick.ts:643` — `uniform(` inside the dairy/lactation block of `advanceHerdForTick`. It must remain at that point in the per-herd sequence (after dystocia `:594-617`, before heat/cold stress `:678+`). Pass explicit draw inputs to `applyDairyLactationNight`; do not re-derive an index inside the helper and do not hoist the draw into the enclosing system.
  - `src/farmbench/engine/observe-views.ts:862` — `dailyWeather(seedForWeather, clock.day)` inside a `try/catch` (`:860-866`) in `buildObservationContext`. Any `buildWeatherSlice` extraction must keep the same seed guard and the same silent fallback to `undefined`.
  - `src/farmbench/engine/agronomy.ts:521-535` — seed/climate/weather resolution happens once before the field map; `settleFieldWeatherAndSoil` receives it at `:585-597`. Keep one resolution per tick, not one per helper.
- Rule: no new RNG stream, no extra draw, no reordered draw, no helper-local memoization of a draw result across calls.

## 4.2 Canonical serialization / hash order

- `lat.md/design-decisions.md#Hash order`: "Anything that can reach a hash has a fixed, explicit order"; `buildObservation` sorts by code units via `src/farmbench/core/canonical.ts#compareCodeUnits`, not locale.
- `lat.md/provenance-integrity.md#Canonical hashing`: `canonicalHash` and `canonicalHashCached` give stable identity independent of key order or locale; `facade.ts#stateHash` hashes whole state.
- Practical constraints for extraction:
  - Do not reorder object keys in any returned `data`/`state`/`externalities` object. Conditional spreads (`...(cond ? {} : {...})`, e.g. `observe-views.ts:815`, `:819`) must keep their position relative to other keys.
  - Do not call `Array.prototype.sort()` in extracted reporting helpers unless the comparator is `compareCodeUnits`.
  - Keep ledger postings in their current order: `postLedgerEntry` is order-binding through `src/farmbench/engine/effects.ts#hashEffects` and the invariant that cash equals ledger cash (`lat.md/invariants.md#Invariant hub`).
  - Keep the response key order in `storage.ts#estimateStorage` (`:995-1023`) because it is published in tool results and prompt fingerprints.

## 4.3 Night subsystem order

- `lat.md/finance-night.md`: "Order is hash order: reordering changes run identity"; the pipeline composes lifecycle → household → insurance → payroll → tax-audit → obligations → transfers → compliance → lending via `src/farmbench/engine/finance-system.ts#createFinanceSystem`.
- `lat.md/design-decisions.md#Comparability contracts`: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` and `#assertSameSystemSet` reject missing/extra systems; `src/farmbench/engine/systems.ts#standardSystemNames` is the expected-set contract.
- The three per-tick systems being split (`agronomy`, `livestock`, `apiary`) occupy fixed slots. Extraction happens **inside** a slot; the factory's `name` and the returned `run` identity must not change, and no helper may be promoted to a `TickSystem`.
- `agronomy.ts:1283-1296` is explicitly the tail of the agronomy slot: after scheduler, before livestock. Keep it as the final statement of `createAgronomySystem(...).run`; wrap it in `applyGridTickAtAgronomyTail` but never call that wrapper from a per-field helper.

## 4.4 State immutability

- `lat.md/design-decisions.md#Immutable state`: `facade.ts#snapshot` caches by state identity; `FarmState` spreads into new objects; `assertStateInvariants` validates at tick boundaries. `facade.ts#navSnapshot` shares the identity cache.
- Extraction must return new objects via spread rather than mutate captured state. The existing accumulator pattern in `advanceHerdForTick` (`let fields/inventory/ledger = tick.*` at `:511-514`, written back at `:1264-1269`) is permitted only because it is the current behavior; a delta-returning helper must merge in the same order rather than reparent the accumulator.

## 4.5 Early-return and failure-code order

- `dispatcher.ts#invokeToolCore` guard order (`:888-984`) determines agent-visible codes: `ROUND_BUDGET_EXHAUSTED`, `VALIDATION_ERROR` (non-serializable args), `PAYLOAD_TOO_LARGE`, `LIMIT_REACHED` after two identical unknown-tool failures, `UNKNOWN_TOOL`, `VALIDATION_ERROR` (unsupported `dry_run`).
- `lat.md/error-model.md#Tool result codes` and `lat.md/tool-domains.md#Result codes` make these codes a published contract; `src/farmbench/tools/tool-codes.ts#requireToolResultCode` rejects unregistered codes.
- `storage.ts#invoke` branches use early returns for `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `CAPACITY_EXCEEDED`, `GRAIN_HANDLING_PROFILE_UNAVAILABLE`, `NON_GRAIN_STORAGE_PROFILE`. Each must keep its precondition order and its `redirect` arrays (e.g. `['store_root_crop']` at `:893`).

## 4.6 Verification obligations for the implementation pass

A later implementation must prove preservation with, at minimum:

1. `bun run function-size` — still passes, with no exceptions added.
2. `bun run golden` — 5/5 pass against the existing no-op fixtures (no fixture regeneration without the `Golden-Update: true` trailer per `README.md:50`).
3. `bun run reference:check` — "Reference year verified (3 seeds, 1 fields, 12 scenarios)" with unchanged opening/terminal NAVs, profit cents, and lot counts.
4. Fixed-seed `--seed 1` counterfactual for each extracted engine system: capture terminal `canonicalHash` and NAV before and after extraction; they must be identical.
5. `bun test` full suite (allow a longer timeout than the 600 s cap used in this audit).

See [step-6-validation.md](step-6-validation.md) for the baseline outputs.
