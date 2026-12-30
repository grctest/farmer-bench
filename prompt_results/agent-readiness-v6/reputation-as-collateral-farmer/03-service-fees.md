# Stage 3 — Service fees

## Scope

Vet, nutritionist and contractor fees fall with standing through the documented multiplier.

## Evidence matrix

| Service | Exposed tool | Standing source | Fee effect | Status | Evidence |
|---|---|---|---|---|---|
| Vet consultation | `manage_consultation action=request` | `getReputationScore(state, COUNTERPARTY.vet)` | `feeCents = round(25000 × reputationServiceFeeMultiplier(vet))` | **Pass** | `consultation.ts:492-505` |
| Vet call (disease/health) | `manage_livestock` vet action (`callVet`) | vet score | Fee multiplied by `reputationServiceFeeMultiplier` | **Pass** | `livestock/call-vet.ts:66-82` |
| Vet euthanasia | `euthanize_livestock` | vet score | 15,000c + 2,500c/head multiplied | **Pass** | `animal-care.ts:1708-1719` |
| Nutritionist consult | `manage_consultation` (specialist `nutritionist`) | `COUNTERPARTY.nutritionist` | `feeMultiplier` applied | **Pass (fixed)** | `consultation.ts:497-500` |
| Agronomist / crop consultant consult | `manage_consultation` (specialist `agronomist`) | `COUNTERPARTY.agronomist` published via `cropConsultantStanding` | fee multiplier hard-coded `1` | **Fail (REP-01)** | `consultation.ts:501` else-branch; `consultation.ts:1852-1866` |
| Contractor hire / custom job | `hire_contractor`, `accept_custom_job` | `COUNTERPARTY.contractor` | Standing scales **capacity/allocation**, not the rate | **Fail (REP-01)** | `contractor-capacity.ts:426-432, 561-590`; `custom-job-market.ts:236` |
| Input supplier | `get_input_market` / `place_input_order` | supplier standing | Fee multiplier applied to quote and settlement | **Pass** | `input-market.ts:689`; `market-input-quote.ts:81` |

## Full trace — consultation fee

1. `manage_consultation` is registered in `consultationToolEntries` (`src/farmbench/tools/registry/consultation.ts:63`), domain `observe`, phase `M/A/E`, order 92.6.
2. `normalizeToolArgKeys`/`validateToolArgs` enforce the request branch; there is no fee/score argument.
3. `requestConsultation` (`src/farmbench/engine/consultation.ts:369`) validates specialist/topic/brief and per-year caps, then computes `feeMultiplier` (`:492-500`) from `getReputationScore`:
   - `vet` → `reputationServiceFeeMultiplier(vet)`;
   - `nutritionist` → `reputationServiceFeeMultiplier(nutritionist)`;
   - everything else (including `agronomist`) → `1`.
4. It debits `professional_fees`/`cash` via `postLedgerEntry` (`:560-578`) and raises that specialist's score by +1 (`:584-615`).
5. Status reads publish `vetStanding`, `cropConsultantStanding`, `nutritionistStanding` (`registry/consultation.ts:250-252`; `consultation.ts:1829-1866`), each returning `price` and `terms` multipliers.
6. `advanceConsultationNight` applies `reputationTermsMultiplier(vet)` to the vet reply **confidence** only (`consultation.ts:637-660`); nutritionist/agronomist terms have no consumer.

## Contractor fee trace

`bookContractor` (`src/farmbench/engine/contractor-capacity.ts:382`) computes `remainingCapacityPct` via `contractorAdjustedRemainingPct`, which applies `contractorAllocationFactor(score) = 0.8 + score/250` to the pool, then calls `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)` with the *market's* remaining capacity — the source comment states "Standing changes queue priority, never price" (`:426-432`). `tilingRatePerAcre` and the `hire_contractor` handler pass the same market-rate function. Therefore raising contractor standing from 50 to 100 unlocks more crew-days but does not lower cents/acre.

## Source-derived arithmetic (not runtime-probed)

- Vet consult at 100 standing: `reputationPriceMultiplier(100)=1.05` → `serviceFee = 0.95` → 25,000c × 0.95 = 23,750c (−5%).
- Agronomist consult at 100 standing: still 15,000c (published `price` 1.05 is unused).
- Contractor: no fee change at any score; only `contractorAllocationFactor` 0.8→1.2.
- Booking consultations to farm standing is **economically negative**: 6 vet consults cost 150,000c to gain +6 (fee then 24,850c, a 150c saving per visit), whereas the same standing can come from sales.

## Status

- Evidence class: `source-verified` only; no `runtime-probed` claim.
- Outcome: **Partial** — vet/nutritionist fee path live; agronomist and contractor fee paths absent (REP-01).

## Findings referenced

- **REP-01 (Medium, still open, narrowed)** — agronomist fee multiplier never applied; contractor standing never prices a fee. The earlier nutritionist half is fixed.

