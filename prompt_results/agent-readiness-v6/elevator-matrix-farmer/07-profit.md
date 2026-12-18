# Stage 7 — Profit

**Verdict: Not verifiable.** No fixed-seed dispatcher probe was run (operator prohibition), and static source shows the booked-haul → settle loop is not reachable through the exported tool schemas. Seed-1 reference profitability and generic reference artifacts are not used as proof for this persona.

## Evidence context

seed `1` (reference only; no runtime probe) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Technical support vs economics

| Dimension | Result | Basis |
|---|---|---|
| Technical support | **Partial** | Engine helpers for ranking, booking, haul completion, settlement, reputation and Night misses all have live callers and mutate/post state (Stages 2-6). Exposed schemas and NPC capacity break the provider-driven path (C1-C3). |
| Persona economics | **Not verifiable** | No 365-day run; no evidence that net-of-haul destination choice beats alternatives or that a second load repeats. Static defects (H1, H2, M2) mean posted cash does not equal the ranked/expected net. |

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Repeatable second load | Not verifiable; statically degraded by M1 (settlements dropped on next haul), L5 (partial second settlement same day refused), C3 (destination full) | `crop-haul.ts:684-686`, `elevator.ts#elevatorSettlementTicketId` |
| Guard paths fail safely | Partial — most handlers return specific codes with unchanged state; `DELIVERY_DEFERRED` has no enabling tool; `SETTLEMENT_RECONCILIATION_FAILED` returns pre-call state | Stage 6 |
| Terminal ledger / NAV | Scoring reads posted balances from the ledger and inventory lots; `computeNav` (`scoring.ts:1032`) and `scoreFarmRun` (1291) use inventory, cash and liability buckets | source-verified |
| Invariants across tick/phase/year | `assertStateInvariants` validates elevator settlement ids and other seams, but does not detect dropped `settlements` (`invariants.ts#assertElevatorSettlements:761-788`); `absoluteCropDay` handles the year boundary | source-verified |
| Rewards net-of-haul choice, punishes delay/wet/defects | Engine postings exist for freight (`logistics.ts:1230-1256`), drying/shrink/dockage (`logistics.ts:1643-1914`), queue idle (1966-1985), and missed windows (`market-system.ts:1067-1115`), but (a) the default spot path bypasses all delivery costs (H2), (b) ranking uses catalog-midpoint drying while settlement uses 8c/bu/pt (M2), and (c) reputation is applied twice (H1) | source-verified |

## Complete trace (profit-relevant)

1. **Cash out** — `haul_load` posts `marketing` debit / `cash` credit for freight once per successful work order (`logistics.ts:1230-1256`); `applyHaulWorkOrder` posts `storage` debit / `cash` credit for the handling fee (`crop-haul.ts:555-564`).
2. **Cash in** — `sellSpotLot` posts a balanced `crop_sales`/`cash` entry (`markets.ts:1053-1093`); `settle_elevator` adds dockage and queue-idle entries (`logistics.ts:1944-1985`) and reconciles the ticket to the cash delta (2007-2026).
3. **Inventory** — haul completion moves bushels from the source lot to the deterministic elevator lot and consumes the delivery booking (`crop-haul.ts:565-697`); settlement consumes the received lot once (`markets.ts#consumeInventoryQuantity`).
4. **NAV / scoring** — `computeNav` (1032) values inventory at the published haircut and reads ledger cash/debt; `scoreFarmRun` (1291) derives the run score from NAV and outcome. No elevator-specific asset is omitted from NAV; the dropped `settlements` array is a receipt history, not a NAV bucket, so scoring is unaffected even though replay protection is weakened.
5. **Year boundary** — scheduled deliveries use `dueYearIndex`; settlement tickets include `yearIndex`; `applyDeliveryWindowMisses` uses absolute crop days. No year-boundary crash is statically apparent for this seam.

## Evidence discipline

- A source-only audit can establish the schema/capacity defects and the double-application arithmetic, but **cannot prove** that any dispatcher path succeeds across a 365-day season.
- Prior committed artifacts (`docs/reference/scripted-year-baseline.json`, `docs/reference/tools/*.json`) are dated evidence. They were not used to conclude persona profitability.
- No `bun test`, `reference:check`, or live model provider was invoked.

## Resolved since prior audit

- Caller prices cannot mint cash at settlement (`sellSpotLot` anti-mint clamp, `markets.ts:1032-1039`).
- One elevator settlement posts one persisted receipt keyed by a state-derived ticket id (`elevator.ts#elevatorSettlementTicketId`, `persistElevatorSettlement`).
- The V30 remediation map's "no High items / only Medium-Low concerns" note is **not borne out** by current source: Critical schema and capacity blockers and a High double-reputation defect remain (see `findings-and-fixes.md`).
