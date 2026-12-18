# Stage 8 — Settlement and evidence

**Verdict: Partial evidence.**
A fixed-seed dispatcher artifact proves a cull call pays cash and keeps the ledger balanced. No
committed artifact shows a full 365-day season of cull sales beside deadstock costs, and the
full-year reference attempts do not sell livestock at all. Deadstock value flow is real in code
(costs only), but the "one full year" claim rests on code tracing plus a one-call probe, not on a
committed year-long deadstock-vs-cull run.

## What the docs promise

- `lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth, both holding and
  forced bases are returned, and bankrupt terminal states force the liquidation basis.
- `lat.md/scoring.md#NAV and outcomes#Single-authority valuation adjustments`: terminal herd value
  follows `livestockNavValueCents`, and head loss moves NAV once.
- `lat.md/finance.md#Ledger`: every money movement is a balanced posting; `payOrAccrue` charges
  the full fine, cash first, remainder to `accounts_payable`.
- `lat.md/community-welfare.md#Counterparty reputation`: `recordSaleReputation` updates
  counterparty scores from real sales.

## What the code does

### Cull side (real value flow)

- `sellLivestock` (`registry-livestock.ts:2720-3034`): removes head + book value
  (`removeHeadAndValue`, `:2931`), posts `livestockSaleBookValueEntries` to cash (`:2956-2972`),
  records the movement, and calls `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)`
  (`:2986-2998`). Buyer standing is a persisted, priced effect (it feeds `getBuyerStanding` and
  `reputationPriceMultiplier`/`reputationTermsMultiplier`, `src/farmbench/engine/reputation.ts`).
- `cull_livestock` (`animal-care.ts:980-1152`) posts `payoutCents` through `recordSale`
  (`animal-care.ts:264-311`), which debits cash, credits livestock book value and books the margin
  to `livestock_sales`.
- `sell_product` with a processor pickup books the proceeds to `receivables` and a scheduled item
  (`registry-livestock-sales.ts:1436-1515`), later settled by the Night pickup path.
- The herd's `valueCents` is written down by `removeHeadAndValue`, and scoring prices herds through
  `livestockNavValueCents` (`src/farmbench/engine/zone-observability.ts`), so a dead animal
  lowers NAV once at death.

### Deadstock side (cost/compliance only)

- Death: `advanceHerdProduction` (`src/farmbench/engine/livestock.ts:278-341`) reduces head and value
  via `removeHeadAndValue`; no cash.
- Compounding: `advanceDisposalCompounding` (`livestock-husbandry.ts:1658-1772`) posts
  `payOrAccrue` fines (cash/AP), a neighbour complaint, and a seeded disease.
- Disposal: 7,500 c renderer / 4,000 c compost through `husbandry_task dispose`
  (`animal-care.ts:586-752`); 1,800/400/600 c through `manage_predation dispose`
  (`predation.ts:138-167`).
- Waste duty: 22,000 c dead-stock duty when sampled (`waste-system.ts:107-119,707`), plus the
  duplicate spill liability described in stage 3.

## Committed fixed-seed evidence

From `docs/reference/scripted-year-baseline.json` (read, not run):

- `mechanicScenarios[livestock_cull_auction]`: `seed: "1"`, `core: true`, `outcome: "completed"`,
  `ledgerBalanced: true`, `targetAccount: "cash"`, `targetValueFlowCents: 116`,
  `toolCodes: [{tool: "cull_livestock", code: "OK"}]`. This is a one-call dispatcher probe, not a
  365-day run, but it is fixed-seed and shows cash landing.
- `attempts[]` (the 365-day scripted year, seeds 1/2/3): all `completed`, all unprofitable
  (`profitCents` −23,045,970 / −27,508,202 / −16,597,981), `harvestedCropLots: 0`. The scripted
  year does not exercise a livestock cull sale, so it is not evidence for this lens.
- No committed artifact records a deadstock disposal, compounding charge or deadstock sale refusal.

The artifact also self-labels `"ruleset": "standard"` (`scripts/reference-year.ts:59`) even though
the codebase declares one `realism_v1` mode (`src/farmbench/engine/run-config.ts#resolveRunConfig`),
so its configuration label is stale even if the run used the live config.

## What works

- Both halves move real money: cull to cash/receivable and buyer standing; deadstock to losses,
  fines and accounts payable.
- NAV moves once at death through the herd value write-down, not again at disposal.
- Ledger balance is asserted in the committed cull probe (`ledgerBalanced: true`).

## What is broken or missing for an AI agent

1. **No 365-day deadstock-vs-cull evidence exists** in the repo; the only fixed-seed probe covers
   `cull_livestock` with one call. The persona's full-year claim is therefore unproven.
2. **Deadstock can over- and under-charge** (stage 2), and spill liability can post twice
   (stage 3), so the measured deadstock cost is not trustworthy even though it is non-zero.
3. **The 365-day scripted reference sells no livestock**, so a regression in cull settlement would
   not move that artifact.
4. **The reference artifact's ruleset label is stale** relative to the single-mode code.

## Fixes

- Add a committed fixed-seed (seed 1) dispatcher scenario to `SALES_MECHANIC_SCENARIOS` that
  (a) creates a mortality event, (b) attempts a deadstock sale and asserts `DEADSTOCK_NOT_SALEABLE`
  with zero cash delta, (c) disposes the carcass and asserts the posted cost, (d) sells a live cull
  and asserts cash + buyer-standing deltas. Publish the resulting `toolCodes` and target flows in
  `docs/reference/scripted-year-baseline.json` so the evidence is reviewable without re-running.
- Extend the scripted farm year to include one cull sale so the full-year artifact covers the sale
  path.
- Correct the `ruleset` label in `scripts/reference-year.ts` to the resolved run config.
- Fix the charge/pairing/duplicate findings first; otherwise the probe would bless wrong numbers.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Cull probe pays cash, balanced ledger | `docs/reference/scripted-year-baseline.json` → `livestock_cull_auction` | committed-artifact |
| Full-year attempts don't sell livestock | same file → `attempts[]` (`harvestedCropLots: 0`) | committed-artifact |
| Cull sale posts cash + reputation | `registry-livestock.ts:2956-2998` | source-verified |
| `cull_livestock` posts sale via `recordSale` | `animal-care.ts:264-311,1111-1116` | source-verified |
| Deadstock posts costs, no revenue | `livestock-husbandry.ts:1658-1772`; `animal-care.ts:586-752`; `waste-system.ts:190-215` | source-verified |
| Herd NAV single authority | `scoring.ts#computeDetailedNav`; `zone-observability.ts#livestockNavValueCents` | source-verified |
| Stale ruleset label | `scripts/reference-year.ts:59`; `run-config.ts#resolveRunConfig` | source-verified |
