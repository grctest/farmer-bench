# Stage 7 — Action

**Claim under test:** can the agent refresh or apply a fresh reading through a real tool and settle it?

**Source-verified.** `src/farmbench/engine/imagery.ts#applyImageryPrescription` (lines 253–312) is the settlement path: it resolves the order, checks freshness (lines 263–274), resolves management zones (lines 280–295), charges `PRESCRIPTION_COST_CENTS = 45,000` via `postLedgerEntry` (lines 296+, 309+) and writes per-zone factors through `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` (lines 299–307). This is real state mutation, not a notice. `#imageryAdvice` maps the reading to `nitrogenFactor`/`irrigationFactor` and publishes confidence (`lat.md/crops.md` line 93). The registered tool is `apply_imagery_prescription` (`tools/registry/imagery.ts` line 57).

**Runtime-probed.** No dispatcher action was executed; settlement is **source-verified only**. Observation probes confirmed the `order_imagery` refresh pointer and `imagery:*` alerts are present before an action.

**Verdict:** PASS on the existence of a settling action; no runtime settlement claim.
