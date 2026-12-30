# Stage 04 — Sale or payment resolution

**Verdict: Partially functional (`source-verified`).**
The gate is applied by every eligible outlet and no caller can name a premium, but with PF-01 in place the gate always falls through to "withheld" for a pollinator crop claim because records cannot complete.

## Public surface and outlets

`resolveCertificationSale` (`src/farmbench/engine/certifications.ts:1133`) is the only function that computes a certification premium. There is no caller-supplied premium or certification argument on any sale tool.

| Outlet tool | Call site | Definitions | Sale units | Records gate | Withheld response |
|---|---|---|---|---|---|
| `sell_spot` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:388` | `context.catalog.certifications.certifications` | `quantity` | `resolveCertificationSale` → `certificationPremiumPct(..., {requireRecords:true})` | `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `enablingTool: 'log_certification_record'` |
| `sell_direct` | `src/farmbench/tools/registry/market-channels.ts:1280` | catalog definitions via outlet context | sale units | same | `premiumWithheldReason` + ids (no `enablingTool`) |
| `settle_elevator` | `src/farmbench/tools/registry/logistics.ts:1998` | catalog definitions | ticket units | same | ticket line with withheld reason + `enablingTool` |
| `settle_specialty_contract` | `src/farmbench/tools/registry/markets-specialty.ts:1906` | `context.catalog.certifications.certifications` | settled quantity | same | `certificationWithheldReason` |
| `send_to_processing` | `src/farmbench/tools/registry/markets.ts:2336` | catalog definitions | processed quantity | same (`processorOutlet`) | withheld reason |
| `sell_forage` | `src/farmbench/tools/registry/markets.ts:1314` | `certificationsWithTransitional` | forage quantity | same | premium pct only (no withheld reason) |

## Trace: eligibility → premium → ledger

1. **Active claims only.** `activeCertifications` (`certifications.ts:246`) returns applications whose derived `certificationStatus` is `certified`; `applying`, `suspended` and `expired` claims cannot pay.
2. **Crop coverage.** `certificationCoversCrop(definition, cropId)` (`certifications.ts:234`) rejects crops outside `crop_ids` (corn, wheat etc. get 0%). `resolveCertificationSale` filters `active` by `certificationCoversCrop` on the market-normalized crop id.
3. **Outlet rules.** `local_csa` requires the channel's `requires_certification` to match; livestock-product certifications are withheld at non-processor outlets. `pollinator_friendly` has no outlet-specific restriction and no `product_ids`.
4. **Records authority.** `certificationPremiumPct(..., { requireRecords: true })` (`certifications.ts:275`) skips any application where `certificationRecordsComplete` (`certifications.ts:614`) is false. There is no other route to a nonzero percentage.
5. **Audit side-effect.** For each active application with incomplete records, `resolveCertificationSale` calls `certificationAuditDecision` (annual seeded draw). A fired draw suspends the claim via `suspendCertification`, calls `recordViolation({kind:'certification_fraud'})`, and sets `fraudCaught` (premium 0). A skipped draw leaves the claim active but withheld.
6. **Withheld notice.** If an eligible percentage exists but records are incomplete (or suspended), the outcome carries `premiumWithheldReason` and a `CERTIFICATION_PREMIUM_WITHHELD` notice; state otherwise keeps the unsold cropped inventory.
7. **Volume cap.** For a crop certification the premium is bounded by a persisted cumulative ledger: `capUnits = application.acres * 200`; `used` is read from `programsState.funds['cert_premium_units:<applicationId>:<yearIndex>']`; `paidPct = basePaidPct * eligibleUnits / saleUnits`; the ledger is updated in the returned state. Re-sending the same sale is idempotent at the dispatcher (`invokeTool` / `dispatcher` call-id content key) and the cumulative ledger caps repeated small sales.
8. **Price application.** `sell_spot` computes `effectivePrice` from the canonical quote × `(1 + certificationPremiumPct/100)` before settlement (`markets-tool-sell-spot.ts:695,716`). `settle_specialty_contract` applies the same `(1 + pct/100)` to payable cents.
9. **Settlement persistence.** The sold state is returned from the outlet handler and consumed by lot/ledger posting; sale tools accept and echo caller price args but never use them for the certification premium.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Exposed | Every qualifying pollinator outlet calls `resolveCertificationSale` | `source-verified` | Pass |
| Reachable | A certified, complete pollinator claim yields 6% on eligible crops | `source-verified` logic | Logic pass; **record path blocked by PF-01** |
| Executed | Premium only with `certificationRecordsComplete` (no caller override) | `source-verified` | Pass |
| Effective | Premium multiplies sale price; capped at 200 units/acre/year by persisted ledger | `source-verified` | Pass |
| Effective | Ineligible crop yields 0 premium | `source-verified` (`certificationCoversCrop`) | Pass |
| Observable | Withheld path returns reason + ids (+ `enablingTool` on spot/elevator) | `source-verified` | Pass (direct/forage omit tool) |
| Safe | Caller cannot forge premium or certification | `source-verified` (no argument; ignored price args echoed) | Pass |
| Idempotent | Duplicate identical sale call is deduplicated; cumulative cap covers repeats | `source-verified` (dispatcher idempotency; ledger) | Pass |

## Other grain outlets (no premium, therefore no gate)

`deliver_to_coop` (`community.ts:766`), `trade_with_neighbour` (`community.ts:1131`), `settle_negotiated_sale` (`advanced-systems.ts:813`) and the finished-good helper (`markets.ts:281`) call `sellSpotLot` directly without `resolveCertificationSale`. They therefore pay no certification premium at all, so they cannot be used to claim one or bypass the records gate. The premium is only offered at the outlets listed above. If product intent is that every crop outlet awards the certification premium, those four would need the same gate; as implemented there is no money-mint route, only a "no premium elsewhere" asymmetry.

## End-to-end consequences today

- `pollinator_friendly` is enrolled, then no field record can corroborate → `recordsComplete` false → every sale returns `premiumPct: 0` and a withheld notice. The 6% premium cannot be realised on a crops-only farm.
- If a herd procedure is filed as a record (wrong-domain path), the sale pays 6% up to the 200 units/acre/year cap. The gate itself is then honest (it reads persisted completeness, not a caller label).
