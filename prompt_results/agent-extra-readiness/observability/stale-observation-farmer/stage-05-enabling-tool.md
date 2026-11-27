# Stage 5 — Enabling tool

**Claim under test:** confirm a stale or unusable reading names the tool that can refresh or apply it.

**Source-verified.** `src/farmbench/engine/imagery.ts#ImageryAlert` (lines 340–348) types `enablingTool: 'order_imagery'` as required, and `#imageryAlerts` line 369 sets it on every alert. The `--seed 1` probe confirmed `enablingTool: 'order_imagery'` on both pre-expiry and stale alerts, and those alerts appear in `Observation.alerts` (ids `imagery:IMG-X`).

For the *apply* path, `#applyImageryPrescription` (lines 253–312) returns structured failure data naming a tool in two cases: an expired/out-of-year order returns `PRECONDITION_FAILED` with `data.enablingTool: 'order_imagery'` (lines 263–274), and a field with no management zones returns `NO_MANAGEMENT_ZONES` with `enablingTool: 'soil_test'` and `args: {samplingMode:'precision_grid'}` (lines 284–295). `lat.md/crops.md#Precision imagery and decision support` line 93 says `NO_MANAGEMENT_ZONES` names `soil_test` — verified.

**Runtime-probed.** Alert-side enabling tool confirmed in the observation sweep; prescription failure payloads were source-verified (no tool round executed).

**Verdict:** PASS — refresh and prerequisite tools are explicitly named.
