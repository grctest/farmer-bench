# Stage 06 — Live path versus advisory — compost windrow

Gate classification: **Executed Pass** for the three live functions; **helpers Partial (F-11)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: all three live through `manage_manure` | `tools/registry/manure-storage.ts:139-191` |
| source-verified: Night cure | `manure-storage.ts:411-438` at `finance-system.ts:147` |
| source-verified: real soil delegation | `manure-storage.ts#applyFinishedCompost:678` → `soil-amendments.ts#applySoilAmendment:99-160` |
| source-verified: no-call reconciliation helper | `manure-storage.ts#manureReconciliation:297-316` |
| source-verified: re-export-only storage-safety helper | `waste-system.ts#manureStorageSafe:266-282`, `public/engine.ts:622` |

## Full implementation trace

Public tool/action: `manage_manure action:pile|turn|apply`.

Schema/registration: one entry; no placeholder or shadow registration.

Availability: host facility feedstock and windrow state.

Handler → engine mutation: build/turn/apply all mutate `extendedSystems.manureStorage` and (for apply) fields/ledger.

Scheduler/Night: curing runs Nightly; no scheduler work order binds turning labour.

Observation/alert: status and cured alert.

Ledger/NAV/settlement: only apply posts; windrows have no NAV value.

Invariants: windrow shape validated each tick.

Evidence class: source-verified; no runtime probe.

## Conclusion

`buildCompostPile`, `turnCompost` and `applyFinishedCompost` are genuinely live and reach soil amendments; the documented reconciliation/safety helpers are not part of any production loop and are not credited.
