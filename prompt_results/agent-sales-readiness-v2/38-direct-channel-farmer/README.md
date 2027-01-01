# Prompt 38 — The direct channel farmer

## Post-implementation verdict (2026-12-31)

**Implemented and verified — every originally flagged direct-channel finding
(1–12) is now enforced and covered by regression tests and a fresh seed-1
dispatcher probe.** Specifically:

- A settled direct sale books its own same-day delivery and earns the on-time
  +2 standing credit, so the next sale prices from the blended standing
  (`511 → 513`); `nextStanding` now publishes the blended score the next sale
  reads.
- Crop-scoped `get_market_channels` reads the writer's day-scoped counter key
  (`soldToday 100`, `remainingCapacity 500` after a 100-bu sale).
- `CAPACITY_EXCEEDED` names `advance_one_day`; `CERTIFICATION_REQUIRED` names
  `apply_certification`; `gateSatisfied` is false while the annual records are
  incomplete and the channel row publishes `recordsComplete`, `expectedRecords`
  and `premiumPayable`.
- `buildObservation` now carries a `directChannels` slice and
  `catalogues.channels` publishes premium, capacity and labour terms.
- Livestock direct sales scale the premium by standing and only accept products
  a channel explicitly lists (`product_ids`); `sell_direct` rejects contract
  channels; caller `premiumPct` is accepted and echoed in `ignoredArgs`; and
  `direct_local` publishes a premium/capacity/labour profile.

The original audit verdict below is retained verbatim as the pre-fix baseline.
The only remaining caveat is tooling, not behaviour: the catalog hash changed
with the `markets.json` update, so `tests/golden/canary-hashes.ts` is stale until
`bun run golden:update` is run.

## Audit verdict (pre-fix baseline, 2026-12-29)

Audit of `prompts/sales-prompts/38-direct-channel-farmer.md` against the current tree.
Re-derived 2026-12-29 with source verification and fixed-seed (`--seed 1`) dispatcher probes.

## Verdict

**Partial — the premium→price→cash leg is real and settles, but the standing
credit never fires on the default sale path and two readouts lie about the
state the agent just changed.**

- **Works.**
  - `get_market_channels` exposes headline/effective premium, blended standing,
    daily capacity, remaining capacity and `gateSatisfied` for every channel.
  - `directPremiumPct` → `directSalePriceCents` → `settledLotPriceCents` →
    `sellSpotLot`: seed-1 100 bu corn at 460 base settles at 511 (11% at
    standing 50) and 513 at standing 52; a caller price (`priceCentsPerUnit`) is
    ignored and echoed in `ignoredArgs`; a caller `premiumPct` is refused.
  - The 600-unit daily `direct_csa` cap binds across crops, over-capacity returns
    `CAPACITY_EXCEEDED` with no state change, and the counter resets next day.
  - Packing labour is a ledger-backed cash debit at 1,800¢/h: 100 bu costs
    4,500¢ and the cash delta is exactly `revenue − labour`.
  - `food_hub` is genuinely gated on `local_csa`: `CERTIFICATION_REQUIRED`
    before, `apply_certification` charges 32,000¢ for 40 acres and opens it.
  - `markets.json` loads into the catalog and is exposed through
    `marketChannelsToolEntries`; every prompt-named helper has a live caller.
  - A seed-1 season sells 3,185 bu over 6 days: gross 1,365,445¢, labour
    143,325¢, net cash 1,222,120¢, receivables 0, standing 50 → 59.
- **Broken / missing.**
  1. **HIGH — every direct sale is scored as late.** `sell_direct` creates no
     delivery booking, so `directDeliveryOutcome` returns
     `deliveredOnTime: false` and `directStandingDelta` always applies −2; the
     on-time +2 credit is unreachable without an unrelated `schedule_delivery`
     call. The blended score only creeps from sale reputation.
  2. **HIGH — crop-scoped `get_market_channels` reports `soldToday: 0` /
     full capacity** after a sale (reader key misses the writer's `:year:day`
     suffix).
  3. **MEDIUM — `CAPACITY_EXCEEDED` cites `end_day`**, which returns
     `NOT_IN_REFLECTION`; the real tool is `advance_one_day`.
  4. **MEDIUM — `CERTIFICATION_REQUIRED` does not cite the enabling tool**
     (`apply_certification`).
  5. **MEDIUM — `gateSatisfied: true` while the sale withholds the certification
     premium** for missing records.
  6. **MEDIUM — `buildObservation` hides the direct-channel state**
     (no premium/standing/capacity/gate; `catalogues.channels` only carries
     id/name/type/cropIds; no `sell_direct` opportunity).
  7. **MEDIUM — livestock direct sales use the unscaled headline premium** and
     bypass the channel's `crop_ids`.
  8. **MEDIUM — `nextStanding` is the raw delivery component** (48) rather than
     the blended score (50) the next sale reads.
  9. **LOW** — caller `premiumPct` gives a generic `VALIDATION_ERROR`.
  10. **LOW** — labour uses lot `quantity` rather than the channel-unit
      `channelQuantity`.
  11. **LOW** — `sell_direct` accepts `channel_type: 'contract'` channels.
  12. **LOW** — catalog `direct_local` has no premium, cap or labour.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Channel list exposes premium, standing, capacity, gate | `runtime-probed` (seed 1) | pass |
| Engine-derived price settles (511 = 460×1.11) | `runtime-probed` + `source-verified` | pass |
| Caller price ignored / caller premium refused | `runtime-probed` (seed 1) | pass |
| Daily cap enforced, resets next day | `runtime-probed` (seed 1) | pass |
| Labour posted to cash / ledger | `runtime-probed` (seed 1) | pass |
| Standing feeds next premium | `runtime-probed` (511→513 @52) | pass |
| On-time fulfilment credit reachable via `sell_direct` | `runtime-probed` (always −2) | **fail** |
| Crop-scoped capacity readout | `runtime-probed` (0 / 600 after 100 sold) | **fail** |
| Certification gate cites enabling tool | `runtime-probed` (no `enablingTool`) | **fail** |
| `buildObservation` surfaces direct state | `runtime-probed` (absent) | **fail** |
| Seed-1 season lands value in cash/NAV/standing | `runtime-probed` (1,222,120¢ net; NAV 30.53M → 30.29M) | pass |

## Report contents

- [01-orientation.md](01-orientation.md) — channel reads vs observation; discoverability
- [02-premium.md](02-premium.md) — `directPremiumPct`/`directSalePriceCents` caller chain and caller-price refusal
- [03-capacity.md](03-capacity.md) — daily cap enforcement and the crop-filtered readout bug
- [04-labour.md](04-labour.md) — packing labour as a ledger cash debit
- [05-standing.md](05-standing.md) — `directStandingDelta` loop, on-time credit and `nextStanding`
- [06-certification-gates.md](06-certification-gates.md) — `food_hub` gate, `apply_certification` and record gating
- [07-catalog-and-tools.md](07-catalog-and-tools.md) — `markets.json` load and `marketChannelsToolEntries`
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — seed-1 season cash, receivables, NAV, standing
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) — anchors, contracts, probes and transcripts
- `probes/` — seed-1 dispatcher probes and raw JSONL output

## Method

- Docs read: non-test `lat.md` docs plus root `README.md`; focus on
  `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`,
  `lat.md/community-welfare.md#Counterparty reputation`.
- Runtime: `bun prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer/probes/<probe>.ts`
  with `createRun({ seed: '1' })` + `createSession`/`invokeTool`
  (`src/farmbench/runner/dispatcher.ts`). No live model provider was invoked.
- Evidence classes: `source-verified` (file/symbol + live caller chain) and
  `runtime-probed` (seed-1 dispatcher output).

