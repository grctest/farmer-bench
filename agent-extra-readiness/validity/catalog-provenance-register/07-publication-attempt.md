# Stage 7 — Publication attempt

## Documented intent

`lat.md/validity.md#Publication gates` and `lat.md/validity-evidence.md#Automated evidence assembly` say publication is evidence-driven: V1–V9 gates decide publish/no-publish from collected artifacts. `lat.md/provenance-integrity.md#Cross-linking` says catalog provenance is bound into the result.

## Probe (public tool surface)

Attempting to inspect the register through tools:

```
TOOL_REGISTRY name scan /register|provenance|provisional|source|catalog/
  -> ["register_infrastructure_asset","register_species_detail"]   (unrelated)
invokeTool('get_source_register') -> {"ok":false,"code":"UNKNOWN_TOOL"}
```

`get_observation` from `createRun({seed:'1'})` → `observationEnvelopeOk` with keys `yearIndex, day, phase, tick, date, cashCents, opportunities, domains, capacity, allowExternalLabor, crewHired, crewHint, fieldCount, workOrderCount, noticeCount, notices, workOrderIds, cashFlow, pendingInputs, finance, fields, herds, reputation, marketReport, contractor, readiness, tax, workOrders, alerts, deadlines, activity, rumours`; a regex over the whole payload for register/provisional/provenance/catalogHash/tagged returned `false`.

`runCli(['catalog','check'])` output contained counts and `catalogHash` only — no coverage or tag verdict.

## Source trace

- `src/farmbench/validity/gates.ts:148 ValidityEvidence` has exactly `v1..v9` fields (seed set, outcomes, archives, golden, reference policy, exploits, dominance, calibration metrics, security) — **no register/provenance field**.
- `validity/gates.ts:182 evaluateValidityGates` and `:238 validityReleaseReport` contain no register reference (grep confirmed zero matches for `register|provisional|source.?register|catalogHash|provenance` in `gates.ts`); `validity/evidence.ts` has no such field either.
- `src/farmbench/engine/observe.ts:667 buildObservation` publishes no provenance view.
- `src/farmbench/tools/input-schema-fallbacks.ts` includes price keys (`priceCentsPerBu` `:99`, `priceCents`/`salePriceCentsPerKg` `:193-194`) but no provenance/tag keys.

## What works

- Publication is genuinely evidence-driven for the nine documented gates; a hash and sealed archives are produced.
- Unknown tool calls fail cleanly with `UNKNOWN_TOOL` rather than a crash.

## What is broken or missing

- There is no publication path that can reject an untagged constant. The untagged bundle from stage 6 produced a run, a `catalogHash`, a 1460-tick year and a score; nothing in the release report would surface the tag status.
- The agent cannot request a register/coverage read, so a publication attempt cannot even be prepared.
- Even if a helper were called, `summarizeProvenance` reports every one of the 87 rows as `low` with only 15 URLs, so there is no "verified source" tier to publish against.

## Fix

Add `registerEvidence` to `ValidityEvidence` (`gates.ts:148`) and have `evaluateValidityGates` (`:182`) fail V4/V8 when the register digest or coverage assertions are missing. Add the read-only `get_catalog_provenance` tool from stage 3 so the agent can prepare and verify a publication attempt.
