# Step 5 — Keep gates green (current evidence)

All commands below were run **read-only** on the unchanged tree. `bun` is at
`/workspace/.tools/bun`; the git safe-directory override was supplied per invocation via
`GIT_CONFIG_COUNT`/`GIT_CONFIG_KEY_0`/`GIT_CONFIG_VALUE_0` (no git config file was changed).

## 5.1 Graph and size gates — all pass today

| Gate | Command | Output | Exit |
|---|---|---|---:|
| File size | `bun run file-size` | `Checked 6234 files against the 1500-line limit (11 baselined oversized files)` | 0 |
| Function size | `bun run function-size` | `Function-length gate passed (574 files, 0 ratcheted exceptions).` | 0 |
| Orphans | `bun run orphans` | `Orphan-module check passed (281 engine files).` | 0 |
| Unused exports | `bun run unused-exports` | `Checked 244 accepted unused exports (5 removed; run --update)` | 0 |
| Import cycles | `bun run cycles` | `No runtime import cycles found` | 0 |
| Architecture | `bun run arch` | `Architecture boundaries passed (281 engine file(s)).` | 0 |

## 5.2 What each gate demands of the proposed split

**`file-size`** (`scripts/check-file-length.ts:19-49, 60-87`)
- Every new file must be `<= 1,500` lines or it is a *new oversized file* violation.
- A hub may shrink freely; a hub that grows beyond its baseline value fails.
- Proposed worst-case new file is `observe-views-context.ts` (~780 lines) — comfortably below
  the cap; `finance-*` leaves are each `< 400` lines.

**`function-size`** (`scripts/check-function-length.ts:5-6, 20-43`)
- 800-line cap with no exceptions and no ratchet. `buildObservationContext` is ~747 lines
  today, so **do not** fold the sales-slice helper (`:238-756`) into it while moving code,
  or the combined function exceeds the cap. Move the helper into `observe-views-sales.ts` as
  a separate function (per step 3) and import it.

**`orphans`** (`scripts/check-orphan-modules.ts:40-54`)
- Every new `src/farmbench/engine/**` module needs a consumer that is not
  `index.ts`, `public-engine.ts`, `engine/index.ts`, or a test. The proposed
  `observe-views-sales.ts` / `-context.ts` / `-tail.ts` / `-constants.ts` are imported by the
  non-barrel hub `observe-views.ts`, so they count.
- `state/**` and `*/index.ts` are exempt; none of the proposed leaves use that exemption.

**`unused-exports`** (`scripts/check-unused-exports.ts:55-61, 75-86`)
- The baseline key is `${relativePath}:${name}`. A baselined unused export that moves to a new
  path is reported as **new** and fails. Affected symbols in scope:
  - `src/farmbench/runner/dispatcher.ts:chargeSessionRound` (baseline line 209)
  - `src/farmbench/validity/calibration.ts:bandSource` (225)
  - `src/farmbench/validity/calibration.ts:calibrateCatalogRevenue` (226)
  - `src/farmbench/validity/calibration.ts:summarizeCalibration` (227)
- Mitigation: keep these names reachable from the original hub path via `export { … } from`,
  or deliberately commit `bun run unused-exports --update` with the smaller/new set.

**`cycles`** (`scripts/check-import-cycles.ts`, described in `lat.md/scripts-and-tooling.md:17`)
- No runtime cycle; type-only imports are excluded. The only cross-leaf type references in
  the plan are `calibration-bands-late.ts → calibration.ts#CalibrationBand` and
  `observe-views-tail.ts → observe-views-context.ts#buildObservationContext` (via
  `ReturnType`), both `import type`.

**`arch`** (`scripts/check-architecture.ts:21-43`)
- Engine files cannot import `tools`, `providers`, `runner`, `observe` or `persistence`
  (bare or relative). All four proposed engine leaves keep the current `./engine`-local
  import set of `observe-views.ts`. A new backup artifact matching
  `/(?:\.new|\.bak|\.orig|\.save|\.tmp|~)$/` also fails (`:12-19`) — relevant because
  `src/farmbench/engine/agronomy.ts.new` is an explicitly allow-listed stale copy; do not
  create `.new` backups during a split.

## 5.3 Post-split gate sequence (proposed)

```sh
bun run file-size        # no new oversized file; hubs <= baseline
bun run function-size    # no function > 800 lines after moves
bun run orphans          # new engine leaves have non-barrel consumers
bun run unused-exports   # no new path:symbol entry
bun run cycles           # acyclic runtime graph
bun run arch             # engine still dependency-free of outer layers
```

If all six pass, proceed to [step-6 validation](step-6-validation.md). A failure in any one
of them is a stop condition — in particular, do not "make the gate pass" by deleting a
symbol or by marking a new module `@intentional-dead`, because the zero-behavior-change
contract requires every symbol to remain reachable.
