# Stage 11 - Byproducts and hive value

**Verdict: partial.** A split creates a genuine daughter colony record with its own id, population, health, mite load and value, and the shared invariants reject duplicate colony ids and negative colony values. No manure-style stream is fabricated for bees. But hive value in the ledger is never reconciled against colony `valueCents` (HB-08), and the split-recovery gate is dead (HB-02).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Split writer | `registry-livestock-bees-actions.ts#manageBeesSplit` (`:977-1218`) | source-verified | daughter gets half population/honey/syrup/deficit and proportional value; `queenStatus:'queenless'`; parent keeps the rest; high-water persisted
| Split readiness | `apiary-gates.ts#splitGate` - queenright, ≥10,000 pop, ≥50 health, no withdrawal, ≥5 kg syrup, recovery, season | source-verified | recovery blocker cannot fire (HB-02)
| Split supply | `colony-split` product lot required, 6,000¢ catalog | committed-artifact | one lot per split
| Products | `animals.json` bees `products:["honey_extracted","pollination"]`, `daily_manure_kg_per_head:0` | committed-artifact | honey + pollination only
| Manure facility | `animals.json` `facility_apiary_yard` (`species_id:"bees"`, `stage:"apiary_not_regulated"`, `design_head_capacity:0`) | committed-artifact | zero-capacity registration, no manure stream
| Apiary NAV | `src/farmbench/engine/scoring.ts#computeNav` apiary bucket = Σ `valueCents` (`:805-808`), haircut 0.85 forced (`:1050-1092`)
| Ledger reconciliation | none - the `apiary` ledger account is never compared with Σ `valueCents` | source-verified | HB-08
| Id uniqueness | `invariants.ts:1383` includes apiary colony ids; high-water check `invariants-livestock.ts:626-638` | source-verified | duplicates rejected
| Value bounds | non-negative sweep `invariants.ts:1590-1597`; `valueCents` recomputed each tick from population/health/siting + syrup value (`bees.ts:1550-1557`) | source-verified | negative value rejected
| Double count | NAV sums each colony once; honey-grade bucket is separate from apiary bucket | source-verified | no double count in NAV

## Complete trace

- **Tool/schema.** `manage_bees action=split` (`colonyId`, `inventoryLotId`), `action=dispose_colony`, `action=sell_hive`.
- **Handler.** `manageBeesSplit`; removal through `bees.ts#disposeColony`/`#sellHiveColony`.
- **Engine mutation.** New `ApiaryState` appended; parent halved; `apiaryColonyHighWater` raised; inventory lot decremented; veterinary/inventory ledger entry.
- **Scheduler/Night caller.** The Night tick advances the daughter (queenless decline, no recovery cap until requeened) and recomputes both values.
- **Persisted state/invariants.** Colony ids unique, high-water ahead of ids, value/population/health/mite bounded, `queenStatus` closed set and recovery pairing.
- **Observation.** `inspect` lists both colonies; `get_apiary_quality` publishes `splitReady`/`splitBlockers`.
- **Ledger/NAV.** Split posts veterinary debit / inventory credit; the daughter's value is a reallocation inside the apiary bucket, so NAV is conserved to rounding (`floor` on the daughter, remainder to the parent).

## Stage findings

- **HB-08 (Medium):** the apiary ledger account holds a residual after a colony is sold or disposed below its 25,000¢ cost basis, and no invariant reconciles ledger balance to colony value.
- **HB-02 (High):** repeated splits with no recovery cooldown.
