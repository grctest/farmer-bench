# Findings and fixes — identity-preserved / malting-barley contract grower

Ranked Critical/High/Medium/Low. Source-verified unless labelled. Runtime not re-probed.

## F25-01 (Low) — `specialtyContractDeadlines` has no caller; `namedDeadlines` duplicates it

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines` (line 102); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 554-571).
- **Why:** the prior Medium finding said signed specialty deliveries never appeared because `namedDeadlines` scanned only `state.market.contracts`. In current source `namedDeadlines` also iterates signed specialty contracts and pushes `specialty:delivery:<id>` with enabling tool `settle_specialty_contract`, so the agent-visible defect no longer reproduces. The registry helper `specialtyContractDeadlines` is still uncalled (only its definition matches a repo-wide grep), so it is dead duplicated logic that can drift from the live scanner.
- **Exact fix:** either make `namedDeadlines` call `specialtyContractDeadlines` (single source of truth) or delete the helper. Do not keep two deadline derivations.
- **Positive regression:** a signed, unsettled specialty contract appears once in the observation deadline list with `enablingTool: settle_specialty_contract`.
- **Negative regression:** a settled contract, or one with no delivery day, produces no deadline; no duplicate id is emitted when both paths exist.

## F25-02 (Low) — documented implementation-map files are missing

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** the brief names them as the current map, but they do not exist under `lat.md/`, so an agent following the brief spends turns on missing references.
- **Exact fix:** restore the files or update the brief/AGENTS contract to current names.
- **Positive regression:** every referenced map file resolves.
- **Negative regression:** `lat check` reports a broken wiki link for a missing target.

## Notes on prior findings

- Prior **F25-01 (Medium)** is reclassified to **Low**: the observation gap is fixed in source; only the dead helper remains.
- No Critical/High/Medium defect was established in this source pass. This is a statement about what was verified, not a runtime guarantee.
