# Stage 8 - Labour, energy and packaging costs

**Prompt claim.** Verify per-batch labour, cooling energy and packaging are posted through `postLedgerEntry` from persisted batch size and published rates, that costs recur on live ticks or per batch, and that `scoreFarmRun`/`computeNav` include them. Check a caller cannot supply a zero-cost label.

**Stage verdict: Partial.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Bench labour posted | `postharvest.ts:527-531` computes, `:600-616` posts `labor` debit / `cash` credit | source-verified | PASS (posting) / FAIL (unit, FG-04) |
| Published bench rate | `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` (`:193`) | source-verified | PASS |
| Bench energy posted | `energyCents = 2 x consumedKg` (`:533`), posted `utilities` debit / `cash` credit (`:616-620`) | source-verified | PASS |
| Bouquet labour posted | `value-added-processing.ts:847-852`, ledger `:915-934` | source-verified | PASS (posting) / FAIL (unit, FG-04) |
| Published value-added rate | `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:404`) | source-verified | PASS |
| Bouquet energy posted | `480c`? no - 60c/kg for bouquet (`:160`), computed `:853`, posted in the same entry | source-verified | PASS |
| Packaging cost posted from source truth | `packaged ? round(consumedKg x 3) : 0` (`:854-856`), included in the ledger entry (`:915-934`); schema admits `packaged` (`input-schema-fallbacks.ts:249`) | source-verified | PASS (value-added only) |
| Bench packaging cost | none - the bench has no packaging concept | source-verified | **ABSENT - FG-05** |
| Costs recur per batch | every `process_*` call posts its own costs; no standing charge | source-verified | PASS |
| `computeNav` includes the capital asset | `scoring.ts:824-831` (structures) | source-verified | PASS |
| Caller cannot supply a zero-cost label | no labour/energy/cost argument is read; only `packaged` selects a real (higher) cost | source-verified | PASS |

## Trace

Both processors debit the real cost accounts and credit cash for the computed amount, then debit inventory and credit `other_income` for the post-harvest premium. `computeNav` does not add the expense accounts (they are already reflected in cash), it only counts the capital structure. The labour formula divides a per-minute constant by 60, so the posted amount is 60x too small (FG-04); a caller has no argument that can reduce it further.

## Findings

- FG-04 (High): per-minute labour rate divided by 60.
- FG-05 (Medium): no packaging step or cost on the grading bench.
