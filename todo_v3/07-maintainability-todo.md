# Maintainability & Best-Practices Todo

Covers code smells and general engineering standards. Some items are also
covered in domain-specific files; this file provides the refactoring plan.

Findings: CS-01 through CS-10, BP-02 through BP-13. Cross-references:
BP-01/BP-07/BP-08 in `02-tool-interface-todo.md`; BP-04/BP-06 in
`03-persistence-provenance-todo.md`.

---

## CS-01 — Decompose giant functions/modules

**Progress:** Open: giant functions/modules remain.

**Status: Confirmed (design) · Severity: Medium/High regression risk**

### Verified hotspots

- `manageBees` ~1,313 lines (`tools/livestock/registry-livestock-bees.ts:34`).
- `createLivestockSystem` ~1,093 lines (`engine/livestock.ts:333`).
- `applyCropWorkOrderCompletion` ~814 lines (`engine/crop-completion.ts:332`).
- `runProviderDay` ~430 lines (`providers/session.ts:409`).
- `openRunStore` ~408 lines (`persistence/run-store.ts:295`).
- 42 files >1,000 lines.

### Refactor rules

- [ ] Extract by domain action/phase, not arbitrary line count.
- [ ] Keep public handler/system signatures stable while moving bodies.
- [ ] Use action tables for `if (action === ...)` chains.
- [ ] Keep side effects in named helpers with typed inputs.
- [ ] Add characterization tests before moving code; no behavior change in the
  same PR as a rule change.
- [ ] Add a function-length/cognitive-complexity gate and ratchet exceptions.

### Example: action table

```ts
const BEE_ACTIONS = {
  inspect: inspectColony,
  place: placeColony,
  feed: feedColony,
  water: waterColony,
  // ...
} satisfies Record<string, BeeActionHandler>;

export function manageBees(state, args, context) {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const handler = BEE_ACTIONS[action];
  return handler === undefined
    ? { state, code: 'UNKNOWN_ACTION', data: { action } }
    : handler(state, input, context);
}
```

### Acceptance

- [ ] Each extracted helper has unit tests for success/failure.
- [ ] Golden hashes/prompts unchanged.
- [ ] No new module exceeds the file/function budget without an explicit
  exception.
- [ ] `manageBees` becomes a dispatch layer, not a monolith.

---

## CS-02 — Unified execution paths

**Progress:** Open: dispatcher/direct paths still duplicated.

**Status: Confirmed · Severity: High**

Full guidance is in `05-execution-error-todo.md` CS-02. Summary checklist:

- [ ] Extract shared guards/transitions/error/observation logic.
- [ ] Direct mode becomes a thin adapter over the same core.
- [ ] Differential tests for valid and invalid calls.
- [ ] Keep hash parity for end-day/reflection/sleep.

---

## CS-03 — One helper per concept

**Progress:** Partial: zoneHistoryKey and round-trip helper consolidated; grade/rest collisions remain.

**Status: Confirmed · Severity: Medium**

### Verified duplicates

| Concept                         | Current copies                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| `transactionRoundTripLossCents` | `commercial-helpers.ts:81`, `operational-rule-helpers.ts:18`, `transaction-friction.ts:339` |
| `gradeDiscountCents`            | `elevator.ts:258` (table lookup), `market-sale-paths.ts:24` (absolute discount)             |
| `restPaddock`                   | `grazing.ts:273` (growth/rest model), `housing.ts:367` (day/parasite update)                |
| `zoneHistoryKey`                | identical in `field-history.ts:141` and `field-zones.ts:397`                                |

### Checklist

- [ ] Choose canonical `transactionRoundTripLossCents` (validated friction
  version) and re-export from public API.
- [ ] Rename grade helpers by intent:
  `gradeDiscountTableCents` vs `gradeDiscountFromPriceCents`.
- [ ] Rename rest helpers by intent:
  `restPaddockGrowth` vs `extendPaddockRest`.
- [ ] Import `zoneHistoryKey` from one module.
- [ ] Audit all call sites for behavior changes; add parity tests where
  semantics differ.
- [ ] Do not delete an implementation until all callers are migrated and
  tested.

### Acceptance

- [ ] Each name has one implementation or clearly differentiated names.
- [ ] Public API exports the validated/canonical behavior.
- [ ] Golden tests cover old call-site semantics.

---

## CS-04 / BP-10 — Central calendar/constants

**Progress:** Substantial: core declarations/MAX_ROUNDS fixed; full magic-number sweep/season default/test/export audit remain.

**Status: Confirmed · Severity: Medium**

### Verified

Seven local `DAYS_PER_CROP_YEAR` declarations; `MAX_ROUNDS_PER_DAY=16` unused
vs actual 13; `SEASON_HORIZON_DAYS` unused; literal `365`/`1460` widespread.

### Checklist

- [x] Define in `core/calendar.ts`:
  `DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR`,
  `MAX_INTERACTIVE_ROUNDS_PER_DAY`.
- [x] Re-export compatibility names from `runner/limits.ts` only if needed.
- [ ] Replace local declarations and magic arithmetic in engine/runner/tools.
- [x] Fix `MAX_ROUNDS_PER_DAY` or remove it from public surface after
  consumers are migrated; keep a correct alias if compatibility requires.
- [ ] Use `SEASON_HORIZON_DAYS` as default/validation source.
- [ ] Add a test asserting `sum(PHASE_WINDOWS.maxRounds) === 13` and constants
  agree.
- [ ] Record no hash change (same numeric values) unless intentionally changed.

### Acceptance

- [ ] One source of truth for year/phase/count constants.
- [ ] No stale exported constant.
- [ ] Calendar arithmetic tests use the constants.

---

## CS-05 / BP-05 — Split and generate the public API surface

**Progress:** Open: public barrels not split/generated.

**Status: Confirmed · Severity: Medium**

### Verified

`index.ts` 1,282 lines and `public-engine.ts` 1,079 lines manually re-export
hundreds of symbols; `ops-surface.ts` adds a third layer.

### Checklist

- [ ] Split exports into facet modules: `public/engine`, `public/runner`,
  `public/season`, `public/providers`, `public/tools`.
- [ ] Keep `index.ts` a small router.
- [ ] Generate an API manifest (`name -> module -> kind`) from source or a
  maintained allow-list.
- [ ] Add a CI test comparing the manifest to actual exports.
- [ ] Mark internal-only engine functions clearly; do not expose by default.
- [ ] Review `export *` usage; prefer explicit facet lists.
- [ ] Preserve all current public names or document deprecations.

### Acceptance

- [ ] Adding/removing/moving a public export requires a manifest diff.
- [ ] No single file over the agreed facade budget.
- [ ] Consumers can import a narrow facet without the whole engine graph.

---

## CS-06 — Unwired functionality disposition

**Progress:** Partial: most capabilities wired; remaining disposition tracked.

**Status: Confirmed · Severity: High aggregate**

- [ ] Treat [08-integration-todo.md](./08-integration-todo.md) as the
  disposition list.
- [ ] For each item, choose: wire, keep as documented API with a test, or
  consolidate into a canonical implementation.
- [ ] Do not delete harness/evidence/result APIs merely because tests are the
  only caller; wire them into the pipeline first.
- [ ] Add a test that the chosen public/operator APIs are reachable from the
  documented CLI/API flow.

---

## CS-07 — One vocabulary and alias table

**Progress:** Partial: status/constant vocabulary improved; run-mode aliases remain.

**Status: Confirmed · Severity: Medium**

Covered in `02-tool-interface-todo.md` CS-07. Additional items:

- [ ] Define persisted/runner mapping functions for
  `observability`↔`observabilityLevel` and
  `perturbation`↔`perturbationProfile`.
- [ ] Centralize snake/camel tool arg aliases; eliminate manual dual reads.
- [ ] Rename `archiveSeal`/`contentSeal` concepts if they differ; do not use
  one name for attempt-content and archive-content seals.
- [ ] Add a naming glossary to `src/farmbench/README.md` or module docs.

---

## CS-08 / BP-09 — Import organization

**Progress:** Substantial: imports moved; CI organize-imports/cycle verification remain.

**Status: Confirmed (7 files) · Severity: Low**

Verified files: `runner/results.ts:707`, `season/pilot.ts:77`,
`validity/calibration.ts:21`, `validity/competitors.ts:18`,
`tools/livestock/registry-livestock-bees.ts:1338`,
`tools/registry/housing.ts:64`, `engine/scheduler/index.ts:739`.

- [x] Move all imports to the top.
- [ ] Enable/verify Biome organize-imports in CI.
- [x] Remove unnecessary mid-file re-export imports; use explicit modules.
- [ ] Check for cycles after moving.

---

## CS-09 / BP-13 — Comment and documentation truth

**Progress:** Partial: key drift fixed; broad comment cleanup remains.

**Status: Confirmed (design) · Severity: Low**

- [ ] Update comments that claim unshipped behavior:
  timeout cancellation, manifest non-overwrite, difficulty parcel physics,
  schema rollout.
- [ ] Remove generated "Structured X exchanged..." comments that restate
  signatures.
- [ ] Document invariants and enforcement tests instead.
- [ ] Add comments only where the code cannot make the contract obvious.
- [ ] Update module README status when wiring changes.

---

## CS-10 — Optional state seams

**Progress:** Partial: hasDomain predicate added; invariant registration remains.

**Status: Design · Severity: Medium**

- [ ] Add a capability map (`hasDomain`, enabled systems) derived from run
  config/catalog.
- [ ] Register per-domain invariants and assert enabled domains have required
  catalog/state.
- [ ] Distinguish intentionally absent legacy state from misconfigured state.
- [ ] Add tests for each optional seam: absent, present, partially configured.
- [ ] Avoid a full schema explosion unless it materially improves safety.

---

## BP-02 — Shared CLI parser for repeatable flags

**Progress:** Open: season/human-baseline bespoke parsers remain.

**Status: Confirmed · Severity: Medium**

- [ ] Extend `cli/args.ts` with `repeatableStringFlag`/collecting flags.
- [ ] Migrate season's bespoke loop; keep exact error vocabulary tests.
- [ ] Migrate human-baseline capture/report loops.
- [ ] Centralize positive-integer/range/enum parsing.
- [ ] Add table-driven parser tests for every command.
- [ ] Update help text from spec metadata where practical.

### Acceptance

- [ ] Unknown/missing-value/malformed errors are identical across commands.
- [ ] Repeatable flags preserve order.
- [ ] No command re-implements the argument loop.

---

## BP-03 — Engine purity vs process environment

**Progress:** Partial: validation policy resolved at run creation; engine env reads removed from endPhase.

**Status: Confirmed · Severity: Medium**

- [ ] Remove `process.env.FARMBENCH_VALIDATE` from `endPhase`.
- [ ] Resolve validate policy at settings/run creation; pass a boolean through
  `FarmRun`/`RunTickOptions`.
- [ ] Add env var to `settings` schema if retained.
- [ ] Add a test that engine functions do not read `process.env`.
- [ ] Keep validation cadence and hashes unchanged.

---

## BP-04 — Resource ownership

**Progress:** Partial: managed-run lock cleanup fixed; close/release ownership still split across caller and helper.

**Status: Confirmed (latent) · Severity: Medium**

Full guidance in `03-persistence-provenance-todo.md` INT-01/B-01. Key tests:
store-open failure releases lock; close is idempotent; every terminal path
closes.

---

## BP-06 — Persisted-state decoders

**Progress:** Substantial: contextual decoding and full FarmCore validation; optional seam policy remains.

**Status: Confirmed · Severity: Medium**

Full guidance in `03-persistence-provenance-todo.md` BP-06/EH-09. Key tests:
full state round-trip, legacy migration, corrupted/partial state, score
reconciliation.

---

## BP-11 — One configuration resolution path

**Progress:** Partial: seed-mode/logging/season options wired; one settings resolution path remains.

**Status: Confirmed · Severity: Medium**

- [ ] Create `ResolvedRunSettings` containing dataDir, seed mode, log level,
  concurrency, provider settings, stance, inspection, observability,
  perturbation, and any difficulty/ruleset options deliberately supported.
- [ ] Parse once in CLI/settings; pass explicitly to runner/season/engine.
- [ ] Remove direct `process.env` reads except `settings.ts`.
- [ ] Align `FARMBENCH_MAX_PARALLEL_RUNS` parsing/capping between settings and
  orchestration.
- [ ] Wire `FARMBENCH_SEED_MODE` (INT-09), logging (INT-10), season
  observability/perturbation.
- [ ] Add precedence tests: CLI > env > default.
- [ ] Redact secrets in every resolved-settings diagnostic.

---

## BP-12 — Complete verification gates

**Progress:** Partial: inventory/status/provenance tests improved; full gate set remains.

**Status: Confirmed (design) · Severity: Low/Medium**

Add tests/gates:

- [ ] Every non-placeholder tool has a closed input schema.
- [ ] Every result code is registered; success predicate is uniform.
- [ ] Every read tool honors observability.
- [ ] Dry-run never exposes raw state.
- [ ] Sealed result fingerprint and manifest seal verify.
- [ ] Failed attempts cannot rank.
- [ ] Every ranked attempt has complete artifacts.
- [ ] Function/file complexity budgets.
- [ ] Payload limits use bytes; call IDs bounded.
- [ ] Provider cancellation/timeout evidence.
- [ ] Include security/validity scripts in the appropriate release gate.

---

## Maintainability release gate

- [ ] No second execution path or duplicate helper semantics.
- [ ] One calendar/constant inventory.
- [ ] Facet public API with generated manifest.
- [ ] CLI/config resolution centralized.
- [ ] Imports organized, comments honest.
- [ ] Complexity budgets enforced.
- [ ] Unwired features dispositioned and tested.
