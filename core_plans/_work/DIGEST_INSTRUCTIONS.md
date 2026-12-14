# Digest instructions (context compression for the core plan synthesis)

You are compressing FarmBench audit result sets into a digest that a synthesis
agent will use to write development plans. You are READ-ONLY on the repo: do not
modify source, tests, catalogs, configuration, lat.md, or any report. The only
file you write is your assigned digest under `core_plans/_work/digests/`.

## Inputs
- Your chunk is one entry in `core_plans/_work/chunks.json`, looked up by chunk id.
  Each entry lists audit directories relative to `prompt_results/`.
- For every audit in your chunk read `prompt_results/<audit>/findings-and-fixes.md`.
  Read `README.md` or `verification.md` only when the findings file is missing
  severity/context you need. Do not read every stage doc - that defeats the purpose.
- Optional context: `lat.md/` implementation-map docs by direct read if needed.

## Output
Write `core_plans/_work/digests/<CHUNK-ID>-<theme>.md` with EXACTLY this shape:

# Digest <CHUNK-ID> - <theme>
Scope: <n> audits (<families>). Severity totals: C<x> H<x> M<x> L<x> I<x>.
Audits digested: <comma-separated short names>

## Clusters
### K1. <cluster title> (severity mix; X findings across Y audits)
- Root cause: <one to three sentences explaining the shared engine defect>
- Modules/files: <module names and the most-cited file#symbol entries>
- Representative findings: `<audit>#<finding-id>` - <title>; `<audit>#<id>` - <title> (max 4)
- Fix sketch: <what to change, at file/symbol level>
- Acceptance: <positive regression>; <negative regression>
- Priority: P0|P1|P2 - <why>

(repeat for every real cluster, most severe/actionable first; merge duplicates
aggressively - one cluster per underlying defect, not per report)

## Cross-cutting root causes
- <name> - <which clusters/audits it affects>

## Backlog overlap hints
- <module or theme> - likely overlaps CORE_BACKLOG modules: <names>

## Context notes
- <richest audits, stale claims marked resolved, audit inconsistencies, items
  needing owner decisions>

## Rules
- Keep the digest 120-220 lines. Dense, no filler, no per-audit narration.
- Never invent evidence. If a finding is unlabelled or unverifiable, say so.
- Preserve exact finding ids and audit paths for the representatives.
- Group by underlying defect, not by prompt family; a defect that appears in
  8 audits is ONE cluster with 8 evidence refs.
- Distinguish source-verified defects from "not re-probed" runtime claims.
