# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`seed 1`) dispatcher probes and the committed seed-1 reference
artifacts.

## Evidence classes

- `source-verified` — symbols, files and live-caller chains read in the current tree.
- `runtime-probed` — probes run 2026-12-29 through the public tool surface
  (`createRun` → `createSession` → `invokeTool`); probe scripts live in
  `/tmp/catprobe/` and are summarised below. Probe command: `bun /tmp/catprobe/<probe>.ts`.
- `committed-reference` — `docs/reference/scripted-year-baseline.json`,
  `docs/reference/consequence-wheat-730d-baseline.json`.
- `lat.md` — design-intent citations (`lat.md/state-seams.md#Catalog references`,
  `lat.md/catalog-domains.md#Registers and realism data`, `lat.md/state-model.md`,
  `lat.md/catalog-loaders.md`, `README.md`).

Environment: `bun 1.5.0` (package declares `bun@1.3.14`).

## Limitations

- **No live 365-day dispatcher year was run.** A simulated day costs roughly
  10 s+ in this environment, so a 365-day season is impractical. Year-scale
  evidence is the committed seed-1 artifacts plus the source-verified hash pin;
  the live probes are short-horizon (2–4 simulated days, 11 `end_phase` calls
  plus 3 `end_day` calls).
- The between-session catalog edit is simulated by deep-cloning the loaded
  bundle, editing register values, and recomputing `hashCatalogBundle` (the
  loaded bundle is deep-frozen, so in-place edits throw). The catalog JSON files
  on disk were not modified.
- `src/`, tests, catalogs, config and `lat.md/` were not modified; the report
  folder's `prior/` and `probes/` (absent) were not touched. No probe was written
  as a repo file.

## Anchor and live-caller check

| Anchor | File | Exported | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences` | yes | yes | `dispatcher.ts:424`, `dispatcher.ts:1665`, `facade.ts:222,272,282,306,349,387` |
| `src/farmbench/engine/state/catalog-reference.ts#sharedCatalogReferences` | yes | yes | `assertNoCatalogReferences` (in-file) + tests |
| `src/farmbench/engine/state/catalog-reference.ts#collectObjectReferences` | yes | yes | `catalogGraph` (in-file) |
| `src/farmbench/engine/state/catalog-reference.ts#detachCatalogReferences` | yes | yes | `facade.ts:343`; `registry-livestock-sales.ts:2443`; `registry-livestock-husbandry.ts:648` |
| `src/farmbench/catalog/loader.ts#hashCatalogBundle` | yes | yes | `loader.ts:236`, `loader.ts:505`, `runner/difficulty.ts:187`; public `public/catalog.ts:72` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `runner/play.ts:176`, `runner/delegation.ts:123`, `validity/performance.ts:188`; registry observe tool |
| `src/farmbench/engine/facade.ts#restoreRun` | yes | yes | **no src caller** (tests / public export only) → F-2 |
| `src/farmbench/tools/input-schema-fallbacks.*` | yes | — | `registry.ts:19`, `registry-types.ts:8`, `schema-extras.ts:10`, `runner/tool-validation.ts:13`, `dispatcher.ts:59` |

`lat.md` references read and resolved: `state-seams.md#Catalog references`,
`catalog-domains.md#Registers and realism data`, `state-model.md`,
`catalog-loaders.md`, `README.md`.

## Probe log

### probe1 — catalog hash, opening state, observation, short season, serialization

```
bun /tmp/catprobe/probe1.ts   (seed 1, 19.4 s)
{
  "hashA": "052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822",
  "hashB": "052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822",
  "hashStableAcrossReload": true,
  "hashRecomputedEquals": true,
  "openingSharedRefs": 0,
  "openingGuard": "pass",
  "runCatalogHashMatchesBundle": true,
  "observationOk": true,
  "observationMentionsCatalogIds": true,
  "observationBytes": 100623,
  "buyLivestockCode": "OK",
  "sharedRefsAfterBuy": 0,
  "phasesRun": 4,
  "phaseFailures": 1,
  "dayAfter": 2,
  "stateChanged": true,
  "sharedRefsAfterPhases": 0,
  "serializedBytes": 54577,
  "stateHashSurvivesJsonRoundTrip": true,
  "guardAfterJsonRoundTrip": "pass",
  "jsonContainsEmbeddedCropRow": false,
  "stringCropIdValuesInState": 1,
  "cropIdCount": 17
}
```

The single `phaseFailures: 1` is the reflection-phase gate
(`PHASE_NOT_ALLOWED {phase: "reflection"}`) after the day-2 morning advance;
probe2 showed `end_phase` succeeds for 3 phases then requires `end_day`.

### probe5 — guard rejection and freeze behaviour

```
bun /tmp/catprobe/probe5.ts   (seed 1, 25.3 s)
catalogObjectFrozen: true, catalogCropsFrozen: true, catalogCropRowFrozen: true
endPhaseCalls: 11, endDayCalls: 3, day: 4, phase: "evening"
sharedRefsBeforeEdit: 0
guardIdentityContamination: "TypeError: farm state embeds 22 catalog object reference(s)"
guardShallowCopyContamination: "TypeError: farm state embeds 22 catalog object reference(s)"
guardAfterDetach: "no throw"
sharedRefsInObservation: 0, observationIncludesStoredCropIds: true
```

### probe4 — in-place catalog edit attempt

`TypeError: Attempted to assign to readonly property` — the loaded bundle is
deep-frozen (`freezeCatalogBundle`, `loader.ts:197-213`).

### probe6 — between-session catalog edit

```
bun /tmp/catprobe/probe6.ts   (seed 1, 26.1 s)
edit: crops.crops[0] (alfalfa) base_price.amount_cents 15000 -> 20000,
      markets.channels[1].price_premium_pct 2 -> 32
originalHash: 052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822
editedHash:   dd428f57a96be29d18a87a64ee05b23ad39bbb621474aa95400a5498b4d9d083
hashChangedByEdit: true
stateUnchangedAfterEdit: true
sharedRefsAgainstEditedCatalog: 0
restoreWithEditedCatalog: "rejected: TypeError: run snapshot catalog hash does not match loaded catalog"
restoreWithPristineCatalog: { sameStateHash: true, sharedRefs: 0 }
guardAfterReload: "TypeError: farm state embeds 22 catalog object reference(s)"
```

### probe7 — resume shape (`createSession`) pin

```
bun /tmp/catprobe/probe7.ts   (seed 1, 2.6 s)
resumeWithEditedCatalog: "rejected: TypeError: run catalog hash 052868c4… does not match loaded catalog dd428f57…: replay/resume requires the catalog the run was created with"
resumeWithPristineCatalog: "accepted"
observationFieldSample: { "id": "F-001", "acres": 40, "evidenceStatus": "untracked", ... }
```

### probe8 — observation ids vs definition rows

```
bun /tmp/catprobe/probe8.ts   (seed 1, 2.7 s)
snippet: {"lotId":"L-001","cropId":"diesel","quantity":1000,"unit":"L",...}
has cropId count: 3
has catalog definition keys (gdd / base_price / to_maturity_c_days): false
```

### Probe source shape

All probes import from `src/farmbench/...` with `.ts` paths and use
`createRun({ seed: '1' })`, `createSession`, `invokeTool`, plus the pure helpers
`assertNoCatalogReferences`, `sharedCatalogReferences`, `detachCatalogReferences`,
`hashCatalogBundle`, `clearCatalogCache`, `restoreRun`, `stateHash`.
`invokeTool(session, 'end_phase')` is called in a loop; when it returns
`PHASE_NOT_ALLOWED` with `data.phase === 'reflection'` the probe calls
`invokeTool(session, 'end_day')` and continues.

## Test suite check

```
bun test tests/unit/runner/commit-catalog-guard.test.ts \
  tests/unit/engine/catalog-reference-detach-durability.test.ts \
  tests/unit/livestock-purchase-catalog-detach.test.ts \
  tests/unit/livestock-breed-catalog-detach.test.ts \
  tests/property/engine/state-canonical.test.ts
→ 22 pass, 0 fail, 133 expect() calls (14.1 s)
```

## Anchor summary

- Anchors checked: 8
- Zero-caller anchors: 1 (`restoreRun` → F-2)
- Unexported anchors: 0
- lat.md references unresolved: 0

## Post-implementation verification (2026-12-31)

Changes affect `scripts/` (reference artifact), `src/farmbench` (invariants,
snapshot guard, tool codes, CLI replay), `src/_elysia` (API boundary), and
`lat.md/catalog.md`. Only targeted checks were run.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/catalog-pin-and-snapshot-guards.test.ts` | **7 pass / 0 fail** (new F-1/F-3/F-4/F-5 regression tests) |
| `bun test tests/unit/runner/commit-catalog-guard.test.ts tests/unit/engine/catalog-reference-detach-durability.test.ts` | **16 pass / 0 fail** |
| `bun test tests/unit/livestock-purchase-catalog-detach.test.ts tests/unit/livestock-breed-catalog-detach.test.ts` | **2 pass / 0 fail** |
| `bun test tests/unit/tools/boundary.test.ts tests/unit/validity/reference-prose.test.ts` | 26 pass / **1 pre-existing fail** — `every literal handler code is registered in the taxonomy` lists 16 unrelated codes (`TRAFFIC_OVERRIDE_NOT_EQUIPPED`, `LOT_BLOCKED`, …) not touched here; `CATALOG_PIN_MISMATCH` is registered and absent from the list. The reference-prose file is 8 pass / 0 fail. |
| `bunx biome check --write <touched files>` | 0 errors; remaining 3 warnings are pre-existing (shadowed identifiers in untouched code paths) |
| `bun /tmp/catprobe/probe-fixed.ts` | `observationOk: true`, `sharedRefsOpening: []`, `guardPass: true`; edited catalog hash changes; `createSession` refuses with `run catalog hash … does not match loaded catalog …`; `classifiedCode: CATALOG_PIN_MISMATCH`, `codeKnown: true` |
| `lat check` | ran; `lat.md/catalog.md` change adds no error (pre-existing 263-error baseline across unrelated files) |
| `bun scripts/check-reference-year.ts --help` | **blocked by pre-existing TDZ error** (`lifecycle-drivers-environmental.ts` → `animal-enterprises.ts`: `Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization`), unrelated to these edits (direct `import scripted.ts` succeeds); the reference-year checker could not be executed here. |

### Test names (regression coverage)

`tests/unit/engine/catalog-pin-and-snapshot-guards.test.ts`:

- `F-4: invariants resolve grain handling from the pinned catalog` — static
  fallback rejects a dry lot with a live wet clock; a pinned grain-handling
  context replaces the static lookup (relaxed ceiling passes, stricter ceiling
  rejects).
- `F-3: writeSnapshotImpl guards embedded catalog references` — `store.writeSnapshot`
  with an embedded catalog object throws `catalog object reference`; clean
  writes succeed when a catalog is supplied.
- `F-5: catalog pin mismatch gets a structured tool code` — restore/resume
  TypeErrors classify as `CATALOG_PIN_MISMATCH` (`harness: false`), unrelated
  TypeErrors stay `HARNESS_ERROR`, `isKnownToolCode('CATALOG_PIN_MISMATCH')`.
- `F-1: the year artifact binds a catalog hash when present` — absent hash
  accepted for the legacy artifact; match passes; mismatch reports
  `reference drift: catalog hash …`; malformed value reported; the schema
  accepts 64 chars and rejects 63.

### Environment note

The full-year reference regeneration (`bun run reference:year`) was not run, per
the constrained-compute instructions. The committed
`docs/reference/scripted-year-baseline.json` therefore still predates
`catalogHash`; the schema/checker accept its absence and enforce the field once
regenerated.
