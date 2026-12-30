# 07 Profit

## Scope

Compare protected and unprotected fields through yield, sale gates, cash and NAV over a fixed-seed 365-day horizon, including repeat scouting and re-installation. Establish technical support and economic viability separately.

## Stage verdict

**Not established (source-only)** — the economics are wired (costs post to `crop_protection`, damage reduces settled crop quality, no wildcard mint, harvest sale stays on the engine quote), but no fixed-seed 365-day dispatcher run was authorised or executed, so profitability is unmeasured. The arithmetic below is source-derived and proves only order-of-magnitude bounds.

**Technical support**: partially functional (loop live; see `findings-and-fixes.md`).
**Economic result**: not established — do not read the arithmetic below as evidence that this persona turns a profit on `--seed 1`.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Three public tools and a discovery catalogue; see 01–03. |
| Reachable | Pass | Costs and payback gate work with real cash checks; no caller-supplied money. |
| Executed | Pass (source) | Every action routes to a real handler; no stub. |
| Effective | Pass | Cost posts to the ledger; damage multiplies settled crop quality. |
| Observable and recoverable | Pass with friction | Alerts, complaints and enabling tools are published; hidden pressure not (M-62-1). |
| Settled and durable | Pass (source) | Balanced ledger, `finance.cashCents` reconciled; harvest lot and quality persist. |
| Repeatable and economical | Not measured | No fixed-seed 365-day run; break-even math is source-derived only. |

## Source-derived arithmetic (not a profit claim)

Inputs (all `source-verified` constants):

- `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` (provisional, flat)
- `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`
- `WILDLIFE_CONTROLS` costs/efficacy (table in 03-controls.md)
- `scoutingCostCents(40) = 1,500 + ceil(40 × 25) = 2,500¢` per visit on the 40-acre opening field
- control cost for the 40-acre opening field: `round(40 × ¢/acre)`

Per-acre maximum preventable loss and whole-field cost (40 acres):

| Control | Cost/acre | Max prevented loss/acre | Net at full pressure | Cost (40 ac) | Max prevented (40 ac) |
|---|---|---|---|---|---|
| deer_fence | 5,200 | 14,040 | +8,840 | 208,000¢ | 561,600¢ |
| bird_netting | 3,400 | 12,600 | +9,200 | 136,000¢ | 504,000¢ |
| repellent | 900 | 6,840 | +5,940 | 36,000¢ | 273,600¢ |
| rodent_control | 1,400 | 11,160 | +9,760 | 56,000¢ | 446,400¢ |

- Scouting cost is small relative to every control on 40 acres (2,500¢ vs 36,000–208,000¢), so repeat scouting every 30 days is ~30,000¢ per year on one field, which is material for `repellent` but not for a fence.
- Unprotected scouted field at full pressure loses at most 18% of quality per the cap; the same 18% is the ceiling for all controls (capped before efficacy in `wildlifeTreatmentDecision`, applied as `1 − capped` before suppression in `wildlifeFieldFactor`).
- Realised pressure depends on the seeded uniform draw × triangular seasonal band, so the actual annual expected loss is well below the full-pressure ceiling; only a fixed-seed run can estimate it.

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Protection cost | `scout_wildlife`, `install_wildlife_control` | field_work M/A/E | handlers | `postLedgerEntry` → `crop_protection` / `cash` | none | ledger + `finance.cashCents`; invariant re-derives cash = ledger | costs in results | expense reduces cash; reduced NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Yield/quality effect | `get_observation` quantity/quality slices; `harvest_field` | observe; field_work | `fieldPestQuality` (whole-field + zoned) | `cropStand.qualityHistory` | agronomy tick (`createAgronomySystem`) | quality history persisted; harvest consumes it | quality readouts | sale price/yield via engine quote, not caller price | `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Sunflower exposure | `get_observation`; harvest | observe; field_work | `birdDamagePctForExposure` | harvest draft persists `birdDamagePct` | harvest completion | lot `birdDamagePct` | mirror in observation | yield × grade drives sale | `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-zone-commit.ts` | source-verified |
| Sale gates | `sell_spot_lot` etc. | markets | `spotQuoteForLot` / `sellSpotLot` | consume lot | — | inventory + ledger | quote | engine quote; no caller price | `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| NAV | `get_nav_breakdown`; `scoreFarmRun` | observe / scoring | `computeDetailedNav` | none | scoring at end of run | reads cash, inventory, standing | buckets | `neighbour standing` bucket included | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | source-verified |
| Repeat cycle | re-scout / re-install | field_work | as above | prune expiry, new record | — | caps survive | — | new costs | `src/farmbench/engine/wildlife.ts#controlEfficacy`, `#installWildlifeControl` | source-verified |

## Trace

1. Cash and NAV: each scouting and install posts a balanced expense (`crop_protection`), lowering `cash`, `finance.cashCents` and holding/forced NAV by the same cents; no wildlife control is carried as an asset. Once a control is expired, its cost is sunk and only a new install restores suppression.
2. Quality and yield: `fieldPestQuality` carries the wildlife factor into `cropStand.qualityHistory`; harvest consumes that history, so protected fields settle higher quality than unprotected ones at the same seed. No extra sale gate is added or bypassed.
3. The one direct yield path is sunflower bird exposure: an unnetted overdue stand loses up to 30% quantity and drops to `US No. 2` at ≥20% damage; `bird_netting` suppresses it via `wildlifeDamageRemainingForSpecies('crow')`.
4. Break-even: a control's all-in cost is the per-acre price × field acres plus scouting; the maximum benefit is 18% of the flat 100,000¢ crop value × field acres × efficacy. Every profile can pay at high pressure on the provisional value, so the economics turn on realised pressure, which is seed-dependent and unmeasured here.
5. Not established: whether a 365-day fixed-seed persona that only scopes/scouts/installs can beat the unprotected baseline after repeat scouting and re-installation, and whether the flat 100,000¢ crop value makes the enforced payback gate wrong for the planted crop (VP-62-3).

## Findings linked

- VP-62-3 (Medium): payback gate uses a flat, crop-independent value, so the enforced economic decision can be wrong for the crop actually planted.
- M-62-1 (Medium): an unprotected scouted field loses yield to hidden pressure with no visible per-species cause.

## Status

- Evidence class: `source-verified` arithmetic; **no** `runtime-probed` evidence.
- Outcome: technical support separate and partial; economic viability not measured.
