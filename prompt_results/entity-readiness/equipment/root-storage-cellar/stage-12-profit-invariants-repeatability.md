# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through building cost, loading labour, ventilation, frost protection, repair, 1-12% per-30-day cwt loss, grade haircuts and cellar resale. Repeat a second storage year to prove cure, storability, condition and frost memory are durable; prove guard paths fail safely. Confirm the store, its lots and receivables survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); stored ordinals are absolute (`storedYearIndex*365 + storedDay`), so decay carries across the year | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (3336); `StorageObservation` 1569-1630 | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry` (147); build/repair/sale post once | source-verified |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1320); structures 454-490/826; inventory 805-812 | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121); storage-state invariants | source-verified |
| Guard paths | overfill, grain-into-root refusal, unsafe entry, frost, failed asset (partial) | source-verified |
| Second year | Structural: lot storability, stored ordinals, condition, prep/clamp stamps persist | source-verified |
| Profitability | No run executed (seed `rc-audit-2026`, ruleset `standard`, 365 recorded only) | not verified |

## Economics (source-derived)

- Build cost is `cwt-equivalent at 60 lb/bu * calibrated bin capital band per bu` (storage-logistics.ts 166-200), plus 4 owner hours.
- A 1,000 cwt store (50 short tons) holds roughly 50 t of potatoes; a 1% monthly loss difference is ~500 cwt/year, so the prep/condition multipliers dominate the economics.
- Frost protection and ventilation are the controllable risk levers; the caller-reported condition readings (RC-05) can currently eliminate the downside without cost.
- **Not established** without a played season.

## Notes

- Technical and economic results are reported separately; no reference or seed-1 profitability is assumed.
