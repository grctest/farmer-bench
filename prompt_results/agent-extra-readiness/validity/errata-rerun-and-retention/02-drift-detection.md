# Stage 2 — Drift detection

Verdict: helper works; no production caller. Evidence: source-verified + runtime-probed.

`bundles.ts#detectAdapterDrift:85-115` validates both provenance records (`validateResultProvenance`) and compares provider, modelKey, settings (modelSettingsJson, engineBuildHash, cliRunnerIdentity), rulesHash, catalogHash and scoringHash; `requiresNewEntry` is the OR of all six.

Probe with two otherwise identical provenance records differing only in `rulesHash`: `{providerChanged:false, modelChanged:false, settingsChanged:false, rulesChanged:true, catalogsChanged:false, scoringChanged:false, requiresNewEntry:true}`. A `scoringHash` change behaves likewise.

Caller chain: none in `src/` or `scripts/` outside tests (E16-F1). No report or release decision uses the result.
