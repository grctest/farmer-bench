# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional.** Condition/hours-based resale, engine-derived auction gross with commission/transport/relist, reserve guards, single sale posting and NAV inclusion are all live and source-verified. Runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| `resaleValueAtCondition` prices from stable full-condition basis × condition/100 | `src/farmbench/engine/machinery.ts:266-278`, `256-263`, `286-315` | source-verified | Effective |
| Fleet condition-65 unit anchors 1,000,000¢ at full basis ≈1,538,461¢ | `equipment.json:895-899`; `machinery.ts:256-263` | source-verified | Effective |
| Auction: 3% commission, 15,000¢ transport, 4%/yr depreciation with 0.4 floor, ±10% noise, 7,500¢ relist | `machinery.ts:1107-1123`, `1195-1248`, `1300-1319`; relist fee at `tools/registry/machinery-auction.ts:218` | source-verified | Effective |
| Hours depreciation (scale 4,000 h) and seeded `machinery.auction` stream | `machinery.ts:1117-1118`, `1195-1248` (`uniform(seed,'machinery.auction',…)`) | source-verified | Executed |
| Reserve check gates settlement; failed sale is `not_sold`, relist required | `machinery.ts:1251-1265`; `tools/registry/machinery-auction.ts:199-222`, `321-...` | source-verified | Reachable / Recoverable |
| No double sale across a tick/year: `sold`/`withdrawn` → `AUCTION_CLOSED`, `not_sold` → `NEEDS_RELIST` | `tools/registry/machinery-auction.ts:131-147` | source-verified | Settled |
| Engine-derived book, no caller-controlled auction fee | `tools/registry/machinery-auction.ts:174-198`, `224-229` | source-verified | Effective |
| `scoreFarmRun` counts machinery resale and receivables in NAV | `engine/scoring.ts:452-518` (`machinery` 461-462, `receivables` 488), haircuts 657-665 | source-verified | Settled |

## End-to-end trace

1. **Public tool / action + exact schema.** `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `sell_machine` (`tools/registry/machinery-auction.ts:25-...`, `115-...`, `321-...`; `tools/registry/machinery.ts:511-...`), domain `machinery`, phase `M/A/E`; schemas declared/closed via `tools/registry.ts:398-427`.
2. **Registration / availability predicate.** `auctionToolEntries` spread into `machineryToolEntries` (`tools/registry/machinery.ts:70`, `634`) → `TOOL_REGISTRY` (uniqueness 432-441).
3. **Handler.** `settle_machine_auction.invoke` resolves listing (121-147), machine (148-157), lien guard (158-173), engine hammer (174-198), reserve branch (199-222), settlement+ledger (223-279), status/machine removal (280-315).
4. **Engine mutation.** `auctionRealisedGrossCents` and `auctionHammerWithReserve` compute the gross/noise/reserve; `auctionSettlement` derives commission/transport/net; `sellMachine` removes the asset.
5. **Scheduler / Night caller.** Disposal is synchronous; no scheduler dependency. NAV recomputed by the scoring pass each tick.
6. **Persisted state + invariants.** `machineAuctions` listing status, `realisedPriceCents`, machine removal; machine value invariants (`invariants.ts:896-905`); ledger cash invariant.
7. **Observation / alert.** `AUCTION_CLOSED`, `NEEDS_RELIST`, `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'`; `get_machinery_status` exposes `saleQuoteCents`/`bookValueCents`.
8. **Ledger / NAV settlement.** One balanced posting: `cash` debit / `equipment` credit / `other_income` or `equipment_disposal_loss` (232-279); NAV machinery bucket drops when the machine is removed (`scoring.ts:461-462`).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One listing/settle/relist set; no shadow sale tool. |
| Reachable | Pass | Lien guard and reserve disclosed with enabling tools. |
| Executed | Pass | Engine-derived hammer and ledger posting live. |
| Effective | Pass | Condition/hours/noise change realised cash; NAV follows. |
| Observable + recoverable | Pass | Status codes and relist path present. |
| Settled + durable | Pass | Status guards prevent double posting across ticks/years. |
| Repeatable + economical | Pass (technical) | Re-listing requires an explicit fee-bearing action. |

**Stage finding links:** none at Critical/High. Note: lease-return removal was not separately probed; source shows `lease_machine` schedules 12 payments but no explicit return tool was verified in this pass (scope-limited observation, not ranked as a finding).
