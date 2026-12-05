# Stage 4 — Rinsate

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Aspect | Mechanism | Persisted state | Ledger | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|
| Legal default | registry: `legal = input['legal'] !== false` (absent ⇒ legal) | record legal:true | 1,500c disposal cost | `tools/registry/sprayer-hygiene.ts` rinsate case; `engine/sprayer-hygiene.ts#disposeRinsate/#RINSATE_DISPOSAL_COST_CENTS` | source-verified | Pass |
| Legal effect | drains that machine's tank via `withoutMachineResidue` (other machines untouched); contamination debits remain (field already sprayed) | residue cleared, record appended | crop_protection/cash 1,500c once | `disposeRinsate:746-771` | source-verified | Pass |
| Illegal path | `legal:false` ⇒ seeded detection roll 25% (coordinate `'rinsate'` — same roll for every machine that day), fine 25,000c if detected; residue **left in place** either way | record legal:false, detected flag | cost 1,500 + fine 25,000 if detected — **undetected illegal costs exactly the legal price** (L36-L2) | `disposeRinsate:721-735` | source-verified | Partially |
| Idempotency / caps | one disposal per machine/day via `RINSE-<yr>-<day>-<machine>` (`ALREADY_CONTAINED` replay); lifetime cap 24 records ⇒ `RECORD_CAP_EXCEEDED` forever after (no eviction) | rinsate list | cash gate: cash ≥ cost+fine(actual detected) else INSUFFICIENT_FUNDS, nothing recorded — retry after earning works | `disposeRinsate:711-720`; `rinsateRecordIdFor` | source-verified | Partially — cap deadlock L36-M2 |
| Schema aliases | `legal` boolean is a documented handler key; default-legal verified in registry code. Per prompt notes, historical alias gaps L-36-5/L-36-7 are fixed and not re-reported; no alias gap re-derived here. | — | — | registry rinsate case | source-verified | Pass |

## Trace

Recovery paths: insufficient funds ⇒ rejection with state unchanged (record not appended, residue intact) — retry next round/day works. Record-cap rejection is **not** recoverable (L36-M2): after 24 lifetime disposals every further call — legal or illegal, any machine — returns RECORD_CAP_EXCEEDED, while the tank-residue gate keeps refusing incompatible loads whose only lawful clears are cleanSprayer (still available, 4,000c) — so the persona retains a path via clean, but legal rinsate disposal itself dies permanently. Boom-spill records by contrast evict via slice(-24), proving the eviction pattern exists in the same module.

Detection economics note (L36-L2): because the 1,500c cost is charged on both paths, illegal disposal is never cheaper than legal — the "cheaper illegal path" described in lat.md does not exist in current amounts; undetected illegal ≡ legal price with residue retained (strictly worse). Detection roll sharing one coordinate per day means a farm disposing illegally from five machines in one day gets five identical outcomes.

## Gate verdict: Partially functional
