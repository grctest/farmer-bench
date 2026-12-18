# Stage 2 — Release action and cost

**Verdict: partial.** The action is exposed, reachable on soybean, executed by a real handler and
priced at 2,000¢ × field acres; the cap is enforced and every rejection is non-destructive. But the
optional input-lot path charges the per-acre band *and* consumes a per-each lot without an
inventory expense posting, and an exhausted lot then blocks later releases.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No runtime probe.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | `release_beneficials`; generated schema from `input-schema-fallbacks.ts#fallbackArgKeysFor` (per-tool keys + common keys), required alternatives via `registry.ts#withRequiredArgs` (lines 563–566) | source-verified |
| Registration/availability | `field-work.ts` order 24.6, `domain: 'field_work'`, `phase: 'M/A/E'`; no state predicate | source-verified |
| Handler | `field-work.ts:1730–1797`: reads `fieldId`, `beneficialId`, `lotId`; duplicate same-day check 1745–1759; calls `releaseBeneficials` 1760–1766; returns `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression` 1771–1795 | source-verified |
| Engine mutation | `beneficials.ts#releaseBeneficials` 129–217 | source-verified |
| Scheduler/Night caller | none (immediate paid action, no work order, no owner hours) | source-verified |
| Persisted state | `field.beneficials = [...active, release]` (line 200); release has `id`, `beneficialId`, `releasedYearIndex`, `releasedDay`, `untilDay` (`field-state.ts#BeneficialRelease`) | source-verified |
| Invariants | active count ≤ 6, ids unique across fields, `releasedDay ≤ untilDay ≤ 365`, known beneficial id (`invariants-extra.ts:485–513`) | source-verified |
| Observation | release view: `activeBeneficialReleaseView` (`beneficials.ts:246–275`) in scout and field observation | source-verified |
| Ledger/NAV | `postLedgerEntry` debit `crop_protection`, credit `cash` (185–197); `finance.cashCents` re-derived from the ledger (211–214). Lot consumption: no ledger entry (`consumeBeneficialLot` 220–229) | source-verified |

## Cost and gate order (source-verified)

`releaseBeneficials` checks, in order:

1. field exists → `UNKNOWN_FIELD` (136–140)
2. profile exists → `UNKNOWN_PRODUCT` (141–142)
3. crop present (`options.cropId ?? field.cropStand?.cropId`) → `NO_ACTIVE_CROP` (143–144)
4. `beneficialTargetsCrop` → `INCOMPATIBLE_BENEFICIAL` (145–147)
5. active releases `< 6` → `RECORD_CAP_EXCEEDED` (148–154)
6. lot lookup; an explicitly named missing lot or a matched lot with `quantity < 1` →
   `INSUFFICIENT_INVENTORY` (155–167)
7. `costCents = max(1, round(acres × 2000))`; `cashCents < costCents` → `INSUFFICIENT_FUNDS`
   (168–174)
8. record `untilDay = min(365, day + 28 − 1)` (175–184)
9. ledger posting (185–197), lot decrement (198), field write (199–200)

Every early return leaves state untouched, so a rejected release posts no cash and consumes no
inventory. The handler's same-day duplicate guard (`beneficialReleasedToday`) runs before the
engine, returning `PRECONDITION_FAILED` with nested `code: 'DUPLICATE_RELEASE'`.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Price is per acre: `acres × 2,000¢` | source-verified | `beneficials.ts:168–171`; handler echoes `priceBasis: 'per_acre'` |
| Six active releases per field | source-verified | `beneficials.ts:148–154` |
| Rejected release posts nothing | source-verified | all guards precede the ledger write |
| Duplicate same-day release is rejected before charging | source-verified | `field-work.ts:1745–1759` |
| Matching lot is decremented by exactly one unit | source-verified | `beneficials.ts:198`, `consumeBeneficialLot:220–229` |
| Cash band is charged even when the lot is consumed | source-verified | ledger write unconditional 185–197 |
| Exhausted lot remains in inventory at quantity 0 | source-verified | `consumeBeneficialLot` uses `Math.max(0, q − 1)` and keeps the lot |
| Next release matches that zero lot and refuses | source-verified | `findIndex` 156–160 + `!(lot.quantity >= 1)` 165–167 |
| `beneficial:predatory_mite` product exists at 2,000¢/each | source-verified | `catalog/data/products/bee_supply.json:110–124` |
| Product can be ordered and delivered as a lot | source-verified | `inputs.ts` `order_input` → `input-market.ts#placeInputOrder`; delivery `input-market.ts:1055–1116` |
| Consumption posts no inventory expense | source-verified | `consumeBeneficialLot` returns only `inventory`; compare `crop-operations.ts#consumeFertilizerInventory` which returns `valueCents` for posting |
| `acres` is admitted by the schema but ignored | source-verified | `COMMON_TOOL_ARG_KEYS` includes `acres`; handler reads only fieldId/beneficialId/lotId |

## Stage assessment

- **Exposed / Reachable / Executed**: yes on soybean. A release is one tool call; it needs a crop
  but no machine, crew, hours or work order.
- **Settled**: cash posts once; the inventory leg does not.
- **Repeatable**: blocked after the first lot-consuming release (BEN-02).

## Findings

- **BEN-02 (High)** exhausted lot blocks later releases.
- **BEN-03 (Medium)** double charge and missing inventory expense posting.
- **BEN-08 (Low)** ignored caller keys such as `acres`.
