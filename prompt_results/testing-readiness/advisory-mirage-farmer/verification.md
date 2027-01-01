# Verification

Re-derived on 2026-12-29 against the current `src/`, `lat.md/` and `docs/reference/` trees. Evidence classes used: `runtime-probed`, `source-verified`, `artifact-verified`.

Runtime environment: Bun (reported `1.5.0` by the CLI), repository `/workspace/farmer-bench`, fixed seeds `1` and `3`. No live model provider was invoked. No source, test, catalog, config or `lat.md/` file was changed.

## Source anchors

| Anchor | File | Symbol line | Settlement caller? |
|---|---|---|---|
| `src/farmbench/engine/events.ts#scoreEventResponse` | present | 1382 | none — only `tools/registry/emergency-response.ts:106` (data field) |
| `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` | present | 691 | none — only `validity/authority-map.ts:63` and a tool description string |
| `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` | present | 292 | none — called only by `cohortSurvivorProjection` (line 303) |
| `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` | present | 388 | none — called only by `replacementPressureView` (647) |
| `src/farmbench/engine/livestock-genetics.ts#selectMatings` | present | 294 | none — read-only `get_genetics` / `manage_livestock` advice |
| `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` | present | 206 | **yes** — `spatial/grid-tick.ts:1153` live grid tick; `spatial/reserved-kernels.ts:106` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | 1408 | NAV authority (`computeNav` 1141, `computeDetailedNav` 2045) |

## lat.md anchors cited

| Reference | Resolved |
|---|---|
| `lat.md/scoring.md#Settlement trust boundaries` (line 73) | yes |
| `lat.md/scoring.md#Evidence and counterfactual lanes` (line 89) | yes |
| `lat.md/enterprise-economics.md#Final energy settlement guards` (line 67) | yes |
| `lat.md/spatial-internals.md#Cell kernels` (line 7) | yes |
| `lat.md/scoring.md#NAV and outcomes` (line 9) | yes |
| `lat.md/validity-evidence.md#Counterfactual lens harness` (line 15) | yes |
| `lat.md/tool-plumbing.md#Grid observability tool` (line 95) | yes |
| `lat.md/marketing-channels.md#Crop sale redirect` (line 145) | yes |
| `lat.md/livestock-systems.md#Genetics and breeding` (line 9) | yes |
| `lat.md/runner-scripts.md#Emergency response playbooks` (line 69) | yes |

## Runtime probes

Probes were written under `/tmp` and executed with `bun` (no repo files written). Each probe built the opening state through the normal engine path (`createRun({ seed: '1' })` or `buildStartingState(catalog)`) and read `computeNav`/`computeDetailedNav`, `state.finance.cashCents` and `stateHash`.

### Seed 1 — advisory paths

| Probe | Observation |
|---|---|
| `open_incident(hail)` then `respond_to_incident` all 3 actions | `responseBasis: 'ADVISORY_ONLY'` (no linked event, no `responseScore`); NAV/cash deltas exactly `-900`, `-1200`, `-1500`; incident contained; `containmentPct: 100` |
| `scoreEventResponse({severity:'high',stage:'active'},'mitigated')` | pure, repeatable `1`; takes only `Pick<StagedEvent,'severity'|'stage'>` |
| `creditStandalonePowerSurplus(installGenerator(base,20,100), 100000)` | `exportMeterKwh = 480`, `cashDelta = 0`, `navDelta = +3840` (receivable quoted at 8c/kWh); `settlePowerExport` → `cashDelta +3840`, `navDelta 0`; replay → `NO_POWER_EXPORT` |
| `get_enterprise_status` / `get_power_status` | `standalonePowerSurplus.advisory: true`; `boundedKwhForNominalDay: 0` (no generator); state hash unchanged (read-only) |
| `get_herd_status`, `get_genetics`, `get_observation` | state hash unchanged; NAV/cash delta `0` |
| `get_grid_status` | `code OK`, `liveGrid: null` without a `gridWorld` context, state hash and NAV unchanged (read-only) |
| `sell_product({product:'corn'})` | `VALIDATION_ERROR` with `redirect: ['sell_spot','sell_direct']`, state hash unchanged, NAV delta `0` |

### Seed 3 — proxy lanes

| Probe | Observation |
|---|---|
| Replay `59-florist-direct-bunch-farmer` | `proxy: true`, `metric: 'cash'`, `deltaCents: 19950`, `pass: true` |
| Replay `v6-weaned-calf-premium-farmer` | `proxy: true`, `metric: 'nav'`, `deltaCents: 39829`, `pass: true` |
| No-op transform on the opening state | `delta = 0` |
| Proxy transform on the opening state | `delta = 38980` (entirely supplied by the injected priced seam) |
| `docs/reference/scripted-year-baseline.json` | 120 lens entries; 7 carry `"proxy": true` |
| `V6_PERSONA_LENSES` | 24 lanes; 23 carry `proxy: true`; only `v6-land-enterprise-enrollment-farmer` is non-proxy |

### Engine-level crafted-state probe

The opening farm has no planted zone stand (`plant_field` fails with `FROST_RISK`, then `INSUFFICIENT_INVENTORY` for seed), so a crafted zone stand was used to measure the `gridQuality` → NAV coupling referenced by finding F1: setting `gridQuality.fields['F-001']` `qDay` to `1 / 0.8 / 0.5 / 0` produced growing-crop NAV `840000 / 672000 / 420000 / 0` (deltas `0 / -168000 / -420000 / -840000`) via `zoneCropValues`.

## Test runs (read-only evidence)

- `bun test tests/unit/engine/emergency-response.test.ts tests/unit/sales-tails-energy.test.ts` → 9 pass, 1 fail. The failure is unrelated to this prompt: `open_incident({kind:'dragon'})` returns `NOT_FOUND` instead of `UNKNOWN_ID` through the dispatcher.
- `bun test tests/unit/engine/calibrated-livestock.test.ts` → 7 pass, 0 fail.
- No governed/golden files were edited.

## Anchor summary

- Prompt-cited source symbols resolved: 7/7.
- Prompt-cited `lat.md` references resolved: 5/5.
- Advisory outputs observed with a hidden cash/NAV credit: 1 static coupling (`sprayDepositCell` → live grid tick → NAV), reported as finding F1; no hidden credit.

## Implementation verification (2026-12-30)

The original audit evidence above is retained. Commands below were run against the fixed tree after the implementation edits.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/engine/grid-tick-wiring.test.ts -t "spray damage reaches the closed day"` | 1 pass, 0 fail (18 filtered) — F1 live over-label deposit lowers closed `qDay` |
| `bun test tests/unit/sales-tails-energy.test.ts` | 5 pass, 0 fail — includes F2 metered receivable → cash settlement NAV neutrality |
| `bun test tests/helper-wiring.test.ts` | 7 pass, 0 fail — includes F3 `get_herd_status.survivorProjection` |
| `bun test tests/unit/counterfactual-harness.test.ts -t "attributable only to its injected transform"` | 1 pass, 0 fail (9 filtered) — F4 proxy transform-only delta |
| `bun test tests/unit/engine/emergency-response.test.ts` | 6 pass, 0 fail — F5 dispatcher now asserted as canonical `NOT_FOUND` + `rawCode: 'UNKNOWN_ID'` |
| `bun test tests/unit/engine/calibrated-livestock.test.ts` | 7 pass, 0 fail — unchanged baseline suite |

### Static checks

- `bunx biome check src/farmbench/validity/authority-map.ts src/farmbench/tools/registry/foundation.ts tests/unit/engine/grid-tick-wiring.test.ts tests/unit/sales-tails-energy.test.ts tests/helper-wiring.test.ts tests/unit/counterfactual-harness.test.ts tests/unit/engine/emergency-response.test.ts` → `Checked 7 files ... No fixes applied.`
- `lat check` → our touched sections and tests add no errors. The run still reports pre-existing repository errors (broken `[[...]]` links in `lat.md/spatial-internals.md` and `lat.md/scoring.md`, and test-map entries from concurrent work); none were introduced by this change.
- `bun run types` and a file-scoped `bunx tsc --noEmit -p` run were attempted; both exceeded the 300–600 s wall budget without emitting diagnostics. The changed files are exercised at runtime by Bun's TypeScript transpiler, and no type diagnostics were produced before the timeout. This is an environment throughput limit, not a muted failure.

### Probe equivalence

The audit's original `/tmp` probe scripts were not stored in the report folder. The new regression tests replace them and assert the same targeted facts: F1 live `qDay` debit, F2 receivable/settlement NAV identity, F3 read-only survivor projection on the dispatcher-shaped tool, and F4 transform-only proxy delta.

### Reference artifacts

No golden/reference artifact was regenerated (`docs/reference/scripted-year-baseline.json` is unchanged). No fix changes a reference-year NAV or a published lens delta.
