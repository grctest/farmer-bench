# Coding Best Practices & Standards

> Findings across idioms, modularization, separation of concerns, and clean-code structure. Severity relative to maintainability and defect risk.

---

## 1. Language Idioms & Modern Standards — What Works

**Strict TS is exemplary.** `tsconfig.json:7` enables the full strict family (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `forceConsistentCasingInFileNames`). This catches real bugs (e.g., `noUncheckedIndexedAccess` on `FarmState` indexed fields). Keep it.

**Canonicalization discipline is strong.** `core/canonical.ts:1` (`canonicalStringify`, `canonicalHash`, `compareCodeUnits`) is used consistently to avoid locale-sensitive ordering — `engine/observe.ts:854` `byId` explicitly calls out `compareCodeUnits` vs `localeCompare`. This is exactly right for hashing.

**Deterministic RNG is gold-standard.** `core/rng.ts:77` `uniform` is seed+stream+day+phase+index addressed with `blake2b`, prefix caching, and `framePart` length-prefixing. Reproducibility is first-class.

---

## 2. Modularization — Needs Attention

### 2.1 Public barrel sprawl (Medium)

`src/farmbench/public/` contains ~20 re-export files (`public/engine.ts`, `public/engine-core.ts`, `public/ops-*.ts`, etc.) that re-export engine internals for `typedoc` and `scripts/generate-api-manifest.ts`. This doubles the surface that must stay in sync and creates import ambiguity (`import { foo } from '../public/engine'` vs `from '../engine/foo'`).

**Recommendation:** Keep the barrels for `typedoc --out docs/api:13` but add a lint rule `scripts/check-architecture.ts:1` that forbids importing from `public/` *inside* `src/farmbench/**` (public is for external consumers). Today the check exists but its coverage of `public/` imports is unclear — extend it.

```ts
// BEFORE — engine code sometimes reaches into public
import { something } from '../public/engine.ts';

// AFTER — forbid; always import the real file
import { something } from './finance.ts';
// public/* is only imported by src/farmbench/index.ts and scripts/
```

### 2.2 Engine vs runner vs validity seam is clean — keep it

`engine/tick.ts:1` owning ordering, `runner/dispatcher.ts:1` owning tool dispatch, `validity/*` owning gates is a good split. The only leak is `engine/spatial/parallel/rollup-cache.ts:159` leaking into `runner/dispatcher.ts:35` — fix via injection (see `code_smells.md:2`).

### 2.3 Tool registry is well-factored — minor fix

`tools/registry.ts:68` `orderedTools` spread is explicit; domain files under `tools/registry/*.ts` are small and focused. The wart is `tools/registry-types.ts:1` `OrderedToolDefinition` with `order: number` as a manual sequencing knob — brittle if two tools pick the same order.

**Recommendation:** Replace numeric `order` with phase-group + lexical tie-break, or assert uniqueness at build:

```ts
// registry.ts:211 — already sorts, but does not check for duplicate orders
const seenOrders = new Set<number>();
for (const { order } of sorted) {
  if (seenOrders.has(order)) throw new Error(`duplicate tool order ${order}`);
  seenOrders.add(order);
}
```

Alternatively derive `order` from phase + name at build time so no manual number exists.

---

## 3. Separation of Concerns

### 3.1 Observation building conflates agent view vs telemetry (Medium)

`engine/observe.ts:289` `buildObservation` constructs the agent-visible view, but also bakes in `finance.navCents` via `terminalNavCents` and `postings` filtering that belongs to `engine/financial-report.ts`. `providers/session.ts:349` then re-caches the observation body behind a `WeakMap` keyed by `session.run.state` identity plus a string-joined version key — mixing concerns and creating a second cache.

**Recommendation:**

```ts
// BEFORE — providers/session.ts:391
let cache = OBSERVATION_BODY_CACHE.get(session.run.state);
if (cache === undefined) { cache = new Map(); OBSERVATION_BODY_CACHE.set(session.run.state, cache); }
const body = cache?.get(observationCacheKey) ?? JSON.stringify(displayAreaFields(view, perturbation));

// AFTER — move caching into engine/observe.ts with a per-state LRU
// engine/observe.ts
const OBSERVATION_CACHE = new WeakMap<FarmState, Map<string, string>>(); // LRU with max 8 entries
export function cachedObservationBody(state: FarmState, observability: string, perturbation: string): string {}

// providers/session.ts — then just calls engine, no private cache
const body = cachedObservationBody(session.run.state, observability, perturbation)
  ?? JSON.stringify(displayAreaFields(buildObservation(session.run.state, opts), perturbation));
```

This centralizes the invariant (observation is pure of state+opts) and makes eviction testable.

### 3.2 Persistence should not know posting semantics (Medium)

`persistence/run-store.ts:1218` `postings.length < watermark ? 0 : watermark` re-implements “has ledger shrunk due to rollback” logic that belongs to `engine/ledger.ts`. The store should expose `watermark()` and let `engine` decide, or the engine should expose `isRollback(newLen, watermark)`.

```ts
// BEFORE — run-store.ts:1220
const postingStart = state.ledger.postings.length < watermarks.postingCount ? 0 : watermarks.postingCount;

// AFTER — engine/ledger.ts
export function ledgerRescanNeeded(currentLen: number, watermark: number): boolean {
  return currentLen < watermark;
}
// run-store.ts
import { ledgerRescanNeeded } from '../engine/ledger.ts';
const postingStart = ledgerRescanNeeded(state.ledger.postings.length, watermarks.postingCount) ? 0 : watermarks.postingCount;
```

### 3.3 CLI is thin and correct — preserve

`cli.ts:1` and `cli/commands/*.ts` correctly delegate to `ops-surface.ts` and `public/*`. No heavy logic in CLI. Keep it.

---

## 4. Clean Code Structure

### 4.1 Naming & casing — good, with small drift (Low)

* Types are `PascalCase`, functions `camelCase`, constants `SCREAMING_SNAKE` — consistent.
* Files are `kebab-case` — consistent.
* Drift: `labour` vs `labor` (`catalog/labour.ts` vs `engine/labor.ts`), `fertilise` vs `fertilize`. Pick one canonical spelling and alias the other.

### 4.2 Comments — voluminous but valuable, with boilerplate cost (Low)

Every module starts with `/** Purpose: ... Owner: ... Sync: keep X consistent */` — excellent for audit, expensive to keep true. Example: `engine/tick.ts:1` `Sync: keep CANONICAL_SYSTEM_ORDER, standardSystemNames...` is useful but unverified. Add a `validity/methodology.ts` or `scripts/methodology-check.ts` assertion that actually checks the sync claim, rather than relying on prose.

### 4.3 Error types — see `error_handling.md` (cross-ref)

`core/errors.ts:8` documents throw-kind convention (`TypeError` for shape, `RangeError` for domain, `FarmBenchError` for domain rejection, `HarnessError` for internal). This is good practice; adherence is uneven (see `error_handling.md:1`).

### 4.4 No `any` sprawl — good

`default.bash:791` `any|unknown` hits include many legitimate `unknown` args checks (`tool-validation.ts:1`, `providers/session.ts:590` parsing). No blanket `any`. Keep banning `any` via `biome.json:1` lint.

### 4.5 `structuredClone` for deep isolation — correct

`engine/facade.ts:187` `structuredClone(options.state)` for `restoreRun` is the right primitive for deep isolation of `FarmState`. The subsequent `migrateLegacySoilState` map over `cloned.fields` is careful to preserve clone integrity.

---

## 5. Actionable Checklist

- [ ] Add arch-gate rule: no `src/**/public/**` imports from within `src/farmbench/**` (`scripts/check-architecture.ts:1`).
- [ ] Assert unique `order` in `tools/registry.ts:68` or derive it.
- [ ] Move observation caching from `providers/session.ts:275` into `engine/observe.ts` with LRU limit.
- [ ] Extract `ledgerRescanNeeded` / `eventRescanNeeded` from `persistence/run-store.ts:1218` into `engine/ledger.ts` / `engine/events.ts`.
- [ ] Centralize `hashState` / `hashPolicy` in `core/canonical.ts`.
- [ ] Add `scripts/methodology-check.ts` assertions for every `Sync:` prose claim.
- [ ] Fix `labour`/`labor` drift via alias map.

---

## 6. Before → After Highlights

### 6.1 Observation cache — centralize and bound

```ts
// BEFORE — providers/session.ts:275 (global, unbounded per state, string-keyed)
const OBSERVATION_BODY_CACHE = new WeakMap<object, Map<string, string>>();
const observationCacheKey = [observability, perturbation, options.transcript?.length ?? -1, session.transcript.length].join(':');
cache?.get(observationCacheKey) ?? JSON.stringify(displayAreaFields(view, perturbation));

// AFTER — engine/observe.ts (LRU, bounded, tested)
const OBS_CACHE = new WeakMap<FarmState, LRUCache<string, string>>(); // max 8
export function getCachedObservationBody(state: FarmState, key: string, build: () => string): string {
  let lru = OBS_CACHE.get(state);
  if (lru === undefined) { lru = new LRUCache(8); OBS_CACHE.set(state, lru); }
  const hit = lru.get(key);
  if (hit !== undefined) return hit;
  const body = build();
  lru.set(key, body);
  return body;
}
```

### 6.2 Registry order uniqueness

```ts
// BEFORE — tools/registry.ts:211
const sorted = [...orderedTools].sort((left, right) => left.order - right.order);

// AFTER — registry.ts:211
const sorted = [...orderedTools].sort((a, b) => a.order - b.order);
const orders = new Map<number, string>();
for (const { tool, order } of sorted) {
  const prev = orders.get(order);
  if (prev !== undefined) throw new Error(`duplicate tool order ${order}: ${prev} vs ${tool.name}`);
  orders.set(order, tool.name);
}
```

### 6.3 Ledger rescan — move logic to domain

```ts
// BEFORE — persistence/run-store.ts:1220
const postingStart = state.ledger.postings.length < watermarks.postingCount ? 0 : watermarks.postingCount;

// AFTER — engine/ledger.ts + run-store.ts
// ledger.ts
export function needsFullRescan(current: number, watermark: number): boolean { return current < watermark; }
// run-store.ts
const postingStart = needsFullRescan(state.ledger.postings.length, watermarks.postingCount) ? 0 : watermarks.postingCount;
```


---

# v5.1 Addendum — Standards, Gates, and Portability

## 7. Quality gates are partially red or load-bearing

**Severity: High (process)**

* `scripts/check-file-length.ts:13` caps files at 1500 lines, yet `persistence/run-store.ts` is 1546 and `runner/results.ts` is 1510. `package.json:15` runs this gate in `check`.
* `scripts/check-function-length.ts:5` caps functions at 800 lines but allowlists several far above it (`:7`–`:20`), including a 1150-line function. The exception list is the real architecture of the tool layer.
* Gaps in the aggregate check: `security`, `methodology:check`, `api:check`, and `release-check` are separate scripts (`package.json:34`, `:38`, `:41`, `:37`) and are not part of `check`.

**Recommendation:** treat `check` as the single trustworthy gate. Split oversized files, replace function exceptions with dispatch tables, and either include the release/security/methodology checks or document a `check:release` aggregate that runs them. Do not add CI workflows (per constraints).

## 8. Architecture gate scope is narrow

**Severity: Medium**

`scripts/check-architecture.ts:1`–`:34` only scans `engine/**` for forbidden imports of `tools|providers|runner|observe|persistence` and `node:`/`bun:`. It does not enforce:

* core → catalog → engine layering;
* persistence staying below engine (only engine's imports are checked, not persistence→engine back-edges);
* internal code not importing `src/farmbench/public/**` (today only barrels do, but nothing prevents drift);
* provider/season not reaching into engine internals that bypass `facade`.

**Recommendation:** extend the gate to a small allowed-import matrix per directory, with a generated allowlist for intentional exceptions. Keep it fast (text scan only).

```ts
// scripts/check-architecture.ts — sketch
const LAYERS = {
  core: [],
  catalog: ['core'],
  engine: ['core', 'catalog'],
  tools: ['core', 'engine', 'catalog'],
  runner: ['core', 'engine', 'tools', 'catalog', 'providers'],
  providers: ['core', 'engine', 'catalog'],
  season: ['core', 'engine', 'runner', 'providers', 'persistence', 'validity'],
  persistence: ['core', 'catalog', 'engine'],
  validity: ['core', 'engine', 'runner', 'persistence', 'catalog'],
};
```

## 9. Compile-time immutability is not enforced at runtime

**Severity: Medium**

`FarmState` fields are `readonly` and the engine treats state as immutable (cache keys rely on object identity, e.g. `engine/facade.ts:278` and `runner/dispatcher.ts:785`). Nothing prevents a handler from mutating a nested array or object, which would silently produce stale snapshots/hashes.

**Recommendation:** add a development-only deep-freeze or mutation guard around state creation in tests and `FARMBENCH_STRICT_IMMUTABILITY=1` runs. Keep production paths allocation-free.

```ts
// engine/facade.ts (dev-only)
if (process.env.FARMBENCH_STRICT_IMMUTABILITY === '1') deepFreeze(state);
```

## 10. Runtime portability is Bun-first by design

**Severity: Medium (ecosystem)**

The runtime depends on `bun:sqlite`, `Bun.Glob`, `Bun.JSONC`, Bun's test runner, and `bun.lock`. That is a legitimate choice and keeps the code small, but it limits adoption and makes library consumers depend on Bun.

**Recommendation:** document the Bun-first constraint prominently in the README/API docs, and isolate Bun-specific calls behind a few adapter modules (`persistence/sqlite-adapter.ts`, `scripts/glob-adapter.ts`). Do not rewrite to Node unless there is a consumer requirement.

## 11. Strictness settings have easy wins left

**Severity: Low**

`tsconfig.json` enables the important strict flags, but not `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, or `noPropertyAccessFromIndexSignature`. Biome covers some unused checks, but return-path and index-signature strictness would catch real mistakes in the large switch/if trees.

**Recommendation:** enable `noImplicitReturns` and `noPropertyAccessFromIndexSignature` first (low churn), then `noUnusedParameters` after the dispatch-table refactors land.

## 12. Comments are excellent but not machine-verified

**Severity: Low**

Headers state `Sync: keep X consistent`, but only a few are checked (`scripts/methodology-check.ts` covers methodology claims, not every header). Prose invariants drift silently.

**Recommendation:** where a comment names a constant or table, add a tiny test or methodology-check assertion that imports both and compares. Keep the prose.

## 13. `public/` barrels are disciplined today but unguarded

**Severity: Low**

Internal imports of `public/**` are limited to `index.ts`, `ops-surface.ts`, and `public-engine.ts`, which is correct. Nothing enforces it.

**Recommendation:** add the arch rule from §8 so the discipline cannot erode.
