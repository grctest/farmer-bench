# Stage 10 — Byproducts and pond aftermath

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding FP-03 (residue seam).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Post-harvest mud/residual feed/nutrient value persisted or safely excluded | `animal-enterprises.ts:112` (`residueLb`), `:899` | source-verified |
| Mass balance: fingerlings+feed in, fish+mortality+residue out | `animal-enterprises.ts` (stock/growth/mortality/harvest paths) | source-verified |
| `assertStateInvariants` catches negative stocks/duplicate pond IDs | `state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** pond status shows residue; no full land-application nutrient credit for pond mud.
- **Registration/availability:** pond tools require pond record.
- **Handler:** harvest retains bounded `residueLb` (`:112`, `:899`); mortality disposal posted (`:558`).
- **Engine mutation:** residue persists on pond; pond capital kept once.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** pond/residue state; `state/invariants.ts:104`.
- **Observation/alert:** aftermath/residue in `buildObservation`.
- **Ledger/NAV:** pond capital once; no double-counted nutrient credit.
- **Exact symbols:** `residueLb` `animal-enterprises.ts:112`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Mass balance consistent (pass). Residue is a bounded safe exclusion, not a full nutrient credit (FP-03, low). No negative/duplicate stock (pass).
