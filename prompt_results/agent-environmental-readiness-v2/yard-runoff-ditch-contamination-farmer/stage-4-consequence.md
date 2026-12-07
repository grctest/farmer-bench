# Stage 4 — Consequence

Question: does a contamination event or neighbour complaint follow from the computed share,
with a specific enabling tool?

Verdict: **Not functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Computed risk | `yardRunoffRouting.contaminationRisk` (`src/farmbench/engine/tile-drainage.ts:699-702`) | source-verified |
| Consumer | `effects.yardRunoff.routedToDitch` only (`automation.ts:321`) | source-verified |
| Notice | `YARD_RUNOFF_TO_DITCH` (`automation.ts:373-390`) | source-verified |
| Risk discarded | `contaminationRisk` is not read by any caller (grep) | source-verified |
| Compliance violation | `manure_runoff` violations are written only by manure application/storage (`tools/registry/manure.ts:522-629`, `manure-storage.ts:1031`) | source-verified |
| Community complaint | `causalComplaintSignals` derives runoff from field erosion or `manure_runoff` violations (`community.ts:1026-1037`) | source-verified |
| Enabling tool | none for yard containment | source-verified |
| Ledger/NAV | no posting from yard routing | source-verified |

## Per-stage trace

- Tool/schema: no tool to file or fix a yard runoff contamination.
- Handler: the routing result is reduced to a boolean; the risk number is dropped.
- Engine mutation: a notice is appended; no violation, no incident, no ledger entry.
- Night caller: same.
- Persisted state: no contamination record.
- Observation: a generic notice without an enabling tool (`automation.ts:386-387` sets no
  `enablingTool`).
- Ledger/NAV: nothing.
- Evidence class: source-verified.

## Notes

- Even when routing is enabled (only possible from a direct engine call), nothing priced
  happens. This is F78-2 (High): the consequence leg is notice-only.
- The neighbour-complaint machinery for runoff exists and works from other sources
  (`community.ts:1026-1037`), so the missing piece is the yard→violation write, not the
  complaint system.
