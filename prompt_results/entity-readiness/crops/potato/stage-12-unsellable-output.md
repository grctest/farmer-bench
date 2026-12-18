# Stage 12 — Unsellable and failed output

Verdict: **not functional** (E/R pass; **X fail, F fail, O fail**; S pass).
Evidence: source-verified. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `settle_elevator`, `donate`, `sell_product` (redirect). All are generated schemas with caller price keys filtered/echoed. |
| Registration / availability | registered market-domain entries, phase `M/A/E`; no missing registration. |
| Handler → engine mutation | `market-sale-paths.ts#settledLotPriceCents` decides refusal; `contractSaleRefusal`/`noContractRefusal` (`NO_CONTRACT`), `unsellableCropRefusal` (`UNSELLABLE_CROP`), `saleRefusalFor` (`CROP_QUALITY_REFUSED`), `bushelOnlyLotBlock` (`NON_BUSHEL_LOT`), `refusedSaleDisposal`/`refusedLotDisposal` (zero payable + disposal cost). |
| Scheduler / Night caller | market system evening close; nightly grade aging only. |
| Persisted state / invariants | `lot.refusalReason` persisted via `withPersistedRefusalReason`; invariant balance checks; ledger disposal cost once-keyed. |
| Observation / alert | refusal notices name `sign_forward_contract`; `cropQualitySaleOverlay` advisory matrix; `refusedLotDisposal` disposal handle. |
| Ledger / NAV | refusal returns `priceCentsPerUnit: 0`, `settlementCents: 0`, `payableCents: 0`; a graded lot cannot be sold twice because the sale consumes the lot and stamps `incomePostedStamp`. |

## Failure-path matrix (the decisive evidence)

| Failure case | Intended fallback | Current source outcome | Class |
|---|---|---|---|
| No signed buyer for potato | hard stop, `NO_CONTRACT`, no cash mint | `contractSaleMode('potato', false) === 'no_contract'` → `noContractRefusal` → `settledLotPriceCents` returns refusal code **`NO_CONTRACT`**; handlers echo that code verbatim (`markets-tool-sell-spot.ts`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts`) | source-verified |
| `NO_CONTRACT` reaches the dispatcher | clean `rejected` envelope with an enabling tool | `tool-codes.ts` does **not** register `NO_CONTRACT`; `dispatcher.ts` line 1575 `isKnownToolCode(result.code)` is false → `HARNESS_ERROR` (`harness: true`), counted as a harness fault and 3-strike locked | **source-verified — POT-C1** |
| `sample`-grade potato at `processor` | refuse (per `POTATO_GRADE_OUTLET_ROWS.processor.sample = 'refuse'`) | `cropQualitySaleOverlay` is `advisoryOnly: true`; `cropQualityRefusal` has **no potato branch**; `settledLotPriceCents` applies only `GRADE_DISCOUNTS.sample = 0.15`, so the lot still pays 85 % — no refusal, no disposal | **source-verified — POT-H1** |
| Rot past holding window | downgrade / zero | `advanceStoredCropQuality` regrades root lots via `regradedRootGrade` and shrinks `valueCents`; sale still pays the shrunk value (not refused) — acceptable as a lower-grade sale, but the "refuse at buyer" promise is unenforced | source-verified |
| Feed/cull diversion | `CONTRACT_FALLBACK_FACTOR = 0.8` when no buyer is signed | For potato, strict `no_contract` means no 0.8 sale fallback; harvest book value still takes 0.8 (`crop-completion-harvest.ts`), which the observation advertises as a "spot fallback" (POT-M3) | source-verified |
| Graded lot sold twice | impossible | sale consumes lot and stamps `incomePostedStamp`; `settledLotPriceCents` guards `incomePostedStamp` and `refusalReason` | source-verified |

## Findings

- **POT-C1 (Critical)** — unregistered refusal codes convert the core guard path
  into a harness fault. This is a core-loop blocker and a rankability poison, not
  merely a bad message.
- **POT-H1 (High)** — the published potato outlet refusal matrix is advisory only;
  a sample lot can still be turned into cash at the specialty buyer.
- **POT-M3 (Medium)** — misleading fallback/enabling-tool hint (see stage 10).

The invariants (`state/invariants.ts#assertStateInvariants`) do prevent a refused
lot from becoming cash *inside the engine*, but the dispatcher harness fault means
the agent never receives a clean, recoverable refusal. This stage is therefore
**not functional** under the prompt's "Observable and recoverable" gate, even
though money is not minted.
