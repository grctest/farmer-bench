# Stage 7 — Probe (missing documents and forged marks, seed 1)

**Probe intent.** Sell with missing documents and with forged caller identity marks; confirm rejection names the enabling tool.

**Observed this run (runtime-probed).** Seed-1 `settle_specialty_contract` with no arguments returned `{"ok":false,"code":"UNKNOWN_LOT","data":{"reason":"specialty settlement requires a lotId"}}` before any ledger write. `get_specialty_terms` returned `OK` with the 13 programme ids. A full missing-document/forged-mark counterfactual cannot be staged from the fresh seed-1 tool surface alone (no stamped lot exists until `sign_specialty_contract` → `sample_lot` → document filing runs in season), so those branches are **source-verified** rather than observed: `markets-specialty.ts:693-700` (`UNKNOWN_PROGRAMME`, `enablingTool: get_specialty_terms`), `:1181` (gate re-check), `:1247-1259,1429-1452` (gate failures with enforcement codes).

**Resolved.** The prior "probe blocked by EIO" finding is gone: runtime works and the tool is reachable. The remaining gap is scenario coverage, not runtime availability.

**Fix.** Extend the committed scenario (stage 8) with a missing-document counterfactual and a forged-mark attempt; assert `DOCUMENT_MISSING`/gate code and that `ignoredArgs` reports the forged keys.

Grounding: `lat.md/testing-readiness.md`, `lat.md/agent-readiness.md`, `lat.md/provenance-integrity.md`.
