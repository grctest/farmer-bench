# Stage 9 — Specific duties: lease forms

**Verdict: Partial (High LL-01, LL-02).** Four distinct structures exist in the engine and settle differently, but only `fixed` and `grazing` are reachable from the provider tool surface, and the negotiated-lease outlet always books a `fixed` lease priced at the per-acre band maximum rather than the agreed price.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `create_lease`, `lease_pasture`, `settle_negotiated_lease`, `settle_crop_share` registered; `create_lease`'s provider schema omits `structure` (LL-02). |
| Reachable | **Fail (LL-02)** | Handler reads `structure` but generated provider keys for `create_lease` do not advertise it; only a direct dispatcher caller can select flex/crop-share. |
| Executed | Partial | `createLeaseAgreement` stores structure; `settle_negotiated_lease` hardcodes `'fixed'` (`leases.ts:621`). |
| Effective | Partial | `leaseStructureSettlement` differentiates fixed/grazing/flex/crop-share (`lease-engine.ts:557-621`); negotiated path discards structure and misprices rent (LL-01). |
| Observable and recoverable | Pass | `get_lease_status` publishes `structure`, installments, pending settlements; `settle_crop_share` echoes ignored price/share keys. |
| Settled and durable | Pass | Each structure settles through scheduled items and once-keyed ledger postings. |
| Repeatable and economical | Partial | Non-negotiated forms are viable and distinct; negotiated form collapses to one cash amount. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Four structures declared | `LeaseStructure = 'fixed' | 'flex' | 'crop_share' | 'grazing'` (`lease-engine.ts:48`); `LEASE_STRUCTURES` in `leases.ts:137-143` | source-verified |
| Fixed / grazing settle as installments | `payableLeaseInstallmentCents` excludes flex/crop-share (`lease-engine.ts:441-451`); `leaseRentNight` days 1/215 | source-verified |
| Flex responds to published index/revenue | `flexLeaseRentWithTriggerCents`, commodity cycle and stored revenue in `settleDueCropShare` (`lease-engine.ts:1187-1245`) | source-verified |
| Crop-share shares production risk and revenue | 50/50 split of graded lot revenue via `settledLotPriceCents` (`lease-engine.ts:1318-1391`) | source-verified |
| Grazing affects land state | `lease_pasture` writes `pastureAcres`, `forageKgHa`, `pastureFieldId` (`leases.ts:1517-1548`) | source-verified |
| **Negotiated lease always fixed and re-priced** | `settle_negotiated_lease` `structure:'fixed'`, `clampLeaseRentPerAcreCents(agreedPriceCents)` (`leases.ts:600-626`) | source-verified |
| **Flex/crop-share not in provider keys** | `TOOL_ARG_KEYS_BY_NAME['create_lease']` has no `structure`; `fallbackInputSchema`/`mutationToolArgKeys` (`registry.ts:435-444, 391-413`) | source-verified |
| No caller rent override on `create_lease` | catalog rent + `ignoredArgs` (`leases.ts:427-430, 520-523`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `create_lease` (generated schema, no `structure`), `lease_pasture` (generated), `settle_negotiated_lease` (generated, ignores `parcelId`/`landlordId`), `settle_crop_share` (closed schema), `get_lease_status`.
- **Registration/availability predicate:** leases entries orders 28, 28.5, 29.3, 29.5, 29.6; all `M/A/E` except status `'*'`; dry-run wrapping applies to `leases`.
- **Handler:** structure validation (`LEASE_STRUCTURES`), identity conflict, lessor resolution, lease/parcel/field materialization.
- **Engine mutation:** `createLeaseAgreement`, `state.leases`, `state.land`, `state.fields`, scheduled crop-share/flex items with stored funds.
- **Scheduler/Night caller:** `leaseRentNight` (fixed/grazing), `settleDueCropShare` (flex/crop-share), `crpRentalNight` (conservation).
- **Persisted state and invariants:** lease `structure`, `annualRentCents`, `installments`, `basis`, `animalUnitMonths`/`rateCentsPerAum`; `assertLeaseRentObligations` skips flex/crop-share installments.
- **Observation/alert:** `get_lease_status` with `pendingLeaseSettlements` quotes, `CROP_SHARE_*` notices.
- **Ledger/NAV settlement:** rent/crop_sales/cash entries; parcel `annualRentCents` participates in NAV rent obligations.
- **Exact source symbols:** `LeaseStructure`, `leaseStructureSettlement`, `createLeaseAgreement`, `catalogLeaseRentPerAcreCents`, `settleDueCropShare`, `grazingLeaseCents`.

## Open findings

LL-01 (High), LL-02 (High), LL-10 (Medium, cross-ref), LL-09 (Medium, cross-ref).

Runtime behavior was not re-probed; the schema omission and hardcoded structure are source-verified.
