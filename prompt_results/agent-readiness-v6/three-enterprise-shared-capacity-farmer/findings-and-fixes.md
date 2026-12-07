# Findings and fixes - three-enterprise shared-capacity farmer

Ranked.

## Counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

---

## F105-01 - Medium - source-verified

- File/symbol: `src/farmbench/engine/power-system.ts#advancePowerNight` (ledger post at lines 356-372); `src/farmbench/engine/scheduler/work-orders.ts#enterpriseId` (lines 427,608).
- Why: work orders already carry an `enterpriseId`, but the shared-asset cost (generator fuel, and the corresponding wear) is posted as one farm-level `utilities`/`cash` entry with no enterprise key. With three enterprises contending for the same generator/cooler, the farm total is right but no enterprise can see its own cost, so per-enterprise profit and "is this enterprise worth running" cannot be measured from the ledger.
- Exact fix: thread `enterpriseId` (or the consuming work-order id) into the shared-asset ledger postings and aggregate a per-enterprise cost view; e.g. post each enterprise's pro-rata share by installed load or by work-order hours, or add an `enterpriseId` memo field and expose a grouped readout. Keep the single physical fuel decrement.
- Positive regression scenario: three enterprises each run orders that draw the generator; the per-enterprise cost report sums exactly to the farm-level fuel ledger entry, and each enterprise's profit changes when its own load changes.
- Negative regression scenario: with one enterprise active, the whole farm-level fuel cost is attributed to it and the total is unchanged from today.

---

## F105-L1 - Low - source-verified

- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts` line 608 (`enterpriseId: input.enterpriseId ?? input.fieldId`).
- Why: when an order omits `enterpriseId`, it defaults to `fieldId`. Two distinct enterprises working the same field collapse into one round-robin queue key (`work-orders.ts:1489-1508`), so fairness between them is not enforced.
- Exact fix: require an explicit `enterpriseId` for multi-enterprise runs, or key the queue by `enterpriseId + fieldId` when enterprises share a field.
- Positive regression scenario: two enterprises on one field with equal priority alternate dispatches instead of one dominating.
- Negative regression scenario: a single-enterprise field keeps its current queue behaviour.
