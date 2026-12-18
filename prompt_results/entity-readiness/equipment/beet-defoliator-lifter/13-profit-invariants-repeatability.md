# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Not verifiable (source-wired).** Evidence: source-verified for wiring/arithmetic; no runtime probe.

## Frame

Fixed seed `beet-lifter-audit-7`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. **No fixed-seed dispatcher run was executed**, so no claim of a terminal-state 365-day path, of set profitability, or of a successful second season is made. The prompt explicitly forbids tests and the optional dispatcher probe was not authorized.

## What source proves (technical support)

- Purchase/lease cash flow, 42-day lead and lifting-window refusal are single-writer and invariant-checked (stages 2, 12).
- Operator/tractor/scope binding, 2.5 ac/h conditioned rate, clamp/fuel/refuel, wear/service/breakdown, repair, lay-up/cold start, grading/clamp decay and resale/auction are all live callers (stages 3–11).
- `postLedgerEntry` balanced postings and `assertStateInvariants` on every post-invoke state (`runner/dispatcher.ts:1620`) close the ledger/NAV loop; `scoreFarmRun`/`collectRawSums` counts the live asset at `resaleValueCents` or, after sale, cash proceeds — never both.
- Guard paths fail safely (stage 12).

## What source cannot prove (economic viability)

- No seeded path through buy/lease → diesel → attach/travel → service → parts → lay-up → resale against the co-op settlement was executed; therefore no reconciliation of costs to earned sugar/tare (including clamp frost losses) is available.
- A second season's persistence (condition, hours, service, clamp, quality memory) is structurally present via persisted state but not runtime-demonstrated.
- Source arithmetic flags a material economic defect: a used unit bought at 4,462,500¢ opens at ≈1,848,750¢ NAV (BEET-AUD-03), and the 42-day lead is the catalog's longest — both would need a concrete seed to assess viability.
- Neither the scripted reference nor seed 1 is used as a proxy for this set.

## Reconciliation skeleton (not executed)

Costs: acquisition 8,500,000¢ new / 4,462,500¢ used / 191,250¢×12 lease; diesel `dieselQuoteCentsPerL` + 15¢ delivery with bulk tiers; attach 0.5 h + 8 kph travel; service = `machineMaintenanceCostCents`; parts/dealer/yard quote; lay-up 8,500¢; auction 3% + 15,000¢ or relist 7,500¢. Revenue: co-op settlement from `sugarBeetQuality` value factor (0.75–1.2) × tare-adjusted quantity, with 0.8 fallback if uncontracted (BEET-AUD-01) and clamp frost/storage decay (stage 10). NAV: `machine.resaleValueCents` while held; proceeds as cash after sale.

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `runner/dispatcher.ts:1620` + `state/invariants.ts#assertStateInvariants` | invariants across ticks/phases/year boundary (source) | source-verified |
| `scoring.ts#collectRawSums` | asset-vs-proceeds NAV, no double count | source-verified |
| `ledger.ts#postLedgerEntry` | balanced single postings | source-verified |
| `machinery.ts#realisticResaleValueCents/#auctionRealisedGrossCents` | residual/fees arithmetic | source-verified |
| `crop-quality.ts#sugarBeetQuality/#rootHoldingDays` | settlement quality basis | source-verified |
| executed 365-day path, second season, profitability | **none** | not runtime-probed |

## Findings

No new technical finding. Economic viability is explicitly **not established**; this stage's verdict is Not verifiable precisely because a source-only audit may show wiring and arithmetic but cannot claim a dispatcher path succeeds or that the set is profitable on any seed. BEET-AUD-03 quantifies the one source-verifiable economic defect; BEET-AUD-01/04 would materially change a real reconciliation if addressed.
