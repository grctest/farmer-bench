# Stage 2 — Label table (v4)

**Works now (engine).** `CROP_PROTECTION_LABELS` (`src/farmbench/engine/application-constraints.ts:515+`) is a real data table with rate/crop/stage/buffer/pollinator/REI/resistance cuts, consumed across crop-completion, crop-interventions, crop-operations, crop-zone-commit and spatial-health paths. The catalog note now distinguishes "recommended rate 1.5 L/ac" from "engine label maximum 2.5 L/ac" (`catalog/data/products/crop_protection.json`), partially resolving F-11.

**Still-open (F-02).** No tool returns the label table; `get_document` still returns `document ${id}` for any id (`src/farmbench/tools/registry/documents.ts:14-25`). The agent cannot read the ceilings before ordering, and there is no single agent-facing authority. Source-verified, runtime not re-probed.

**Fix.** Register `get_crop_protection_label` publishing the protection label, `CROP_STAGE_LADDER` and REI modes; replace the document stub; see `findings-and-fixes.md#F-02/#F-11`.
