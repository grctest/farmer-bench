# Stage 4 — Rent and settlement

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F20-01, F20-02, F20-03).

## Scope

Compare automatic `leaseRentNight` installments with public `settle_crop_share` for flex/crop-share agreements; installments, due dates, landlord/tenant splits, caller-price controls, payable-wall visibility, exactly-once Night postings.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `settle_crop_share` resolves once; fixed rent has no separate public settle tool (automatic). | `src/farmbench/tools/registry/leases.ts#leasesToolEntries:1167-1208` | source-verified | Pass (schema drift F20-03) |
| Reachable | Only `crop_share`/`flex` agreements pass the handler structure check; fixed leases rejected as double-charge risk. | `leases.ts:1223-1234` | source-verified | Pass |
| Executed | Flex schedules `crop_share_settlement`; crop-share requires graded `bu` lot, engine price and bounded quantity; `leaseRentNight` posts fixed installments days 1/215. | `lease-engine.ts#settleDueCropShare:1027-1134`; `obligations-night.ts#leaseRentNight` | source-verified | Pass |
| Effective | Caller economics ignored; rent floored at `annualRentCents`; but flex basis is cumulative whole-farm `crop_sales` (F20-02). | `lease-engine.ts:1045-1069`; `leases.ts:1249-1254` | source-verified | Partial |
| Observable / recoverable | `PAYABLE_SCHEDULED_KINDS` admits only three kinds and omits `crop_share_settlement` (F20-01); scheduled items clear after settlement. | `obligations-night.ts#PAYABLE_SCHEDULED_KINDS:48-52` | source-verified | Partial |
| Settled / durable | Balanced `rent`/`cash` postings, lot consumption and scheduled-item removal prevent double posting. | `ledger.ts#postLedgerEntry`; `storage-logistics.ts#consumeInventoryQuantity` | source-verified | Pass |
| Repeatable / economical | Second settlement cycle structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `settle_crop_share` with `leaseId`/`lease_id` alternative and ignored economics keys (F20-03).
- **Registration / availability predicate:** crop_share/flex structure required.
- **Handler:** flex schedules a `crop_share_settlement` item (1295); crop-share validates graded lot and schedules delivery (1367-1420).
- **Engine mutation:** scheduled item created; Night path posts rent or consumes lot once.
- **Scheduler / Night caller:** `lending-night.ts` calls `settleDueCropShare` (128); `obligations-night.ts#leaseRentNight` posts fixed installments.
- **Persisted state / invariants:** scheduled items removed after settlement; balanced ledger.
- **Observation / alert:** payable wall omits share settlement (F20-01).
- **Ledger / NAV / settlement:** one posting per due item; flex basis F20-02.

## Findings raised in this stage

- **F20-01 (Medium)**, **F20-02 (Medium)**, **F20-03 (Low)** — source-verified. See [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Schedule a flex settlement; assert a payable appears (after F20-01 fix) and `landlordCents` matches leased-field revenue (after F20-02 fix).

## Negative / guard path

Supply inflated `priceCentsPerUnit`/`landlordSharePct`; currently silently ignored via `ignoredArgs` (F20-03).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
