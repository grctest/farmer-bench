# Stage 1 - Orientation

## What the docs promise

`lat.md/validity-evidence.md#Automated evidence assembly`: "Evidence is
assembled from existing artifacts and marked complete only when every section
is present." `validityEvidenceComplete` "requires a publishable report with
every mandatory gate id present by default; an explicit `requireAllGates: false`
restores the legacy nine-result check, and `missingEvidenceSections` names every
failing gate id."

`lat.md/validity.md#Publication gates`: ten gates (V1-V9, V13) are mandatory;
V10-V12 conditional.

## Which sections are mandatory

`MANDATORY_GATE_IDS` (gates.ts:319-330): V1, V2, V3, V4, V5, V6, V7, V8, V9,
V13. `STRICT_RELEASE_GATE_IDS` (334-348) additionally requires V10, V11, V12.

## What the agent sees

`farmbench publish`/`validity` prints the `PublicationGateResult`, including
`evidenceComplete` and the report's per-gate evidence strings
(`src/farmbench/cli.ts:275-306`). The `--collect` artifact includes `missing`
and `report`. There is no tool that lists mandatory ids in-game; they come from
the docs/source.
