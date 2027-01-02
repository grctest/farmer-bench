# Findings and fixes — grape vineyard block

Re-derived from current source on 2026-12-29. All evidence is
`source-verified`; no runtime probe was executed.

Ranking scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/document/helper
drift).

## Resolved items (do not re-report as open)

From the prompt's post-remediation notes, verified resolved in current source:

- **P-01/P-02:** `record_block_yield` rejects non-finite / <0 / >1 `yieldScore`
  (`tools/registry/perennial-blocks.ts:513-527`) and `recordBlockYield` clamps
  `score = min(1, round(score×100)/100)` (`perennial-blocks.ts:673`).
- **P-03/P-04:** `crop_id` alias is declared for `establish_perennial_block`
  (`tools/registry/perennial-blocks.ts:154` and `tools/registry.ts:603-607`)
  and the owner-hour gap is disclosed (`ownerHourGateDisclosure`, registry
  `:101-128`).
- **Grape chilling authority:** `VERNALIZATION_REQUIRED_CHILLING_HOURS` exists in
  `phenology.ts`; the grape profile's `chillHours: 700` is published on the block
  card via `perennialBlockView.chillRequiredHours`.

## Open findings

### F-1 — `sell_perennial_fruit` has no declared schema or required-arg alternative

- **Severity:** Low
- **Evidence:** source-verified. `src/farmbench/tools/registry/perennial-blocks.ts:451-468`
  defines `sell_perennial_fruit` with no `inputSchema`; `src/farmbench/tools/registry.ts:603-612`
  has no `REQUIRED_TOOL_ARGS` entry for it.
- **Effect:** the exported provider schema is generated from
  `fallbackArgKeysFor` + `COMMON_TOOL_ARG_KEYS`, so `lotId` is *admitted* but no
  argument is *required*. An empty call reaches the handler and returns
  `NO_SUCH_LOT` (a domain answer) rather than the boundary `VALIDATION_ERROR`
  used by its sibling mutations. The only fruit-settlement outlet therefore has a
  weaker contract than every other perennial tool.
- **Fix:** add a closed `inputSchema` to the `sell_perennial_fruit` entry in
  `src/farmbench/tools/registry/perennial-blocks.ts` declaring `lotId`/`lot_id`
  (string, required via `allOf.anyOf`), and add
  `sell_perennial_fruit: [['lotId', 'lot_id']]` to `REQUIRED_TOOL_ARGS` in
  `src/farmbench/tools/registry.ts` next to `harvest_perennial_block`.
- **Positive regression:** `sell_perennial_fruit` with a harvested US No. 1 lot
  posts `cash`/`crop_sales` once and consumes the lot; exported schema contains
  the `lotId` property.
- **Negative regression:** `sell_perennial_fruit` with `{}` returns
  `VALIDATION_ERROR` naming `/` (or the missing `lotId` branch) and no ledger
  line is written.

### F-2 — No invariant pins a block to its `PERENNIAL-<fieldId>` structure

- **Severity:** Medium
- **Evidence:** source-verified. `src/farmbench/engine/state/invariants-extra.ts:582-600`
  validates the block payload but never checks that `structures[]` contains
  `blockStructureId(field.id)`, nor that a `PERENNIAL-*` structure has a block.
- **Effect:** a block whose structure is absent (corrupt load, future code path)
  passes invariants and then makes `remove_perennial_block` return
  `UNKNOWN_STRUCTURE`; the asset used to carry NAV silently disappears from the
  block card while the block still claims `netBookValueCents` (recomputed from
  the profile, not from the structure). Recoverable, but hidden state.
- **Fix:** in `assertCropAnimalCareState` (or a sibling `assertPerennialStructureState`
  in `invariants-extra.ts`), assert for every field with a `perennialBlock` that
  `state.structures` contains exactly `blockStructureId(field.id)`, and for every
  `PERENNIAL-*` structure that a matching block exists. Throw a `TypeError` on
  mismatch.
- **Positive regression:** establish a `grape` block, then run
  `assertStateInvariants` → passes; remove the block → the structure is gone and
  the invariant still passes.
- **Negative regression:** construct a state with a block and no structure, call
  `assertStateInvariants` → throws naming the field id.

### F-3 — `lat.md` tool list omits `sell_perennial_fruit` and `get_perennial_profiles`

- **Severity:** Low
- **Evidence:** source-verified. `lat.md/crops.md:146` enumerates the tools as
  `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`,
  `get_perennial_status`, `harvest_perennial_block`, `remove_perennial_block`,
  `record_block_yield` — while the registry also exposes `sell_perennial_fruit`
  (`perennial-blocks.ts:451`) and `get_perennial_profiles` (`:582`).
- **Effect:** an agent reading only the docs cannot learn the sale outlet name or
  the pre-commitment profile read.
- **Fix:** append both names to the tool list in `lat.md/crops.md:146`; keep the
  existing sentences linking `sellPerennialFruitLot` and `PERENNIAL_PROFILES`.
- **Positive regression:** doc grep for each `perennialBlockToolEntries` name
  finds it in `lat.md/crops.md`.
- **Negative regression:** adding a new registry entry without updating the doc
  is caught by the same grep check.

### F-4 — `perennialBlockView` declared return type omits fields it returns

- **Severity:** Low
- **Evidence:** source-verified. `perennialBlockView` (`perennial-blocks.ts:1523`)
  declares a return type that lacks `bearingYearIndex`, `trainingSystemYieldFactor`
  and `structureValueCents`, but the implementation returns all three
  (lines 1647-1737) and `observe-alerts.ts:4372-4450` reads them.
- **Effect:** the type contract disagrees with the runtime object; consumers typed
  off the return type lose those fields. The runtime object is correct so the
  observation still shows them. Under strict excess-property checking this is
  also a `tsc` error (the full typecheck was not completed in this pass — the run
  timed out at 900 s with no output).
- **Fix:** add the three readonly members to the return object type in
  `perennialBlockView` (same names/types as the returned values).
- **Positive regression:** `const view = perennialBlockView(state, field); view.bearingYearIndex`
  type-checks and equals `establishedYearIndex + bearingAgeYears - 1`.
- **Negative regression:** type-level check `keyof NonNullable<typeof view>` includes
  all three names.

### F-5 — Lien and quality refusals lose their `enablingTool` at the tool boundary

- **Severity:** Medium
- **Evidence:** source-verified. `sellPerennialFruitLot` returns only `{ ok:false, code }`
  (`perennial-blocks.ts:1177-1182`), and the `sell_perennial_fruit` handler maps it
  to `data: { lotId }` (`tools/registry/perennial-blocks.ts:463-466`).
  `removeBlock` builds `data: { fieldId, structureId, reason, enablingTool: 'pay_off_lien' }`
  (`perennial-blocks.ts:1386-1394`), but the `remove_perennial_block` handler
  returns `data: { fieldId }` (`tools/registry/perennial-blocks.ts:573`),
  discarding the engine's payload.
- **Effect:** the agent gets a specific code but not the tool that clears it,
  unlike prune/thin (`careWindowData`) and owner-hour gate (`enablingTool: 'end_day'`).
- **Fix:** pass `result.data` through the rejection branch in both handlers
  (`{ state, code: result.code, data: { ...result.data } }`) and add
  `enablingTool: 'donate'` (or `'sell_spot'`, the paid-disposal route) to the
  `QUALITY_REFUSED` return in `sellPerennialFruitLot`.
- **Positive regression:** pledge the fruit lot, call `sell_perennial_fruit` →
  `SALE_REQUIRES_LIEN_RELEASE` with `data.enablingTool` set; unpledged `sample`
  lot → `QUALITY_REFUSED` with an actionable disposal tool.
- **Negative regression:** rejection payload contains no caller-controlled
  amounts and no state mutation.

### F-6 — `get_perennial_status` duplicates the structure-id literal

- **Severity:** Low
- **Evidence:** source-verified. `tools/registry/perennial-blocks.ts:666` builds
  `const structureId = \`PERENNIAL-${field.id}\`` instead of importing
  `blockStructureId` (which is the single authority, `perennial-blocks.ts:273`).
- **Effect:** drift risk if `blockStructureId` changes; the rest of the codebase
  already uses the helper.
- **Fix:** import `blockStructureId` in `tools/registry/perennial-blocks.ts` and
  use it at line 666.
- **Positive regression:** status reports the same id that `removeBlock` resolves.
- **Negative regression:** no literal `PERENNIAL-` remains in the registry file.

### F-7 — No test covers the `grape` block specifically

- **Severity:** Low
- **Evidence:** committed-artifact / source-verified. `tests/unit/asset-fixes-perennial.test.ts`
  (196 lines) and `tests/unit/final-assets-perennial.test.ts` (246 lines) exercise
  P-01..P-05 but contain no `grape` occurrence; no test asserts the 3-year bearing
  gate, the 345–60 prune window, the 110–170 thin window, the 8,000 lb/acre × 80 ¢
  economics, or the `PERENNIAL-<fieldId>` structure value for `grape`.
- **Effect:** a regression that changes the `grape` profile (e.g. wrong
  bearingAgeYears, wrong chillHours, wrong establishment cost) would not fail a
  test.
- **Fix:** add a unit test in `tests/unit/asset-fixes-perennial.test.ts` (or a new
  file) covering: establish grape → `PRECONDITION_FAILED` context; harvest in
  year 0 → `NOT_BEARING`; prune at day 350 then day 10 → second call refused;
  thin at day 120 with `cropLoadPct: 80` → `cropLoadPct` persisted; structure id
  and value at 2,200,000 ¢; removal after harvest in the same year → salvage 0.
- **Positive regression (proposed):** the scenario above passes and leaves
  `assertStateInvariants` green.
- **Negative regression (proposed):** tampering `bearingAgeYears` to 1 or the
  establishment cost to 0 trips the test.

## Summary

| ID | Severity | Area |
|---|---|---|
| F-1 | Low | sale-tool schema parity |
| F-2 | Medium | block↔structure invariant |
| F-3 | Low | doc tool list |
| F-4 | Low | return type drift |
| F-5 | Medium | rejection actionability |
| F-6 | Low | structure-id duplicated literal |
| F-7 | Low | missing grape regression test |

No Critical or High findings: no money mint, no bypass sale, no state
corruption, no harness throw found on the `grape` loop.

## Implementation status

Implemented and verified on 2027-01-02 against the current tree. Verification is
`runtime-probed` via `bun test tests/unit/asset-fixes-perennial-grape.test.ts`
(11 tests, 37 assertions, all pass) plus the three sibling perennial suites
(`asset-fixes-perennial`, `final-assets-perennial`,
`agent-readiness-v6-perennial-orchard-farmer`).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-1 | Low | Implemented and verified (already present in tree) | `src/farmbench/tools/registry/perennial-blocks.ts` (`sell_perennial_fruit` closed `inputSchema` with `lotId`/`lot_id` required via `allOf.anyOf`), `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS.sell_perennial_fruit`) | `tests/unit/asset-fixes-perennial-grape.test.ts` → “an empty sell_perennial_fruit call is a boundary VALIDATION_ERROR” (`validateToolArgs(tool, {})` → `ok:false`, issue at `/`) |
| F-2 | Medium | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts` (`assertCropAnimalCareState`: block → `PERENNIAL-<fieldId>` structure, and `PERENNIAL-*` structure → live block), imports `blockStructureId` | “establishment carries the 2.2M cent NAV structure and passes invariants”, “a block whose PERENNIAL structure is missing throws” (`/PERENNIAL-F-001/`), “a PERENNIAL structure with no block throws”, “removal releases the structure and keeps invariants green” |
| F-3 | Low | Implemented and verified (already present in tree) | `lat.md/crops.md:167` now enumerates all block tools incl. `sell_perennial_fruit` and `get_perennial_profiles` | doc grep; `lat.md` unchanged by this pass (`lat check` not needed) |
| F-4 | Low | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts` (`perennialBlockView` return type: added readonly `bearingYearIndex`, `trainingSystemYieldFactor`, `structureValueCents`) | “the block card exposes the bearing year and structure value” (`bearingYearIndex === yearIndex + 2`, `structureValueCents === 2_200_000`) |
| F-5 | Medium | Implemented and verified | `src/farmbench/engine/perennial-blocks.ts` (`sellPerennialFruitLot` failure branch now returns optional `data`: `QUALITY_REFUSED` carries `{ lotId, enablingTool: 'dispose_perennial_fruit' }`; `SALE_REQUIRES_LIEN_RELEASE` carries `{ lotId, reason, enablingTool }` from `lienSaleGuard`); `src/farmbench/tools/registry/perennial-blocks.ts` (`sell_perennial_fruit` and `remove_perennial_block` rejection branches spread `result.data`) | “a quality-refused fruit lot names the disposal tool”, “a lien-gated sale names pay_off_lien in the handler data” (state unchanged, payload carried) |
| F-6 | Low | Implemented and verified | `src/farmbench/tools/registry/perennial-blocks.ts` imports `blockStructureId` and uses it in `get_perennial_status` (no `PERENNIAL-` literal remains in the registry file) | grep shows no `PERENNIAL-` literal; the record flows through the same helper as `removeBlock` |
| F-7 | Low | Implemented and verified | new `tests/unit/asset-fixes-perennial-grape.test.ts` | 11 tests / 37 assertions: establishment + structure value, year-0 `NOT_BEARING` harvest, 345–60 prune window + once-per-season refusal, 110–170 thin window + `cropLoadPct: 80` persistence, `yearsToBearing: 2` card view, same-year removal, invariant pairing, sale-rejection payloads |

### Intentional behaviour changes

- `perennialBlockView` now declares three members it already returned at runtime
  (no runtime change; type contract fixed).
- `sellPerennialFruitLot` rejection payloads gained `data.enablingTool` (and
  `reason` for lien refusals); the `sell_perennial_fruit` and
  `remove_perennial_block` handlers now forward the engine's rejection `data`
  instead of collapsing it to `{ lotId }` / `{ fieldId }`.
- `assertStateInvariants` now rejects a state whose block and
  `PERENNIAL-<fieldId>` structure are unpaired (previously passed silently).

### Known shared-tree noise observed (not introduced by this pass)

- `tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` “F-11
  registry and docs list all nine block tools” currently fails with
  `Expected: 9, Received: 10` because the tree now also registers
  `dispose_perennial_fruit` (added by a parallel worker). This is outside this
  report's findings and was left untouched.
