# Stage 6 — Live path versus advisory

## Scope

Verify `advanceManureStorageNight` is live and the stockpile is the cheapest capacity and that any documented-but-uncalled helper is honestly identified; a helper that is only re-exported is not an implemented loop.

## Live callers (source-verified)

| Helper | Caller | Class |
|---|---|---|
| `advanceManureStorageNight` | `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:184`) every Night | source-verified |
| `advanceWasteNightTick` | `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:237`) | source-verified |
| `sweepMmpDeadlines` | `settlementSweepsNight` (`lending-night.ts:173`) | source-verified |
| `structuresWearNight` (manure facility condition − 0.5 / 30 days) | `createFinanceSystem` (`finance-system.ts:155`) | source-verified |
| `manureStorageSafe` | freeboard alert (`manure-storage.ts:1193`) and `apply_manure` (`registry/manure.ts:620`) | source-verified |
| `manureReconciliation` | Night fill (`manure-storage.ts:565`), `daysToFull` (`:708`), `manureAlerts` (`:1208`), `manage_manure status` (`registry/manure-storage.ts:222`) | source-verified |
| `manureAlerts` | `buildObservationTail` (`observe-views.ts:7625`) and `manage_manure status` | source-verified |
| `mmpCadenceView` | `manureAlerts` (`:1218`), `manage_manure status` (`:254`), `manureReadinessObservation` (`observe.ts:5347`) | source-verified |
| `wasteCollectionDue` | `get_waste_status` (`registry/operations.ts:149-157`), re-exported by `operational-rule-helpers.ts` | source-verified |
| `manureFacilityNavValueCents` | `computeDetailedNav` (`scoring.ts:882`) | source-verified |

## Price ranking (source-verified)

| Kind | Capacity cost (¢/kg) | Overflow fine (¢) | 25,000 kg cost (¢) |
|---|---|---|---|
| `stockpile` | 0.4 | 8,000 | 10,000 |
| `lagoon` | 0.8 | 18,000 | 20,000 |
| `pit` | 1.2 | 12,000 | 30,000 |

`stockpile` is the cheapest capacity and has the smallest overflow fine, matching the prompt's intent.

## Zero-caller / re-export audit

- **STK-16 (Low):** `mmpOverduePenaltyCents` (`manure-storage.ts:1356`) has no production caller; its only caller is a unit test. The live readout is `mmpCadenceView(...).overduePenaltyCents`. It is a thin wrapper, not an implemented loop.
- `CONSTRUCTION_REVIEW_AU_THRESHOLD` (`compliance.ts`) has no production caller; the enforcing value is `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold` — a duplicate authority (prompt note M-05).
- `manureStorageFor`, `daysToFull`, `haulsForYear`, `dominantManureSpecies`, `manureFacilityRegistrationCostCents` all have live callers in the tool/observation layer.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | live path is driven by the Night composer; tool + observation reads |
| Reachable | Pass | no dead end in the main loop |
| Executed | Pass | all key helpers have production callers |
| Effective | Pass | night fill, waste sweep, MMP sweep, condition decay, NAV settle |
| Observable / recoverable | Pass | alerts and status read the same helpers |
| Settled / durable | Pass | ledger postings come from the live paths |
| Repeatable / economical | Pass | stockpile is cheapest; 24 haul cap is per year |

## Verdict

**Fully functional (source-only)** — the live path is real and the stockpile is the cheapest capacity; only one helper (`mmpOverduePenaltyCents`) is zero-caller and is honestly listed.
