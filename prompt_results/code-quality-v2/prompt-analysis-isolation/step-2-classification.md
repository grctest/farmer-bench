# Step 2 — Classification

Separate a *documented capability* from a *concrete reference to an analysis artifact*. Evidence: **[SRC]**.

## Legitimate documented concepts (keep)
- **Agent readiness as a design goal** — the `lat.md/agent-readiness.md` concept that a public tool surface must be usable by an agent. Keep the concept; drop the folder path.
- **Provider-free fixed-seed audits as a test class** — `lat.md/testing-readiness.md` describes a testing discipline. Keep the discipline; drop the output-folder path.
- **Counterfactual lens ids** — `FLOWER_SALES_LENSES` ids (`59-florist-direct-bunch-farmer`, …) are value-bearing published identifiers. Keep every id and its numeric prefix; change only the provenance wording.
- **`scenario`** — opening scenarios and scenario-library modes are simulation vocabulary, not audit scaffolding.

## Concrete artifact references (remove/reword)
- The literal `sales-prompts/59-65` string in `lifecycle-drivers-environmental.ts:1462`: binds a runtime constant to a prompt folder. [SRC]
- `agent-readiness.md:121` naming `agent-readiness/crops-only-farmer/findings-and-fixes.md` as the home of a durable finding list: a design doc should own the claim. [SRC]
- Remaining literal folder names in `check-file-length.ts:25,28,31`: legacy enumerations; harmless now that `prompt_results/` is excluded at `:24`, but still brittle coupling. [SRC]

## Boundary rule applied
A reference is removable when deleting/reworded it changes no value, no code path, no hash, and no tool response. A reference is kept when it names product vocabulary or a design capability.
