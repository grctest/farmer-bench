# Stage 8 - Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that registers gate constants, or are they advisory?

## What works

The season report carries `catalogProvenance` (`src/farmbench/season/reports.ts:363`), so a published artifact can be tied to the register state at write time, and `writeSeasonReport` fails if registers drift between report build and write (`reports.ts:619-623`). The run snapshot also carries the catalog hash and rejects a mismatched catalog on restore (`src/farmbench/engine/facade.ts:262-265`). Operator evidence integrity has a real verifier (`src/farmbench/catalog/operator-evidence-integrity.ts:73`) exposed through `src/farmbench/public/ops-validity.ts:9`.

## What is broken

For the narrow question - do registers *gate* constants - the evidence is that they gate only the enumerated set. There is no observable output that says "this run used an untagged constant": `get_observation` exposes status counts and, only via an unreachable opt-in, gap ids (stage 1); the publication gate does not inspect catalog provenance (stage 7). A 365-day seed-1 year would therefore produce a report that *looks* provenance-backed while an untagged constant could have settled prices all season. The registers are load-bearing for the 88 required ids and advisory for everything else.

Additionally, all 94 source rows are URL-free and none is `verified`; 17 are operator-supplied by declared file hash. The hash proves file identity, not independent verification (`lat.md/provenance-integrity.md#Cross-linking#Operator evidence content hash`).

## Fix

Make the season report include a per-constant provenance census (constant id -> register status -> catalog path) and require it to be total before settlement; then a fixed-seed year's evidence would actually demonstrate gating rather than restate the register.

Runtime: not re-probed; no 365-day season was run.
