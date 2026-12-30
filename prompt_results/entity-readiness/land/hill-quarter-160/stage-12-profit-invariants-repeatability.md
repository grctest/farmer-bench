# Stage 12 — Profit, invariants and repeatability

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run). No dispatcher execution was performed, so no profitability or runtime-completion claim is made.

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | all acquisition/lease/soil/tile/sale tools are registered once and phase-gated |
| Reachable | pass (with F2/F4 caveats) | buy/lease/auction/soil/zones/tile paths have actionable gates |
| Executed | not probed | no fixed-seed run executed; source-verified handler wiring only |
| Effective | partially | soil/quality/drainage/history/zones reach yield/NAV; F1/F2/F3/F4/F5 defects affect results |
| Observable & recoverable | pass | readbacks, deadlines and enabling tools present |
| Settled & durable | pass with defects | ledger/NAV/invariants wired; `assertStateInvariants` runs at Night close and snapshot read; F1/F2 persist wrong state |
| Repeatable & economical | **not established** | second-season persistence is wired but not executed; economic viability not computed |

## Source-derived 365-day arithmetic (not a runtime result)

Assumptions: `hill_quarter_160` acquired at day 1 (after property-tax accrual), cycle index 1, no crop revenue.

| Item | Formula | Cents |
|---|---|---|
| Purchase price | 340,000 × 160 | 54,400,000 |
| Buy closing 2% | round(54,400,000 × 0.02) | 1,088,000 |
| Total purchase | price + closing | 55,488,000 |
| 80% LTV minimum down payment | 55,488,000 × 0.20 | 11,097,600 |
| Financed mortgage | 55,488,000 − 11,097,600 | 44,390,400 |
| Annual simple interest @6.25% (FSA ownership rate) | 44,390,400 × 0.0625 | 2,774,400 |
| Annual property tax (if owned at day 1) | 3,700 × 160 | 592,000 |
| Rent floor (if leased) | 24,500 × 160 | 3,920,000 |
| Tile install | 95,000 × 160 | 15,200,000 |
| Tile blowout repair (8%) | 15,200,000 × 0.08 | 1,216,000 |
| Initial soil-quality NAV | 160 × 8,000 × (0.627 − 1) | ≈ −477,200 |
| Owned market value at purchase | `revaluedLandQuoteCents(55,488,000, year 0)` | 55,488,000 |
| Financed sale at year 1 (illustrative) | 55,488,000 × 1.03 = 57,152,640; net of 2% closing | 56,009,587 → +521,587 vs purchase |

What this arithmetic shows:

- The purchase is NAV-neutral at closing (land debit equals capitalized market value); the two-way closing cost only bites on sale (2% of the revalued quote).
- Once financed, the land carries ~2.77M¢/yr of interest plus ~0.59M¢/yr property tax; the rent floor is 3.92M¢/yr. Whether corn/soybean revenue on C ground covers that is **not established** without a fixed-seed crop run.
- A one-year buy/sell at year 1 nets roughly +0.52M¢ before crop, tax and interest, from the bounded 3% mark, so land appreciation alone is not a profit engine.
- Tile installation is cash-expensive (15.2M¢) but is booked as `fieldTileNavCents` (recoverable book value), and a blowout costs 1.22M¢ to repair.

## Invariants and durability (source)

- `assertStateInvariants` runs at Night close (`facade.ts#endPhase`) and on snapshot reads; it verifies parcel id uniqueness, owned-parcel market value, no mortgage on a leased parcel, zone bounds and field history bounds, and ledger/finance parity.
- The known defects mean a state after partial mortgage repayment or after lease termination is still invariant-valid but economically wrong (F1, F2), so the invariant gate does not catch them.
- Second-season persistence: `withFieldHistory` keeps 4 seasons, `zoneHistories` keys persist, `land.parcels`/`tenure` persist, `field.drainage` persists, and the lease notice/renewal path runs every crop year. This is wired but not executed.

## Stage verdict

**Partially functional (not runtime-verified)** — the deterministic hooks for a repeat season and the invariant gate exist; the five findings above affect durability/economics, and neither profitability nor a full fixed-seed 365-day completion is established by this source-only audit.

