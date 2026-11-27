# Stage 3 — Dry-run survival

## Question

Does `invokeDryRun` still produce a preview without mutating during Night?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (line 11) explicitly says that during Night "read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable." `lat.md/tool-domains.md#Dry run` (lines 13–17) describes `withDryRun`/`invokeDryRun` running the preview on isolated cloned state, and `DRY_RUN_DOMAINS` limiting wrapping to machinery, labor, markets, finance, leases, field_work, livestock, apiary, operations and scheduler. `lat.md/tools.md#Observations` frames previews as safe planning aids.

## What works

- **The helper itself is correct and live.** `src/farmbench/tools/dry-run.ts#invokeDryRun:27-57` clones state (`structuredClone`), invokes the handler on the clone, computes `previewDigest`/`previewChanges`, and returns the *original* state. `withDryRun:60-68` wires it whenever `args.dry_run === true`; `withDryRunEntries:71-78` wraps the registry at `src/farmbench/tools/registry.ts:364`, and `toolAcceptsDryRun:205-208` gates the flag by domain. `invokeDryRun` has a live production caller through that wrapper (and is re-exported by `src/farmbench/public/ops-tools.ts:5`).
- **Called directly at Night on seed 1**, `invokeDryRun(plant_field, nightState, {fieldId:'F-001', cropId:'corn', dry_run:true})` returned `dryRun:true`, `stateChanged:false`, `previewChanges:[]`, `code:'UNKNOWN_CROP'` (the crop id is a catalog key, not a defect in the preview path), and the live state hash was unchanged.
- **In a normal interactive phase through the dispatcher**, dry-run works end-to-end: an evening `--seed 1` call `invokeTool('plant_field', {fieldId:'F-001', cropId:'corn', seedUnits:100, dry_run:true})` returned `code:'OK'`, `data.dryRun:true`, `data.stateChanged:true` (preview differs from live), `previewChanges:['finance','ledger','workOrders']`, and the live state hash was unchanged. The subsequent live call returned `OK` and moved `workOrders` from 0 to 1 — so the preview is genuinely side-effect free.

## What is broken or missing for an AI agent

- **The documented Night guarantee is false at the dispatcher.** Forced Night probes `invokeTool('plant_field', {…, dry_run:true})` and `invokeTool('record_spill', {…, dry_run:true})` both returned `ok:false, code:'PHASE_NOT_ALLOWED'`; the preview helper was never reached. `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022` exempts `tool.readOnly`, `get_*`, `end_phase` and `end_day`, but **does not exempt `dry_run`**. The earlier `dry_run` validation at `invokeToolCore:967-984` only checks that the tool accepts the flag; it does not make the call preview-only for phase purposes. The later `stateChanged` guard at `:1369` (`asRecord(args)['dry_run'] !== true`) is therefore unreachable at Night.
- Impact: an agent that previews a plan during a forced/resumed Night gets a mutation-block error rather than a preview. The behavior in `lat.md/simulation.md#Phase clock` is documented but does not exist on the public surface. The 15 `*` phase dry-run-capable mutators (`plant_field`, `record_spill`, `claim_force_majeure`, …) are all in this position.

## Fix

1. Extend the Night gate exemption in `src/farmbench/runner/dispatcher.ts:1002-1009` with `asRecord(args)['dry_run'] !== true`, so preview calls reach `tool.invoke` → `withDryRun` → `invokeDryRun` and keep the cloned-state guarantee. Keep the existing `toolAcceptsDryRun` check at `:967` as the authority on which tools may preview.
2. In `recordTranscriptEntry`/telemetry, tag such calls `phase:'night', dryRun:true` so the audit trail distinguishes a preview from a refused mutation.
3. Add a `--seed 1` regression test: forced Night + `dry_run:true` returns `ok:true` with `data.dryRun === true` and an unchanged state hash, and a non-dry call on the same tool still returns `PHASE_NOT_ALLOWED`.
4. Until fixed, soften `lat.md/simulation.md#Phase clock` to say dry runs survive Night only via the direct helper, not the dispatcher.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:967-984,1001-1022,1369`; `src/farmbench/tools/dry-run.ts#invokeDryRun:27-57`, `#withDryRun:60-68`, `#withDryRunEntries:71-78`; `src/farmbench/tools/registry.ts#toolAcceptsDryRun:205-208`, wrap at `:364`; `src/farmbench/public/ops-tools.ts:5`; probes `probe.out` (`gateProbes.dryViaDispatcher`, `directDryRunHelper`) and `probe-dryrun-valid.out` (`normalDryRun`).
