# Stage 12 — Unsellable and failed output

Checks that a rejected or spoiled canola lot cannot become cash or be sold twice, and that a recovery path exists.

## Persona question

When a canola lot is too wet, sample-grade, off-type or contract-less, does the agent get a specific non-destructive rejection plus a real recovery path instead of a cash mint?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| 13% severe-moisture gate rejects at every outlet | source-verified | `market-system.ts:1061-1072`; `markets-tool-sell-spot.ts:304-327`; `marketing-contracts.ts:1073-1078` | Pass |
| Mycotoxin/sample-grade downgrade | source-verified | `drying.ts#mycotoxinRiskIndex:565`; `crop-quality.ts#grainGradeAfterStorageDays:900`; `markets-tool-sell-spot.ts:381-393` sample override | Pass |
| Failed specialty lot haircut / contract fallback | source-verified | `specialty-contracts.ts#failedLotPriceCents:293`, `#identityPreservedSettlementCents:318`; `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:822` (0.8) | Partial — canola has no specialty programme (CAN-02) and is not contract-gated (`CONTRACT_GATED_CROPS:798` excludes canola) |
| Traceability/residue holds | source-verified | `market-system.ts#saleGate` lien/identity/finished-good gates `:985-1045`; `food-safety.ts` withdrawal holds | Pass |
| `assertStateInvariants` prevents double sale / phantom inventory | source-verified | `state/invariants.ts:807` (unique lot ids), `:370-420`, `:557-562`; `ledger.ts#assertLedgerBalanced`; `core/money.ts#assertNonNegativeInteger` | Pass |
| Specialty identity gates cannot be bypassed by caller label | source-verified | `market-system.ts:1006-1031` uses persisted `lot.specialtyIdentity` + `specialtyIdentityGates`; caller label is ignored | Pass |
| Crusting/pollination-failed crop handled without phantom inventory | source-verified | failed stands set `stage:'failed'`, `dailyQuality:0`, `cumulativeQuality<=0.02` (`agronomy.ts:1223-1236`); harvest requires `mature` (`crop-completion.ts:788-792`) | Pass |
| Drying/reconditioning path; diversion to crush/feed/manure | source-verified | `manage_storage action=dry_batch` (`storage.ts:1031`) gives recovery from moisture rejection; feed fallback exists only for malting-barley claim (`markets-specialty.ts:1211-1272`) | Partial (CAN-16) |

## Full trace

- **Public tool/action + schema:** `sell_spot`, `sell_direct`, `place_limit_order`, `manage_storage action=dry_batch|aerate|transfer`, `sample_lot`, `get_grain_storage_risk`, `claim_prevented_planting`, `manage_bees`; `get_observation` for rejection alerts.
- **Registration/availability:** `markets-tool-sell-spot.ts:82`, `registry/storage.ts:1018`, `registry/insurance.ts:269`; duplicate guard; sale tools available in `M/A/E` phases per domain.
- **Handler:** `sellSpot` preflight rejects severe moisture with `code:'ELEVATOR_REJECTED'`, `enablingTool:'manage_storage'`, `action:'dry_batch'`, `targetMoisturePct` (`markets-tool-sell-spot.ts:311-326`); `saleGate` at Night close blocks liens/identity/finished-good/severe moisture.
- **Engine mutation:** failed stands stay in field history, produce no lot; rejected sales return unchanged `state`; dried lots regrade via `grainGradeAfterDrying` (`crop-quality.ts:889`) and can be resold; `sellSpotLot` decrements the same lot id once.
- **Scheduler/Night caller:** market Night pass evaluates limit orders through `saleGate` (`market-system.ts:1105-1120`) and rejects failing lots with specific codes; finance Night posts any indemnity.
- **Persisted state + invariants:** lot quantity/value/grade/moisture persisted; `assertStateInvariants` + balanced ledger + integer-money guards prevent mint/double-sale; failed stand history is durable.
- **Observation/alert:** specific codes `ELEVATOR_REJECTED`, `IDENTITY_GATES_FAILED`, `SALE_REQUIRES_LIEN_RELEASE`, `DELIVERY_REQUIRED`, `DELIVERY_DEFERRED`; `get_grain_storage_risk` projects spoilage status before sale.
- **Ledger/NAV settlement:** no cash posts on rejection; shrink posts ledger; graded sale posts cash once.
- **Exact symbols:** `market-system.ts:985,1006,1061,1105`; `markets-tool-sell-spot.ts:304,311`; `specialty-contracts.ts:293,318`; `timing-curves.ts:798,822`; `drying.ts:565`; `crop-quality.ts:889,900`; `agronomy.ts:1223`; `crop-completion.ts:788`; `state/invariants.ts:370,807`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Rejection/recovery tools and codes registered. |
| Reachable | Pass | Drying and re-sale reachable after rejection. |
| Executed | Pass | Rejection returns unchanged state; Night gate enforces. |
| Effective | **Fail** | No specialty-oil failure/feed path and no canola feed/crush diversion; fallback defined only for other crops (CAN-02, CAN-16). |
| Observable/recoverable | Pass | Specific codes with enabling tools and non-destructive retry. |
| Settled/durable | Pass | No mint, no double sale; invariants hold. |
| Repeatable/economical | Partial | Drying recovery repeats; failed-output economics for canola incomplete. |

## Stage verdict

- Technical support: **Partial** — anti-mint and rejection plumbing sound; canola fallback coverage incomplete.
- Economic viability: **Not verifiable** — source-only.
