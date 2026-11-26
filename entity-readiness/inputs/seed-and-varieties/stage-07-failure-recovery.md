# Stage 7 — Failure modes and recovery — `seed-* / variety ids`

Seed guards are specific and non-destructive: unknown product/variety, crop mismatch, stock-out, refuge shortfall, insufficient inventory at planting, licence breach and duplicate consumption all expose recovery paths.

## Evidence matrix

| Failure | Evidence class | Status | Source |
|---|---|---|---|
| Unknown product/variety | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:157-159, :193-195 |
| Variety crop mismatch (corn_early exception) | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:196-212 |
| Stock-out / shortage | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:213-223; input-market.ts:580-636 |
| Refuge shortfall | source-verified | PARTIAL | src/farmbench/tools/registry/inputs.ts:308-325 (`SEED_REFUGE_SHORTFALL` notice, planting-side block) |
| Insufficient seed inventory at planting | source-verified | PASS | src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder:1233 |
| Licence breach / `LICENCE_REQUIRED` | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:519-530 |
| Duplicate consumption | source-verified | PASS | `consumeSeedInventoryForPlantOrder:1291`; stand cleared at harvest blocks replay |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `cancel_input_order`, `relicense_seed`, `plant_field`.
- **Registration/availability.** As prior stages.
- **Handler.** All guards return original state on failure; no posting.
- **Engine mutation.** Only success mutates inventory/scheduled/ledger/stand.
- **Scheduler/Night caller.** Proposed plant orders activatable; shortage alerts in observation.
- **Persisted state/invariants.** Failures add no postings; invariants hold.
- **Observation/alert.** `SEED_INVENTORY_SHORTAGE`, `SEED_REFUGE_SHORTFALL` with enabling tools.
- **Ledger/NAV.** No posting on rejection; licence fine posts on relicense.
- **Exact source symbols.** `inputs.ts:157-530`; `input-market.ts:580-636,1114,1233,1291`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — guards specific and non-destructive; refuge breach is a notice + planting block.
