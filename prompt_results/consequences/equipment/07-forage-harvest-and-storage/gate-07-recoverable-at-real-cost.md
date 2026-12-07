# Gate 7 — Recoverable at real cost

Verdict: **Partial**.

| Recovery | Reachable | Cost | Symbol | Evidence |
|---|---|---|---|---|
| Re-bale / move storage | yes | forage costs | `baleForage` (`src/farmbench/engine/forage.ts:1282`) | source-verified |
| Test | yes | `FORAGE_TEST_COST_CENTS` | `testForageLot` (`:1329`) | source-verified |
| Sell/feed | yes | market | `sell_forage`/feed path | source-verified (referenced in notice) |
| Repair machine | yes | repair quote | `repair_machine` (`tools/registry/machinery-repair.ts:47`) | source-verified |
| Clean dust (combustion structures) | **no live caller** | cleanup constant | `cleanStorageStructure` (`engine/infrastructure-assets.ts:2103`) | source-verified |

The dead `cleanStorageStructure` means the N8 recovery ("cleanup cost and isolation post once") cannot be exercised by an agent; this is finding F1.
