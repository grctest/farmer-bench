# Step 4 — Apply and re-export (PROPOSED procedure; not executed)

This step describes the *order and method* a later implementation would follow. The contract
is "move code, keep every import path, keep the graph acyclic, keep wiki links resolving".
No source, test, config or `lat.md/` file was modified during this audit.

## 4.1 Proposed application order

1. **Create dependency-free leaves first** — `dispatcher-types.ts`,
   `observe-views-constants.ts`, `source-register-types.ts` and the four
   `source-register-data-*.ts` files. They have no runtime imports from the modules being
   split, so they cannot introduce a cycle.
2. **Move data arrays** — `calibration-bands-core.ts` and `calibration-deviations.ts`
   (calibration), `source-register-required.ts`, the `SOURCE_REGISTER` row groups. Keep row
   order byte-identical; verify with a canonical hash of the assembled array.
3. **Move tool-definition leaves** — `finance-*`, `advanced-systems-*-tools.ts`,
   `registry-livestock-*.ts`, and the three work-order leaves. Each leaf imports only engine
   helpers plus a sibling leaf that owns shared primitives.
4. **Move the two observation phases and dispatcher behavior leaves** — `observe-views-sales.ts`,
   `-context.ts`, `-tail.ts`; `dispatcher-envelope.ts`, `-session.ts`, `-invoke.ts`.
5. **Rewrite the eight hubs last** — each hub becomes imports + `@lat` backlink(s) + a short
   array/function re-export surface. This is the only moment an existing import path changes
   behavior, so it is also the only step where golden/reference drift could appear.
6. **Update `lat.md` wiki links and `@lat` code backlinks** in the same commit (§4.3).
7. **Run the gate battery** in [step-5](step-5-keep-gates-green.md) and the validation battery
   in [step-6](step-6-validation.md) before review.

## 4.2 Re-export strategy

- **Hub re-export form**: `export { buildObservationContext } from './observe-views-context.ts';`
  (and `export type { ... }` for types). This keeps `engine/observe.ts:1053-1061`,
  `public/ops-runner.ts:51-63` and all tool consumers untouched.
- **Assembled arrays stay in the hub**: `financeToolEntries`, `advancedSystemsToolEntries`,
  `CALIBRATION_BANDS`, `SOURCE_REGISTER` and `TOOL_REGISTRY` are assembled where they are
  imported from today. Leaves export their piece arrays; no consumer learns the new layout.
- **Order preservation**: keep `order` fields (`finance.ts:140,167,…`; `advanced-systems.ts:80+`)
  and spread positions (`finance.ts:273-274`, `calibration.ts:732`) verbatim. `TOOL_REGISTRY`
  (`tools/registry.ts:130-188`) and `api-manifest.json`'s 1,000 exports must hash identically.
- **Type-only edges only**: `calibration-bands-late.ts:6` imports `CalibrationBand` from the
  hub; `observe-views-tail.ts` needs `ReturnType<typeof buildObservationContext>` from the
  context leaf. Both are `import type`, which `scripts/check-import-cycles.ts` permits.
- **Unused-export baseline**: `runner/dispatcher.ts:chargeSessionRound` and
  `validity/calibration.ts:bandSource`, `:calibrateCatalogRevenue`, `:summarizeCalibration`
  are recorded as `path:symbol` in `scripts/unused-exports-baseline.json:209, 225-227`.
  A move that leaves them unreferenced at a new path creates a NEW violation; either keep a
  re-export at the old path (the token-based checker counts any other file containing the
  name, so a hub re-export is enough) or commit `bun run unused-exports --update`.

## 4.3 `lat.md` wiki links and `@lat` backlinks to migrate

Links are listed with their current target; the proposed change is to retarget only when the
symbol's defining file changes. Hub re-exports may be sufficient, but `lat check` must be
used to confirm (it could not run in this environment — see step 6), so each link is a
verification item, not an automatic edit.

| Doc / source line | Current link or backlink | Proposed handling |
|---|---|---|
| `lat.md/tool-catalog.md:23` | `[[src/farmbench/tools/registry/finance.ts#financeToolEntries]]` | keep — name stays in hub |
| `lat.md/tool-domains.md:11` | `[[src/farmbench/tools/registry/finance.ts#financeToolEntries]]` | keep |
| `lat.md/weather.md:29`, `lat.md/tool-catalog.md:41`, `lat.md/season-workflows.md:29`, `lat.md/agent-readiness.md:17,73` | `[[…/advanced-systems.ts#advancedSystemsToolEntries]]` or whole-file link | keep the symbol link for the hub; if a narrow link names a moved private tool, retarget to its leaf |
| `lat.md/tools.md:17`, `lat.md/simulation.md:11`, `lat.md/architecture.md:13`, `lat.md/navigation.md:17`, `lat.md/agent-readiness.md:81` | `[[src/farmbench/runner/dispatcher.ts#createSession]]`, `#invokeTool`, `#invokeToolCore`, `#sessionOperatorTelemetry`, `#invokeBatch` | keep via hub re-exports, or retarget to `dispatcher-session.ts` / `dispatcher-invoke.ts` if `lat` requires the defining file |
| `lat.md/public-api.md:17` | `[[src/farmbench/runner/dispatcher.ts#ToolEnvelope]]`, `#ToolFailureData`, `#isSuccessfulEnvelope`, `#isFailedEnvelope` | keep via hub re-export or retarget to `dispatcher-types.ts` / `dispatcher-envelope.ts` |
| `lat.md/validity.md:23,25` | 13 links to `[[src/farmbench/validity/calibration.ts#…]]` (`REVENUE_GUARDRAIL`, `evaluateCalibrationBand`, `assertCalibrationBand`, `B2_/D2_CALIBRATION_DOMAINS`, `calibrationEvidence`, `calibrateCatalogRevenue`, `evaluateCalibrationBands`, `CALIBRATION_BANDS`, `calibrationAcceptanceGate`, `CALIBRATION_DEVIATION_REVIEWS`, `deviationReviewFor`, `runCalibrationSweep`) | retarget moved definitions to `calibration-revenue.ts`, `-bands-core.ts`, `-band-ops.ts`, `-deviations.ts`, `-evidence.ts`, `-sweep.ts`; keep `CALIBRATION_BANDS` on hub |
| `lat.md/catalog-domains.md:17` | `[[src/farmbench/catalog/source-register.ts#SOURCE_REGISTER]]`, `#assertSourceRegister` | keep — both stay in hub |
| `lat.md/tool-plumbing.md:11,53` | `[[src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock]]` | keep — stays in hub |
| `lat.md/tool-plumbing.md:35` | whole-file link to `registry-work-orders.ts` plus the hub/leaf direction claim | keep; do not move the zoned-terminate builder |
| `lat.md/tool-domains.md:29`, `lat.md/compliance-trade.md:65` | `[[…/registry-work-orders.ts]]`, `#createSprayWorkOrder` | keep via hub re-export or retarget to `registry-work-order-spray.ts` |
| `lat.md/engine-support.md:41` links to `engine/calibration.ts` | different module (machine calibration) | **no change** — do not confuse with `validity/calibration.ts` |

In-source `@lat:` backlinks that must travel with the code or remain adjacent to the hub
re-export: `finance.ts:135-136`; `advanced-systems.ts:1772`; `registry-livestock.ts:97`;
`registry-work-orders.ts:166-167`; `dispatcher.ts:238, 800-801`; `calibration.ts:38`;
`source-register.ts:34`. `calibration-bands-late.ts:8` and `calibration-coverage.ts` backlinks
are unaffected.

## 4.4 Documentation principle

Per `CONTRIBUTING.md:34-52`, comments are enriched in place, never deleted to "clean up".
A moved symbol keeps its purpose/owner/sync comment verbatim; only the owning-module line of
an `@lat` backlink changes. `lat.md/` remains a snapshot of implemented state, so these edits
belong in the same commit as the split, not in a follow-up.
