# Findings and fixes - forged-raster and tool-ref farmer

Re-run against current source. Ranked by severity.
Counts: **C0 H0 M1 L3 I4**.

| Id | Severity | Evidence | One-line summary |
|---|---|---|---|
| M1 | Medium | source-verified + runtime-probed | `sprayDepositCell` is live in the default grid tick and feeds `qDay`, while `lat.md` says it is advisory-only with no live caller. |
| L1 | Low | runtime-probed | A persisted `NoticeState.enablingTool` accepted before registry install is never re-validated after reload. |
| L2 | Low | source-verified | `get_grid_status` reads process-global `lastGridTickStats()` instead of the session world, leaking another world's LOD/qDay diagnostics. |
| L3 | Low | source-verified | Zoned harvest settlement does not apply persisted grid `qDay`, while whole-field harvest and growing NAV do. |
| I1 | Info | source-verified | `authority-map.ts` cites `grid-tick.ts:712` for the spray call; the call is at `:1146`. |
| I2 | Info | source-verified | `enablingToolCoverageReport` defaults its predicate to always-true, so a caller that forgets it reports every hint resolved. |
| I3 | Info | runtime-probed | Before registry install, `validateRegisteredToolReference` accepts even an empty reference; after install it returns `EMPTY_REFERENCE`. |
| I4 | Info | source-verified | `resolveEnablingTool` is duplicated and `finalizeAlert` can validate the same `requires` string twice. |

---

## M1 - Spray kernel is live in the default tick, contrary to lat.md

**Evidence class:** source-verified + runtime-probed.

**Exact locations:**
- `src/farmbench/engine/spatial/grid-tick.ts:1146` (`sprayDepositCell` call
  inside `updateDirtyChunks`), `:1151-1155` (writes `layers.sprayDeposit` and
  `layers.damage01`), `:1156-1158` (`damage01` -> `physicalQuality`).
- `src/farmbench/engine/spatial/layers.ts:98-109` (`DEFAULT_ADVANCED_LAYERS`
  includes `sprayDeposit`, `damage01`).
- `src/farmbench/engine/spatial/kernels.ts:206-213` (`sprayDepositCell`).
- `src/farmbench/engine/spatial/grid-tick.ts:580-584` (zone-commit deposit
  added to the raster) and `src/farmbench/engine/crop-zone-commit.ts:1593-1603`
  (deposit queued in x-label units).
- `src/farmbench/validity/authority-map.ts:104-110` classifies it
  `advisory-with-caller` and `:161-169` lists it as verified live.

**Why it matters:** `lat.md/spatial-internals.md#Cell kernels` (line 15) says
"it is advisory-only - no live engine system calls it", and
`lat.md/spatial-realism.md#Grid truth` (line 23) says the default tick only
touches N/P/K, moisture and compaction. Both are false. Two full-label passes on
one cell reach ~2x label, and the kernel then debits damage every tick; the
default path has no damage decay. The physical channel has sensitivity 0.1, so
max damage (0.5) costs ~6.7% of `qDay`, which multiplies harvest yield and NAV.
`lat.md/crops.md` line 21 already states the truth.

**Exact fix:** pick one authority and make everything agree.
- If live is intended: edit `lat.md/spatial-internals.md` line 15 to say the
  kernel is used by the default grid tick, rename the reserved-kernel sentence
  to the module only, and correct `lat.md/spatial-realism.md` line 23's layer
  inventory (it also omits the `ph`, `organicMatterPct` and `gddAccum` writes at
  `grid-tick.ts:1032-1035` and `:1130-1133`). Consider adding damage recovery
  to the default path to match `advanceDamage`'s `damageDecay`.
- If advisory is intended: remove the `sprayDepositCell` call at
  `grid-tick.ts:1146` from the default branch (keep it under
  `enableReservedKernels`), and delete `sprayDeposit`/`damage01` from
  `DEFAULT_ADVANCED_LAYERS`.

**Regression scenario:**
- Positive: with the fix, `sprayDepositCell({rateVsLabel:2})` still returns
  `damage: 0.2`, and the reserved path still applies it.
- Negative: a default run with an over-1.5x cell deposit must either show a
  documented damage effect in `qDay` or no damage at all - the docs and the
  tick must agree on which.

---

## L1 - Persisted notice enabling-tool reference survives a reload

**Evidence class:** runtime-probed.

**Exact locations:**
- `src/farmbench/engine/observe-views.ts:5184-5199` (notice observation built
  with `noticeEnablingTool(notice)`).
- `src/farmbench/engine/observe-alerts.ts:4562-4581` (`noticeEnablingTool`
  resolves aliases only, no validation).
- `src/farmbench/persistence/persisted-json.ts:127`, `:173` (notices only need
  to be records).
- `src/farmbench/engine/enabling-tool-integrity.ts:152-165` (validator, which
  would reject the name after install).

**Why it matters:** The prompt's scenario is "construct state with an
UNKNOWN_TOOL reference before the registry names are installed". The validator
accepts it pre-install by design, and after the reload the observation path
never calls the validator - so the phantom hint is displayed to the agent. The
runtime probe shows `enablingTool: "not_a_tool"` in the rebuilt observation
while a direct validation of the same string returns `UNKNOWN_TOOL`. It is
display-only (the name is filtered out of the actionable tool slice in
`src/farmbench/providers/prompt.ts:321-370`), hence Low.

**Exact fix:** validate at the read boundary, e.g. in `observe-views.ts` around
`:5186`:

```ts
const resolved = noticeEnablingTool(notice).enablingTool;
const enabling = resolved === undefined
  ? undefined
  : validateRegisteredToolReference(resolved);
const enablingTool = enabling?.ok === true ? enabling.tool : undefined;
```

(Alternatively make `noticeEnablingTool` fail closed after install, but it is
also used for pure alias lookups such as `mappedNoticeTool`.)

**Regression scenario:**
- Positive: a notice with `enablingTool: "get_grid_status"` still displays the
  hint after reload.
- Negative: a notice with `enablingTool: "not_a_tool"` is dropped (or marked
  invalid) after reload, not echoed.

---

## L2 - Grid summary LOD/qDay diagnostics use the process-global stats

**Evidence class:** source-verified.

**Exact locations:** `src/farmbench/tools/registry/grid.ts:96` calls
`lastGridTickStats()` with no argument; `src/farmbench/engine/spatial/grid-tick.ts:329-333`
returns the module-global `lastStats` unless a world is passed, while
`:340-346` and `:1859-1860` maintain a per-world copy.

**Why it matters:** `lat.md/tool-plumbing.md#Live grid summary` says "All of
this is scoped to the session's `gridWorld`, so rasters never leak between
runs". The raster aggregates are scoped, but `lod.phase`, `cells`, `chunks`,
`dirtyBefore`, `dirtyClosed`, `fieldQDay`, `qDayByZone` and `tickChecksum` come
from whichever world ticked last in the process. In a multi-run process the
summary can show another run's diagnostics. It cannot change settlement, hence
Low.

**Exact fix:** `const stats = lastGridTickStats(context?.gridWorld).find(...)`
in `grid.ts:96`.

**Regression scenario:**
- Positive: two worlds with different `qDayByZone`; querying world A's summary
  returns A's values.
- Negative: querying world A after world B ticked must not return B's totals.

---

## L3 - Zoned harvest settlement does not apply persisted grid qDay

**Evidence class:** source-verified.

**Exact locations:**
- Whole-field path applies it: `src/farmbench/engine/crop-completion-harvest.ts:658-674`
  and `src/farmbench/engine/crop-completion.ts:1429-1445`.
- Growing NAV applies it per zone: `src/farmbench/engine/realism/zone-nav.ts:50-64`.
- Zoned harvest does not: `src/farmbench/engine/crop-zone-commit.ts:307-685`
  (`settleZonedHarvest`), `:616-632` (yield from `zoneHarvestYieldPerAcre`),
  and `src/farmbench/engine/crop-zones.ts:1189-1220` (the shared zone yield
  formula). A repo-wide grep for `gridQualityFactorFor` finds only
  `crop-completion.ts:1429`, `crop-completion-harvest.ts:658` and the
  display-only `observe-views.ts:3003` - none in the zoned harvest path.

**Why it matters:** On a zone-planted field the harvest lot is minted from the
zone stand without the closed grid quality, even though the same `qDay`/
`qDayByZone` values price the growing book and whole-field harvest. Damaged
cells therefore reduce NAV while growing but not realized yield at zoned
harvest. This is an under-application of engine truth, not a forged-summary
hole. Ranked Low because I could not find an explicit design statement that
the zoned path must apply it, but the asymmetry is real.

**Exact fix:** in `settleZonedHarvest`, apply
`gridQualityFactorFor(state, field.id, zone.id)` to the stand before pricing
(mirroring `crop-completion-harvest.ts:658-674`: multiply `cumulativeQuality`
and `biologicalYieldPerAcre`, clamped to [0,1]). If intentional, document the
exception in `lat.md/spatial-realism.md#Grid truth`.

**Regression scenario:**
- Positive: two zones with different `qDayByZone` mint lots with different
  values.
- Negative: a zone at `qDay = 0.5` must not mint the same yield as a zone at
  `qDay = 1`.

---

## I1 - Stale line reference in the authority map

**Evidence class:** source-verified. `src/farmbench/validity/authority-map.ts:108`
says "Called at grid-tick.ts:712"; the call is at
`src/farmbench/engine/spatial/grid-tick.ts:1146`. The classification itself is
correct. **Fix:** update the rationale to `grid-tick.ts:1146` (or cite the
symbol instead of a line).

## I2 - Coverage report defaults to "everything resolves"

**Evidence class:** source-verified.
`src/farmbench/engine/enabling-tool-aliases.ts:18-21`:
`isRegistered: (name) => boolean = () => true`. A caller that omits the
predicate gets a false all-resolved report. Current callers pass one
(`registry.ts:1010-1016`, `observe-alerts.ts:4555`), so this is latent.
**Fix:** make the predicate required, or default it to
`installedRegisteredToolNames()?.has(name) === true` (failing closed when
uninstalled).

## I3 - Empty reference is accepted before install

**Evidence class:** runtime-probed.
`src/farmbench/engine/enabling-tool-integrity.ts:152-163` passes any parsed
reference through before install, including `tool: ""`; after install `:164` ->
`:64-71` returns `EMPTY_REFERENCE`. **Fix:** run the empty check before the
installed/uninstalled branch, so an empty reference is never `ok`.

## I4 - Duplicate resolver and a possible double validation

**Evidence class:** source-verified.
`src/farmbench/engine/observe-alerts.ts:4547-4549` redefines
`resolveEnablingTool`, already exported by
`src/farmbench/engine/enabling-tool-aliases.ts:8-10`. In
`finalizeAlert` (`observe-alerts.ts:4652-4672`) `alert.requires` is validated
at `:4656-4659` and the resolved reference at `:4662-4665`; for a
requires-only alert the same string is checked twice. Both calls are pure, so
the verdict is identical; no current caller passes a requires-only alert.
**Fix:** import the shared resolver, and resolve once before a single
validation:

```ts
const reference = rawReference === undefined
  ? undefined
  : resolveEnablingTool(rawReference);
const enabling = reference === undefined
  ? undefined
  : validateRegisteredToolReference(reference);
```

## Prior-report leads that no longer hold

- The prior report called `sprayDepositCell` a Low doc mismatch. It is still a
  real contradiction, re-derived here as M1 with current line numbers
  (`grid-tick.ts:1146`, not `:1090`).
- The prior report said `noticeEnablingTool` validates. It does not: it only
  resolves aliases (`observe-alerts.ts:4562-4581`); validation happens in
  `finalizeAlert` and `foundationAlert`. L1 is the consequence.
- The prior report said Bun was unavailable; this run had Bun 1.4.5 and used
  targeted probes.
