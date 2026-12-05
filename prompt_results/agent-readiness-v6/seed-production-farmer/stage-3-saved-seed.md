# 99 Stage 3 — Saved seed

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**. SP-01 still reproduces.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `order_input` mints saved-seed lots (`savedSeed` → `traitLicensed:false` default, `input-market.ts:521-574`); `plant_field`/`activate_work_order` enforce |
| Reachable | **Fail (state path bypassable)** | Activation's flag form trusts the caller: `plantingBlocked(input.usedSavedTraitSeed === true \|\| input.savedTraitSeed === true)` (`registry-work-order-activation.ts:656-670`) — omitting both flags (and not naming the lot) bypasses it. The named-lot path is state-derived (`seedLot.traitLicensed === false`, :678-690; planting twin `registry-work-order-planting.ts:941-953`) |
| Executed | Partial | Named unlicensed lot: fine posts and planting refuses `LICENSE_REQUIRED`. But `postStewardshipFine` (`specialty-contracts.ts:612-639`) has **no per-lot once-key** — every retry re-posts 50,000c; the dispatcher commits the fined state even on refusal (`dispatcher.ts:1743`), so retries compound. Specialty settle repeats the same pattern via `postLicenceFine` (`markets-specialty.ts:219-237,874-882`) |
| Effective | Partial | A correct agent is blocked and fined once per attempt; a bypassing agent (unnamed lot / omitted flags / caller-forged `traitLicensed:true` at order, SP-06) is never fined |
| Observable | Partial | Refusal names `relicense_seed` as enabling tool — which is itself unreachable (stage 4, SP-04) |
| Settled/durable | **Fail** | Repeat fines are durable cash losses with no idempotency record on the lot |
| Repeatable | Fail | Retry loop: plant → fine → refuse → plant → fine… (failure lock after 3 identical calls limits, but does not refund, the first three) |

Trace: `order_input(savedSeed)` → `mintOrderedSeedLot` → inventory seed lot → `plant_field(seedLotId)` / activation → `stewardshipAudit`/`postStewardshipFine` → ledger `fines`/`cash` → refusal.

Finding: SP-01 (High), SP-06 (Medium).
