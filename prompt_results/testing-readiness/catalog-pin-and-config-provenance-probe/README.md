# Catalog-pin and configuration-provenance probe

Audit for `prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md`. Re-derived from the current tree and runtime-probed on 2026-12-29 with fixed seed `1` and the shipped catalog (`catalog.hash = 052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`). No live model provider was invoked.

## Verdict

**PASS on the core comparability guarantee, with follow-up findings.**

- No silently repinned run was observed: `restoreRun`, `createSession`, manifest verification, and replay all refuse a mismatched catalog hash.
- A real catalog-file swap mid-season cannot reprice a live session and causes replay/resume to fail closed.
- Every behaviour-affecting configuration field tested forces a separate leaderboard identity through `buildLeaderboard`.
- Two provenance-hardening gaps remain: `verifyRunManifest` accepts a tampered observability label when the state lacks the non-enumerable provenance seam, and `createRun` trusts a caller-supplied `catalog.hash` without recomputing it.
- One unrelated current-tree blocker was found while building a real scored card: `scoreFarmRun` returns `fieldTileNavCents` / `npcCapacityAdjustmentCents`, which are missing from `NavBreakdownSchema`, so `createRunResultRecord` rejects live score breakdowns.

## Check matrix

| Check | Verdict | Evidence class |
|---|---|---|
| Pin at creation (`createRun` records hash; restore/session refuse mismatch) | PASS | runtime-probed |
| No hot swap of a live run | PASS | runtime-probed |
| Configuration reflected in provenance / separate comparison row | PASS (board), partial (manifest) | runtime-probed + source-verified |
| Publication gate cannot mix differently configured runs | PASS at board builder; full gate not run | runtime-probed + source-verified |
| Replay uses the pinned catalog | PASS | runtime-probed |
| Manifest label tamper | GAP (F-02) | runtime-probed |
| Caller-supplied catalog hash trust | GAP (F-03) | runtime-probed |
| Live score card schema | BLOCKER (F-01) | runtime-probed |

## Report contents

- [01-catalog-pin-at-creation.md](01-catalog-pin-at-creation.md)
- [02-no-hot-swap.md](02-no-hot-swap.md)
- [03-config-in-provenance.md](03-config-in-provenance.md)
- [04-publication-gate.md](04-publication-gate.md)
- [05-replay-uses-pin.md](05-replay-uses-pin.md)
- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Design basis read from `lat.md/provenance-integrity.md`, `lat.md/validity.md`, `lat.md/runner-internals.md`, `lat.md/design-decisions.md`, and `README.md`.
- Source checked against the current `src/` tree at the cited symbols.
- Runtime probe executed against an isolated copy of `src/farmbench` under `/tmp` so the repository catalogs were never modified.
- Evidence classes used: `runtime-probed` (fixed-seed execution) and `source-verified` (code/doc inspection).

`prior/` and `probes/` were not present in this report folder and were not touched.

