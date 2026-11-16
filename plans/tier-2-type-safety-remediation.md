# TypeScript / JavaScript Best-Practices Audit (project-wide)

**Status:** implemented. All findings below were addressed; see "Implementation outcome" at the end. `lat.md/` is updated only for implemented state.

**Scope:** all of `src/` (engine, tools, runner, providers, season, persistence, catalog, cli, core), with `tests/` and `scripts/` where they interact with the findings. This supersedes the earlier Tier 2 remediation doc: that work is **implemented** (closed `ToolResultCode` union, discriminated `ToolEnvelope`, `errorMessage()` extraction, sealed-record assertion point, four strict flags on) and verified by `tsc`, `biome`, golden hashes, and the full suite. What follows is everything *else* the codebase still leaves on the table.

**Method (all evidence re-checked, nothing taken on trust):**
- Direct reads of every cited site; `tsc --noEmit` (TS 6.0.3) as ground truth.
- Import-graph script (relative-spec resolution + Tarjan SCC over 818 tracked TS files): 0 extensionless imports; cycle inventory cross-checked against an edge-kind (value vs `import type`) analysis.
- Throwaway compiler script using the repo's own `tsc` program: 0 floating-promise statements in `src` **and** `tests`.
- Biome 2.6.4 per-rule trials via `--only=<rule>` on all 928 files (exact diagnostic counts below).
- Targeted scans: `Bun.*`, `console.*`, `export default`, bare builtins, `process.env`, TODO markers, wall-clock/random APIs, `.then(`, SQL keywords, `hasOwnProperty`, `satisfies`, JSON.parse inventory, `||`-default review.

---

## Already exemplary — do not spend effort here

- Zero `any`, `as any`, `@ts-ignore`, `@ts-nocheck`, biome suppressions, non-null assertions (`noNonNullAssertion` already enforced via recommended preset; trial count 0).
- Zero `export default`; zero extensionless/directory imports; zero bare builtins (all `node:`-prefixed); zero `import x = require`.
- Zero floating promises (compiler-verified, including tests).
- Zero `TODO/FIXME/XXX/HACK` in `src`; 3 intentional `@deprecated` markers only.
- Zero `Math.random` in simulation paths; zero `Date.now` in engine tick/state; `performance.now` only for benches/latency telemetry.
- No raw `fetch` anywhere: all provider I/O goes through SDK facades wrapped in `withProviderTimeout` (AbortSignal + timeout + bounded retries).
- All SQL values bound (`?` placeholders); no interpolated values; `ORDER BY` uses a closed union.
- Zero direct `hasOwnProperty` calls; 33 safe `Object.hasOwn` uses.
- Determinism seams everywhere they matter: injectable `now`/`generatedAt`, explicit `random` seed mode, seeded RNG streams, golden hashes unchanged by recent refactors.

---

## HIGH severity

### H1 — Seven runtime import cycles in `src`

ESM cycles execute but make initialization order fragile: with circular imports, a module can observe its importer's bindings in a partially-initialized (TDZ) state. Bundlers, test sharding, and future refactors all become order-dependent. The graph has **7 runtime SCCs** (value edges confirmed by reading each endpoint; type-only cycles excluded as harmless):

| ID | Cycle | Break it by |
|---|---|---|
| R1 | `engine/lease-engine.ts` ↔ `engine/leases.ts` (value calls both ways: `lease-engine.ts:5`, `leases.ts:2-5`) | Extract shared math (`leaseInstallments`, `cropShareSettlement`, `leaseRenewsAutomatically`, `landlordStandingDelta`) into `engine/lease-math.ts` with no engine imports |
| R2 | `engine/crop-completion.ts` ↔ `engine/crop-operations.ts` (`crop-operations.ts:1047-1054` is a value re-export) | Remove the re-export; define shared completion helpers in one direction only |
| R3 | `engine/livestock.ts` ↔ `engine/livestock-tick.ts` (`livestock.ts:7-10` imports `advanceHerdForTick`; `livestock-tick.ts:35` imports `HERD_HOUSING_CAPS, updateLivestock`) | Move the constant to `livestock-cohorts.ts` (or constants module); let the tick orchestrator own the tick, `livestock.ts` own primitives |
| R4 | `tools/registry/info-economy.ts` ↔ `tools/registry/info-events.ts` (`:67` vs `:13-19`, all values) | Extract `withInfo/readInfo/payCash`/owner-hours helpers into `info-common.ts` |
| R5 | `engine/crop-interventions.ts` ↔ `task-assignments.ts` ↔ `labour-management.ts` ↔ `spray-ticket-terms.ts` (4-node; values: `sprayGuardCoverFactor`, `onboardingRampDays`, `sprayTicketAuditLift`, `applySprayDriftComplaints`, `scoreTaskInstruction`) | Extract scoring/guard helpers into a leaf `task-scoring.ts` plus `labour-constants.ts` with no back-edges |
| R6 | `engine/compliance.ts` → `operational-rule-helpers.ts` → `waste-system.ts` → `effects.ts` → `state/invariants.ts` → `compliance.ts` (5-node; closed by `state/invariants.ts:15-16` importing fee constants from `compliance.ts`) | Move the two fee constants to `engine/compliance-constants.ts`, or drop the value re-export out of `operational-rule-helpers.ts` |
| R7 | `tools/registry-work-orders.ts` ↔ 4 split files (`-lime/-planting/-terminate/-harvest`) via hub imports + leaf re-exports (`registry-work-orders.ts:47,1242-1247`) | Extract `createOperationCommand`/`maybeActivateCropWorkOrder` core into `registry-work-order-core.ts`; hub keeps only re-exports |

**Steps:** (1) add `scripts/check-import-cycles.ts` (Tarjan over value edges only, `import type` erased) and wire into `check`; (2) break R1–R7 one per commit in the order above; (3) keep type-only cycles as-is (documented, erased at emit).
**Effort:** M. **Risk if skipped:** latent TDZ-ordering bugs that surface only under refactors or parallel test loading.

### H2 — `group.head || 1` silently resurrects empty livestock groups

`src/farmbench/engine/livestock.ts:75`: `const head = group.head || 1;`

`head: number` can legitimately be `0` (an empty group), and `updateLivestock()` at `:143` explicitly allows `head: 0` (`head < 0` throws; `0` passes). `0 || 1 → 1` then inflates `productUnits = floor(1*2.5) = 2`, manure, and feed/water math for a group that has no animals.

**Steps:** replace with `group.head ?? 1`, and add an explicit early path for `head <= 0` (return the group with zeroed production) or throw. Add a unit test with a zero-head group asserting zero production.
**Effort:** S.

---

## MEDIUM severity

### M1 — Zone-commit `default:` silently no-ops unknown operations

`src/farmbench/engine/crop-zone-commit.ts:465` and `src/farmbench/engine/scheduler/zone-commit.ts:174`: both end with `default: return state;`. A future `operation` value (e.g. `irrigate`) added to the type but not to these switches would silently skip per-zone application while the whole-field path applies it — a divergence with no error, exactly the class this project otherwise fails loudly on.

**Steps:** replace both defaults with `throw new RangeError(\`unsupported zone operation: ${order.operation}\`)`, or introduce an `assertNever` helper in `core/errors.ts` and use it. Add a test passing an unknown operation and asserting the throw.
**Effort:** S.

### M2 — `console.warn` inside the engine tick path

`src/farmbench/engine/scheduler/work-orders.ts:594-596` (`noteMaskFallback`) performs global I/O from scheduler code — uninjectable, unfilterable, and it forces tests to spy on `console.warn`. It is the only `console.*` in `engine/`; every other file routes through return values or the injected logger.

**Steps:** return the note as data (e.g. `{ note: { code, orderId, reason } }` on the result) or accept an `onNote`/logger parameter defaulting to no-op; update the test to assert the returned note instead of the spy. Keep `WORK_ORDER_MASK_FALLBACK_NOTE` exported for compatibility.
**Effort:** S.

### M3 — Four unguarded `JSON.parse` sites on operator-tamperable input

All other `JSON.parse` in `src` is guarded (canonical table: `persisted-json.ts:65`, `run-store.ts`, `results.ts:1373`, `season/progress.ts:82`, CLI parsers, provider prompt parsing). Four are not:

- `cli/commands/timeline.ts:25` and `cli/commands/replay.ts:90`: `.map(e => JSON.parse(e.payload))` over DB rows — one corrupt row aborts the whole command with a raw `SyntaxError`.
- `season/manifests.ts:159`: exclusive-write race loser reads the existing file unwrapped — a corrupt file yields `SyntaxError` instead of the intended already-exists error.
- `season/human-baseline.ts:451`: corrupt `records.json` yields a context-free `SyntaxError` (contrast `readRunResultFile`, which appends the path).

**Steps:** route all four through the existing `decodeJsonArtifact(payload, label)` wrapper (as `persisted-json`/`run-manifest` already do), which adds path context and typed errors.
**Effort:** S.

### M4 — Unvalidated casts on persisted/DB data at trust boundaries

Same class as the already-fixed sealed-record casts, in persistence/CLI code that reads SQLite rows and JSON files:

- `persistence/run-store.ts:357`: `row.status as RunMeta['status']` — no membership check; corrupt/legacy status flows into `readRun` unchecked. Add an `isRunStatus()` guard throwing `PersistedDataError`.
- `persistence/run-store.ts:1095`: `row.phase as FarmState['clock']['phase']` — null-checked but never checked against the four phases. Same fix (cf. `persisted-json.ts:119-130`).
- `persistence/run-manifest.ts:65`: `decodeJsonArtifact(...) as RunManifest` — syntax guarded, shape not; malformed `rulesetId`/`difficulty` types bypass `provenanceMatches` silently. Add `isRecord` + per-field checks or a TypeBox schema.
- `cli/commands/timeline.ts:42`: `raw as TranscriptTimelineEntry[]` guarded only by `Array.isArray(raw)`; malformed elements break `buildFullReplayTimeline` downstream. Add an element guard and reuse the existing `transcriptWarning` fallback already present in that file.
- `engine/credit.ts:177`, `engine/finance.ts:417`: `requestedProduct as CreditProduct` with no membership check; unknown strings fall through to the default commercial path. Add `isCreditProduct()` returning `VALIDATION_ERROR`.

**Steps:** one guard helper per file following the `validateCatalogValue<T>` "single audited assertion point" pattern; tests feeding corrupt values asserting typed errors.
**Effort:** M.

### M5 — `phaseIdx` silently aliases typos to night

`src/farmbench/engine/livestock-cohorts.ts:110-120`: `phase: string` with `default: return 3`. A typo'd phase (`'Night'`, `'midnight'`) deterministically corrupts `tickOrdinal` and RNG draw keys. Contrast with the codebase norm of failing loudly on unknown variants.

**Steps:** add `case 'night': return 3;` and make `default` throw `RangeError`; or type the parameter as the `SessionPhase` union at the boundary. Test with an invalid phase string.
**Effort:** S.

### M6 — Dead export + no unused-export gate

`export function frostPocketRisk` (`engine/weather.ts:648`) has zero importers, zero barrel re-exports, zero test references — dead public API surface. Related gap: `check-orphan-modules.ts` keeps modules alive via barrels, so barrel-only/test-only exports (`core/rng.ts: choice/gamma/beta/poisson`, `core/money.ts: allocateMoney/formatCents`, `core/units.ts` conversions, `core/calendar.ts: runDayFromJanDayOfYear`) accumulate without any check asking "is this exported symbol used?".

**Steps:** delete `frostPocketRisk` (or add it to the public facet + a test if it is intended API); add `scripts/check-unused-exports.ts` (compiler-API reference scan with an allowlist for the intentional public/test contract) wired into `check`.
**Effort:** S (deletion) / M (gate).

### M7 — Biome: promote 6 rules, pin the formatter, leave the rest off deliberately

Measured trials on all 928 files (Biome 2.6.4). Recommended preset is green (all trialed recommended rules report 0). Proposed `biome.json` delta:

```json
"style": { "useImportType": "error", "noUselessElse": "error",
  "noUnusedTemplateLiteral": "error", "noParameterAssign": "error" },
"suspicious": { "noExplicitAny": "error",
  "useNumberToFixedDigitsArgument": "error", "noConsole": "warn", "noShadow": "warn" }
```

- `noUselessElse` (0 hits), `useNumberToFixedDigitsArgument` (0 hits): free; enable as `error` now.
- `noUnusedTemplateLiteral` (9 hits, e.g. `run-config.ts:60`, `check-security.ts:239`): fix the 9, then `error`.
- `noParameterAssign` (2 hits: `registry-livestock-sales.ts:216`, `registry/markets.ts:240`): fix the 2, then `error` — parameter mutation is a sim-state bug vector.
- `noConsole` (118 hits, 107 legitimate bench/script output), `noShadow` (179 hits): enable as `warn` (non-blocking) so new occurrences are visible without breaking the build.
- Deliberately **off**: `useTopLevelRegex` (248 hits, cold paths), `noNestedTernary` (246 hits, intentional terse style), `useAwait` (59 hits, mostly interface-conforming stubs), `noVoid` (62 hits, `void promise` is the intentional idiom), `useBlockStatements` (2,170 hits — repo omits braces for guards), `useSortedKeys` (11,689 hits; key order may be semantic), `noProcessEnv` (8 hits, all intentional centralized reads).
- **Do NOT enable nursery `noFloatingPromises`:** its 2 hits (`work-order-lifecycle-property.test.ts:276,376`) are false positives — `fc.assert` resolves to the sync `() => void` overload (verified in `fast-check.d.ts:1418`), but the rule flags the async overload. My compiler check (same overload resolution as `tsc`) reports 0 floating promises across `src` **and** `tests`. Instead, add `scripts/check-floating-promises.ts` implementing that precise check and wire it into `check`.

Also pin the silently load-bearing formatter defaults so Biome upgrades cannot reformat the repo: `indentWidth: 2`, `lineWidth: 80`, `lineEnding: "lf"`, `trailingCommas: "all"`, `arrowParentheses: "always"`, `bracketSpacing: true`, `quoteProperties: "as-needed"` (current pins `single`/`always` already diverge from defaults in 800+ files if removed).

**Effort:** S (13 trivial fixes + config).

### M8 — JSON import attribute inconsistency

`tools/input-schema-fallbacks.ts:7` uses `with { type: 'json' }`; `engine/soil-grading.ts:2` imports JSON without it. Under `verbatimModuleSyntax` + bundler resolution both work today, but the attribute documents the module type and future-proofs against import-attribute enforcement.

**Steps:** add `with { type: 'json' }` to `soil-grading.ts:2`.
**Effort:** S.

---

## LOW severity / informational

### L1 — `Math.abs(truth || 1)` scales zero-valued advice incorrectly

`engine/info-network.ts:304`: `truth` is validated finite, so `0` is legal, but `0 || 1 → 1` makes noise scale by `spread * 1` instead of `0`. Net effect: `value = 0 + noise*spread` instead of `0`. Small deterministic bias exactly at zero.

**Fix:** `Math.abs(truth ?? 1)` is still wrong for `0`; use `truth === 0 ? 1 : truth` with a comment, or allow the zero scale explicitly.
**Effort:** S.

### L2 — `Number(value)` can throw on exotic inputs

`tools/registry/finance-filings.ts:218`: `rawYields.map((value) => Number(value))` is followed by a finiteness check that catches `NaN` — but `Number(Symbol())` and throwing `valueOf` **throw** instead of returning `NaN`, escaping as a harness error rather than `VALIDATION_ERROR`. Same shape at `registry-work-orders.ts:791,810-811` (`String(...)` is Symbol-safe; plain objects become `'[object Object]'` cosmetically).

**Fix:** `typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN` per element.
**Effort:** S.

### L3 — `satisfies` opportunities (targeted, no mass migration)

`satisfies` is already used correctly in 6 places. Genuinely better candidates: `engine/run-config.ts:37-47` and `:129-155` (annotation widens `cellM: 10`-style literals to `number`; `satisfies` keeps literals for exhaustiveness while checking shape), `tool-codes.ts` tuples (append `satisfies readonly string[]`), `season/manifests.ts:37-46` (mirror `run-directory.ts:179-184`'s existing `satisfies` exemplar). ~95% of remaining `as` casts are `unknown → T` narrowings or brands where `satisfies` is inapplicable — do not migrate those.
**Effort:** S.

### L4 — Explicitly judged safe (no action)

- `livestock.ts:127` (`productUnits || 0`), `livestock-tick.ts:561` (dead-guard `|| 1` that never fires), ~52 intentional `stringArg(...) || '<default>'` (empty string is never a legitimate enum value), ~20 display fallbacks.
- `zone-observability.ts` indexed-access casts (required ergonomics under `noUncheckedIndexedAccess`).
- `tool-codes.ts:365`-style post-validation casts (`requireToolResultCode`), Ajv narrowing, branded-ID round-trips.
- Exhaustive no-`default` switches (`safety.ts`, `effects.ts`, `weather.ts`), fallback-`null` handlers that fail closed.
- Environment/CLI numerics (`settings.ts`, `cli/args.ts`, `season/cli.ts`, `run-config.ts`, `providers/types.ts`) — all regex + `isFinite`/`isSafeInteger` guarded.
- `Bun.file` catalog loading: fail-fast on shipped read-only data is intended; `transcript.json` CLI path already degrades to `transcriptWarning`.

---

## Verification appendix

| Check | Result |
|---|---|
| Import graph (818 files, Tarjan) | 0 extensionless imports; 0 directory imports; 0 `export default`; 0 side-effect imports; 28 `export *` all in top-level routers (facets use explicit lists) |
| Cycles | 7 runtime SCCs (table H1; value edges individually read); type-only cycles erased at emit — no action |
| Floating promises (repo `tsc` program, incl. tests) | 0 statements; Biome nursery rule's 2 hits are `fc.assert` overload false positives |
| `console.*` in `src` | 9 hits; 8 legitimate CLI/logger wiring; 1 engine finding (M2) |
| `process.env` in `src` | 4 hits, all centralized defaults (`settings.ts:85`, CLI entries) |
| TODO/FIXME/XXX/HACK in `src` | 0 |
| Wall-clock/random in sim paths | 0 in tick/state; isolated telemetry/temp/CLI uses only |
| SQL interpolation | 0 interpolated values (94 bound sites reviewed) |
| `hasOwnProperty` | 0 direct calls; 33 safe `Object.hasOwn` |
| JSON.parse inventory | ~26 guarded/own-bytes/fail-fast; 4 confirmed unguarded (M3) |
| `Number/parseInt/String` review | 1 confirmed throw-vector (L2); hex-digest parses, guarded numerics, `String(error)` idiom all safe |
| Biome trials | 6 promotions + formatter pins (M7); 7 rules deliberately off with rationale |
| `satisfies` | 6 correct uses; 4 targeted opportunities (L3) |
| `TickSystemContext.seed` (prior work) | optional `unknown` field resolved 24 TS4111 sites with 0 call-site changes |

## Prior work (Tier 2) — implemented and verified

Strict flags (`noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `noPropertyAccessFromIndexSignature`) are on with 0 errors; 3 dead declarations removed; 1,339 index-signature accesses migrated by compiler-API codemod; `errorMessage()` replaced 30 casts; sealed-record casts confined to one assertion point; `ToolResultCode` is a closed union validated at the dispatcher seam; `ToolEnvelope` is a discriminated union with guards and a regenerated API manifest.

## Implementation outcome

Every finding in this audit was implemented and verified.

| Finding | Implementation |
|---|---|
| H1 (7 runtime cycles) | Broke all seven with leaf modules (`lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `compliance-constants.ts`, `info-common.ts`) and by relocating the zoned-terminate builder into the hub and removing hub re-exports. Added `scripts/check-import-cycles.ts` to `check`; value-edge Tarjan now reports **0 cycles**. |
| H2 (`head || 1`) | `livestock.ts` now uses `?? 1`; regression test asserts a zero-head group produces zero output. |
| M1 (zone defaults) | Both zone-commit switches now throw `RangeError` on unknown operations. |
| M2 (engine `console.warn`) | `advanceWorkOrder` accepts an optional `onNote` callback; engine no longer writes to `console`; the test asserts the note via the callback. |
| M3 (unguarded JSON.parse) | Four sites now use `decodeJsonArtifact` with path context. |
| M4 (unvalidated casts) | Added `parseRunStatus`, `parsePersistedPhase`, `isRunManifest`, `isTranscriptTimelineEntry`, `isCreditProduct` and used them at every cited boundary. |
| M5 (`phaseIdx`) | Explicit `night` case; unknown phases throw `RangeError`. |
| M6 (dead export) | Removed `frostPocketRisk`; added `scripts/check-unused-exports.ts` with a 264-entry ratchet baseline, wired into `check`. |
| M7 (Biome) | Promoted `noUselessElse`, `noUnusedTemplateLiteral`, `noParameterAssign`, `useNumberToFixedDigitsArgument` to `error` after fixing 13 sites; `noConsole`/`noShadow` set to `warn`; formatter defaults pinned. Nursery `noFloatingPromises` rejected in favour of `scripts/check-floating-promises.ts` (compiler-based, 0 hits) wired into `check`. |
| M8 (JSON attribute) | `soil-grading.ts` import now uses `with { type: 'json' }`. |
| L1 (zero-noise scale) | `info-network.ts` uses an explicit `noiseScale` with documented zero handling. |
| L2 (`Number(Symbol)`) | `finance-filings.ts` converts only numbers/strings and maps other input to `NaN`, which the existing finiteness guard rejects. |
| L3 (`satisfies`) | `run-config.ts` spatial/fallback constants and `run-manifest.ts` now use `satisfies`; code tuples keep literals while checking `readonly string[]`. |

**Verification:** `types`, `lint`, `arch`, `orphans`, `unused-exports`, `floating-promises`, `cycles`, `catalog`, `realities:check`, `checklist:check`, `methodology:check`, `api:check`, `release-check`, and `golden` all pass. Full suite: 2,313 pass, 3 skip, 13 fail — the identical pre-existing failure set (stale `docs/reference`, lockfile drift, archive fixtures); two new regression tests pass. `file-size` and `security` remain red for pre-existing environment reasons (git dubious ownership; `package.json`/`bun.lock` dependency drift), both untouched by this work. `lat check` remains unavailable in this environment.
