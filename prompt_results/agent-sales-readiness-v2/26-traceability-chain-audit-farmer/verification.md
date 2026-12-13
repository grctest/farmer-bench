# Verification - 26 traceability chain audit

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `README.md`.
- `src/farmbench/engine/chain-audit.ts`, `food-safety.ts`, `community.ts`, `verification.ts`, `value-added-processing.ts`, `observe.ts`, `observe-views.ts`, `scoring.ts`, `lifecycle-chains.ts`.
- `src/farmbench/tools/registry/foundation.ts`, `food-safety-residue-lab.ts`, `w3-read-tools.ts`, `quotes.ts`, `community.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `registry-apiary-harvest.ts`, `registry-livestock-followups.ts`, `src/farmbench/runner/conduct.ts`.

## Checks that passed (source trace)

- `recordChainAudit` is exposed and persists bounded, state-derived records (stage 2).
- `chainAuditReport` has real readers: honey donation gate, verification clean-audit credit, conduct score (stage 4).
- `traceabilityComplete` is a hard gate for residue-tested animal products, finished goods and donation outlets (stage 3).
- Lineage affects the residue outcome through the foreign-matter branch (stage 5).

## Checks that failed

- Chain report ignores the year (M1).
- Record tool reports the requested status (M2).
- Failed residue result is permanent with a wrong repair hint (M3).
- Grain spot sale ignores lineage (M4).

## Environment limitations

- No runtime probe: fixed-seed foreign-matter draws and dollar amounts were not measured.
- `lat search` returned no results; sections were found by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
