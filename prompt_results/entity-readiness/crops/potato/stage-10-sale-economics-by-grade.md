# Stage 10 - Sale economics by quality grade (potato)

**Stage question:** Do grade haircuts apply at every outlet (not just `sell_spot`), can a caller-supplied price never move cash, does a US No.2 or sample lot really earn less than US No.1, and is the contract gate enforced with the 0.8 fallback?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_spot`, `sell_direct`, specialty settle. |
| Reachable | Pass | source-verified | Needs a lot and buyer/channel. |
| Executed | Pass | source-verified | Settlement posts cash. |
| Effective | Pass | source-verified | Grade discount at every path. |
| Observable & recoverable | Partial | source-verified | Potato outlet decision is advisory only (PT-03). |
| Settled & durable | Pass | source-verified | Ledger posts once. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Grade table covers emitted grades | `src/farmbench/engine/grade-discounts.ts:21-65` (US No.1 = 0, US No.2 = 0.02, sample = 0.15) | source-verified | confirmed |
| Every outlet uses shared pricing | `market-sale-paths.ts#settledLotPriceCents` called from `markets.ts:794`, `market-channels.ts:1080`, `markets-specialty.ts:1272`, `logistics.ts:1709`, `flower-enterprise.ts`, `lease-engine.ts` | source-verified | confirmed |
| Caller price cannot mint | `settledLotPriceCents` derives payable from engine quote; caller price args echoed in `ignoredArgs` | source-verified | confirmed |
| US No.2/sample earns less | grade discount applied via `qualityAdjustedPriceCents`; plus lot value factor | source-verified | confirmed |
| Contract gate | `timing-curves.ts#contractSettlementMode`; `CONTRACT_FALLBACK_FACTOR = 0.8` (line 1111); applied `crop-completion-harvest.ts:736-742` | source-verified | confirmed |
| Potato strict-contract set | `CONTRACT_SALE_STRICT_CROPS` includes potato | source-verified | confirmed |
| Potato outlet decision advisory | `markets-specialty.ts:1591` attaches `potatoGradeAdvisory`; no refusal raised; `cropQualitySaleOverlay` `advisoryOnly: true` (`crop-quality.ts:2424`) | source-verified | **gap (PT-03)** |
| Ware-potato programme terms exist | `specialty-contracts.ts:951-975` `ware_potato` | source-verified | confirmed |
| `buildSettlementTicket` line items | `elevator.ts:916-940` sums grade discount as supplied line | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `sell_spot` / `sell_direct` / `settle_specialty_contract`.
2. **Schema** - lot, quantity, buyer; price keys ignored.
3. **Handler** - `markets.ts#sellSpotLot`, `market-channels.ts`, `markets-specialty.ts`.
4. **Engine mutation** - inventory consumed; ledger cash posted.
5. **Scheduler/Night** - delivery bookings; receivables settle.
6. **Observation** - `get_market_standing`, `cropQualityOutlook` in sales slices.
7. **Ledger/NAV** - cash + inventory.
8. **Invariants** - no double sale; pledge/lien guards.

## Source-verified specifics

- For potato the harvest value factor is <=1 (max ~0.99), so the "value factor above 1 lifts cash" question is sugar-beet-specific. Potato still loses cash when storability is poor because `min(valueCentsPerUnit, gradeAdjustedMarketPrice)` selects the lower.
- `ware_potato` requires a US No.1 grade certificate and a cure/holding log; US No.2/sample forfeits the premium (`specialty-contracts.ts:966-973`).

## Gaps

- **PT-03 (Medium):** the `POTATO_GRADE_OUTLET_ROWS` matrix (`processor` refuses `sample`) is disclosure only. A sample lot sold to `processor` via specialty settlement still settles at the sample grade discount rather than being refused. This may be intentional ("advisoryOnly"), but it means the advertised refusal is not consequential.
- No probe of an adversarial caller price; source shows the guard.
