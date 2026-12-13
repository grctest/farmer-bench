# Stage 1 - Orientation

Question: does the agent see which nine sections are mandatory?

## What works

The docs state the contract: `buildValidityEvidence` maps supplied inputs onto v1-v13 keys and omits absent sections; `validityEvidenceComplete` requires a publishable report with every mandatory gate id present by default; `missingEvidenceSections` names every failing gate id (`lat.md/validity-evidence.md:69-71`). Publication gates describe V1-V9 plus always-on V13, with V10-V12 conditional (`lat.md/validity.md:7-11`, `:73-75`). The mandatory set is code-defined as V1-V9 and V13 (`src/farmbench/validity/gates.ts:287-298`), which is ten ids, not nine - the docs' "nine" is the legacy count preserved by `requireAllGates: false` (`src/farmbench/validity/evidence.ts:374-383`).

## What is broken

The "nine sections" wording is stale relative to the mandatory ten (V1-V9 + V13). An agent reading only the docs may believe V13 is optional or that nine is complete.

## Fix

Update the docs to say V1-V9 plus V13 are mandatory (V10-V12 conditional), and name the ids in the CLI help.

Runtime: not re-probed.
