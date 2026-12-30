# Stage 4 — Rinsate

**Goal:** `manage_sprayer action=rinsate` (`M/A/E`) — legal paid disposal vs illegal seeded detection/fine, bounded records, unique IDs, cash/ledger posting, recovery after insufficient funds or record-cap rejection, default `legal` and alias/schema parity.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days; no dispatcher probe. Evidence class: `source-verified`.

## Public surface trace

| Gate | Tool / schema | Handler | Engine mutation | Persisted / invariants | Observation | Ledger |
|---|---|---|---|---|---|---|
| Rinsate disposal | `manage_sprayer action=rinsate`; keys `machineId`/`machine_id`, `legal` | `disposeRinsate(state, machineId, input['legal'] !== false, clock, seed)` | appends `RinsateRecord{id, machineId, yearIndex, day, legal, detected, costCents, fineCents}`; when `legal === true` also strips that machine's residue via `withoutMachineResidue` | `id = RINSE-<year>-<day>-<machineId>`; same-day replay → `ALREADY_CONTAINED`; FIFO slice `MAX_RINSATE_RECORDS = 24`; `NOT_FOUND` with `enablingTool: 'manage_sprayer register'` when seam/machine absent | no dedicated alert; status reports `rinsateRecords` count | `crop_protection` debit / `cash` credit `RINSATE_DISPOSAL_COST_CENTS = 1500` + `fineCents` |

## Behaviours verified

| Check | Result | Evidence |
|---|---|---|
| Default `legal` behaviour | `input['legal'] !== false` → true when omitted or any non-`false` value; only the literal boolean `false` selects the illegal path | `source-verified` |
| Legal path cost | 1,500 c, cash-gated before mutation | `source-verified` |
| Illegal path detection | `bernoulli(0.25, seed, 'spray.hygiene', day, 'rinsate', 0)`; detected → 25,000 c fine plus 1,500 c fee | `source-verified` |
| Unique ID per machine/day | `rinsateRecordIdFor`; replay rejected with `ALREADY_CONTAINED`, no double charge | `source-verified` |
| Bounded records | `slice(-MAX_RINSATE_RECORDS)` keeps FIFO history; ledger retains durable spend | `source-verified` |
| Recovery after insufficient funds | `INSUFFICIENT_FUNDS` before recording or paying; retry succeeds after funds arrive | `source-verified` |
| Recovery after cap | FIFO drop keeps new disposal possible (cap never bricks the tool) | `source-verified` |
| Illegal disposal keeps residue | yes — only `legal` clears residue, so a pending changeover refusal persists | `source-verified` |
| Alias parity with exported schema | `machineId`/`machine_id` and `action`/`verb` admitted by validation; `verb` missing from provider schema (SH-11); `legal` is untyped JSON-schema (`not: {type: 'null'}`), so a caller string `"false"` would be read as legal (SH-11) | `source-verified` |
| Fine accounting | no compliance violation record is written on illegal detection; only cash fine | `source-verified` |

## Stage verdict

**Fully functional (source).** Legal/illegal disposal, seeded detection, fixed cost, fine, idempotent record ids, cap and cash-recovery paths all exist and post balanced ledger entries. The residual risk is schema typing of `legal` (SH-11), not the mechanic.

## Relevant source symbols

`src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` · `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` · `#rinsateRecordIdFor` · `#withoutMachineResidue` · `#RINSATE_DISPOSAL_COST_CENTS` · `#ILLEGAL_RINSATE_FINE_CENTS` · `#RINSATE_DETECTION_PROBABILITY` · `#MAX_RINSATE_RECORDS`
