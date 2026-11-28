# Stage 4 — Rent and settlement

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `settle_crop_share` resolves once; fixed rent has no separate public settle tool (it is automatic). | src/farmbench/tools/registry/leases.ts#leasesToolEntries | source-verified | Pass (schema drift F20-03) |
| Reachable | Only `crop_share`/`flex` agreements pass the handler's structure check; fixed leases are rejected as double-charge risk. | src/farmbench/tools/registry/leases.ts#leasesToolEntries | source-verified | Pass |
| Executed | Flex schedules `crop_share_settlement`; crop-share requires a graded `bu` lot, engine price and bounded quantity. `leaseRentNight` posts fixed installments days 1 and 215. | src/farmbench/engine/lease-engine.ts#settleDueCropShare; src/farmbench/engine/finance/obligations-night.ts#leaseRentNight | source-verified | Pass |
| Effective | Caller economics are ignored; rent is floored at `annualRentCents`; but flex revenue basis is whole-farm cumulative `crop_sales` (F20-02). | src/farmbench/engine/lease-engine.ts#leaseStructureSettlement | source-verified | Partial |
| Observable / recoverable | `upcomingObligationItems` admits only three payable kinds and omits `crop_share_settlement` (F20-01); scheduled items clear after settlement. | src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS | source-verified | Partial |
| Settled / durable | Balanced `rent`/`cash` postings, lot consumption and scheduled-item removal prevent double posting; no runtime run observed. | src/farmbench/engine/ledger.ts#postLedgerEntry | source-verified | Pass |
| Repeatable / economical | Second settlement cycle structurally available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: execution and exactly-once posting are sound, but two attribution/observability defects and one schema mismatch remain.

## Findings touching this stage

- **F20-01 (Medium):** share settlement absent from payable wall.
- **F20-02 (Medium):** flex rent from cumulative whole-farm `crop_sales`.
- **F20-03 (Low):** schema advertises ignored caller economics.

See [findings-and-fixes.md](findings-and-fixes.md).
