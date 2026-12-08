# Findings and fixes — identity-preserved / malting-barley contract grower

Ranked Critical/High/Medium/Low. Source-verified unless labelled. Runtime not re-probed.

## F25-01 (Low) — `specialtyContractDeadlines` has no caller; `namedDeadlines` duplicates it

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines` (line 102); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 554-571).
- **Why:** the prior Medium finding said signed specialty deliveries never appeared because `namedDeadlines` scanned only `state.market.contracts`. In current source `namedDeadlines` also iterates signed specialty contracts and pushes `specialty:delivery:<id>` with enabling tool `settle_specialty_contract`, so the agent-visible defect no longer reproduces. The registry helper `specialtyContractDeadlines` is still uncalled (only its definition matches a repo-wide grep), so it is dead duplicated logic that can drift from the live scanner.
- **Exact fix:** either make `namedDeadlines` call `specialtyContractDeadlines` (single source of truth) or delete the helper. Do not keep two deadline derivations.
- **Positive regression:** a signed, unsettled specialty contract appears once in the observation deadline list with `enablingTool: settle_specialty_contract`.
- **Negative regression:** a settled contract, or one with no delivery day, produces no deadline; no duplicate id is emitted when both paths exist.
- **Re-verified:** `observe-alerts.ts:553-571` iterates `signedSpecialtyContractsFor(state)` and pushes `specialty:delivery:<id>` with `enablingTool: settle_specialty_contract`; `specialtyContractDeadlines` is defined at `markets-specialty.ts:102-126` and has no caller anywhere in `src/farmbench` (source-verified). The prompt's "namedDeadlines scans only state.market.contracts" note is stale.
- **Fix assessment:** Valid. Prefer making `namedDeadlines` call `specialtyContractDeadlines` (one derivation) over deleting the helper, since the helper also computes `daysUntil` and is already exported for the scan.

## F25-02 (Low) — documented implementation-map files are missing

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** the brief names them as the current map, but they do not exist under `lat.md/`, so an agent following the brief spends turns on missing references.
- **Exact fix:** restore the files or update the brief/AGENTS contract to current names.
- **Positive regression:** every referenced map file resolves.
- **Negative regression:** `lat check` reports a broken wiki link for a missing target.
- **Re-verified:** the `lat.md/` listing still contains none of the four files (source-verified; directory listing).
- **Fix assessment:** Valid but prefer updating the brief/read list to existing docs (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation` content now lives elsewhere) over restoring four stale maps.

## Notes on prior findings

- Prior **F25-01 (Medium)** is reclassified to **Low**: the observation gap is fixed in source; only the dead helper remains.
- No Critical/High/Medium defect was established in this source pass. This is a statement about what was verified, not a runtime guarantee.

---

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) — Settled specialty deliveries leak their scheduled item because of a prefix mismatch
- **File/symbol:** `src/farmbench/tools/registry/markets-specialty.ts` - signing creates `SPEC-DELIVERY-${contract.id}` (`:518-536`), settlement removes only ids starting with `SPEC-DELIV-` (`:1842-1852`).
- **Why:** `'SPEC-DELIVERY-...'.startsWith('SPEC-DELIV-')` is false (the next character is `E`, not `-`), so the delivery item added at signing is never removed when the contract settles. `applyDeliveryWindowMisses` ignores it only because it carries no quantity (`market-system.ts:893-897`), so it is inert but accumulates in `state.scheduled` for the rest of the run and clutters status output.
- **Fix:** Remove the contract's scheduled item by exact id (`SPEC-DELIVERY-${contractId}`) at settlement, or rename the signing id to the `SPEC-DELIV-` family with an explicit kind field.
- **Positive regression:** sign, settle, then read scheduled -> no `SPEC-DELIVERY-` entry for that contract remains.
- **Negative regression:** a direct-sale `SPEC-DELIV-` reservation for another buyer is not removed by that settlement.

---

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F25-01 | Confirmed (Low) | Observation defect fixed; dead helper remains (`markets-specialty.ts:102-126`) |
| F25-02 | Confirmed (Low) | Four prompt-named `lat.md/` docs still absent |
| NEW-01 | New (Low) | `SPEC-DELIVERY-` scheduled item never cleaned at settlement |

Verdict: unchanged - Partially functional; economic result not established.
