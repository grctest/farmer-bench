# Stage 5 — Coverage check

**Verdict: PARTIAL.** Coverage of the declared eleven fields is enforced; coverage of the actual observation surface is not.

**Doc intent.** Prompt: "compare every observing knob to the evidence sections; is any knob unpinned?"

**Source-verified.** `evaluateFairness` only iterates the eleven fields hard-coded in `FairnessModelEvidence` (`gates.ts:44-57,283-296`). There is no comparison against the tool schema surface (`exportToolSchemas`), the ruleset/cell-size configuration (`engine/run-config.ts`), the climate/catalog hashes or the calibration registry. `lat.md/validity-evidence.md#Capabilities and disclosure` describes `assertFairnessSettings` pinning seven hashes plus knobs, but the type has six and the helper has no live caller (F-02-02). `lat.md/validity.md#Publication gates` mentions five run knobs "and all five run knobs set rather than null" — consistent with the gate but not with the doc's seven-hash claim.

**Runtime-probed.** Nulling one declared knob failed V1; no new/undeclared knob could be probed because the type does not accept one. This is source-verified closure over a fixed set.

**Agent impact.** An observation-affecting change outside the eleven fields could pass V1 unnoticed — an integrity gap rather than a runtime failure.

**Fix.** Add a coverage assertion comparing `FAIRNESS_KNOB_IDS` to the evidence keys and to hashed config sources (F-02-03).
