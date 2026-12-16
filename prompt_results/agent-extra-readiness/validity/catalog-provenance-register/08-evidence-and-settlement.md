# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce observable evidence that registers gate constants?

**For the source register: yes, at load. For the provisional register: only in
the calibration report (source-verified).**

- A fixed-seed season cannot even start with a missing required source constant: `buildCatalogBundle` throws (loader.ts:363-367).
- The bundle hash (which includes both registers) appears in run provenance and in every manifest's `catalogHash`, so an operator can compare a run against the register state.
- `evidenceStatusReport` tallies provisional/sourced/verified/operator-supplied and is surfaced in `get_observation`; all 95 rows have no URL and none is verified, with 17 operator-supplied (`lat.md/provenance-integrity.md#Cross-linking`).
- `provenanceGapReport` reports coverage plus provisional gaps and excludes the 17 documented operator rows.

## Settlement

Register checks post no cash and change no farm state. Their consequence is
whether a bundle (and therefore a run) can exist, and whether the calibration
release step passes. Both are observable; neither is part of the agent's
in-season tool surface beyond the advisory observation fields.
