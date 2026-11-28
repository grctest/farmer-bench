# Stage 09 — Profit, invariants and repeatability — freezing line

**Stage verdict:** Not verifiable economically (source mechanics source-verified)

Capital 5,600,000¢, labour/energy cost, spoilage and the 1,500¢/kg register price are source-present; realised profit and a second-season replay are not established without a runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| NAV contribution | `engine/scoring.ts#computeNav:540-610` | source-verified | PASS — inventory and structures buckets include finished lots and line structures exactly once. |
| Cash single-post | `engine/value-added-processing.ts#buildProcessingLine:522-555 / #processValueAddedBatch:723-742` | source-verified | PASS — each build/batch posts once; cash recomputed from ledger. |
| Tick survival | `engine/tick.ts#runTick / engine/state/invariants.ts#assertStateInvariants` | source-verified | PASS-ish — source-level invariants cover cash/lots; no runtime replay was run. |
| Economic result | `PROCESSING_LINES.salePriceCentsPerKg` | source-verified | NOT DEMONSTRATED — register price is provisional (`lat.md/crop-operations.md:74-76`); realised channel price and payback require runtime evidence. |

## Complete trace

1. Public tools for a full loop: `build_processing_line` → (raw lot acquisition) → `process_value_added_batch` → `get_value_added_status` → `sell_direct`/`sell_product`.
2. Registration/availability: all registered and provider-visible; `sell_product` livestock-gated (VF3); produce lines redirect to `sell_direct`.
3. Handler/engine mutation chain: capital debit → transformation cost debit → finished lot → sale credit; each step keyed to a unique id so a replay cannot double-post.
4. Scheduler/Night: `advanceProcessingNight` (via `labor-system.ts:691`) applies dated spoilage; capacity counters reset on `processedDayKey` day change.
5. Persisted state/invariants: lines ≤ 6, batches ≤ 24, integer kg, one line per kind, one batch per source lineage, non-negative cash, ledger-balanced write-downs, NAV includes the structure and lot once.
6. Observation/alert and ledger/NAV: status discloses register revenue (estimate only, VF1); settlement posts cash/crop-sales. Repeatability across a second season is source-plausible but `runtime-probed` is absent, so economic viability is explicitly **not demonstrated**.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
