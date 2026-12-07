# Stage 4 — Settlement and once-only posting

## Stage question

Does `settlePowerExport` post cash once, reject a duplicate specifically, and honour the lien guard?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One entry per name; alias documented in data. |
| Reachable | Pass | source-verified | Needs a positive meter balance. |
| Executed | Pass | source-verified | Shared handler. |
| Effective | Pass | source-verified | Cash posts at the quote; meter zeroed. |
| Observable | Pass | source-verified | Data returns kWh, tariff, credit, accumulated kWh, stamps. |
| Settled & durable | Partial | source-verified | Ledger and meter stamps persist; meter fields are not invariant-checked (PE-03). |
| Repeatable | Pass | source-verified | Sequence guard re-opens only after a new credit. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Duplicate guard | `#settlePowerExport` 635-655 | source-verified | `ALREADY_SETTLED` when a same-year sequence is already consumed. |
| No balance | 656-665 | source-verified | `NO_POWER_EXPORT`, `enablingTool: settle_energy_contracts`. |
| Cash post | 666-678 | source-verified | cash debit / other_income credit. |
| Meter reset and stamps | 679, 689-709 | source-verified | `exportMeterKwh: 0`, totals, year/day/sequence. |
| Lien guard | `diversification.ts#powerExportLienBlock` 83-96 | source-verified | `lienSaleGuard` over `power_export` + each site id. |
| Lien code | `settlePowerExportTool` 119-125 | source-verified | `SALE_REQUIRES_LIEN_RELEASE`. |
| Second call never pays | after settlement meter is 0 → `NO_POWER_EXPORT`; with a fabricated meter but no new sequence → `ALREADY_SETTLED` | source-verified | Pays nothing either way. |

## Trace

`sell_power_export`/`settle_power_export` → `settlePowerExportTool` → `powerExportQuoteCents` → `powerExportLienBlock` → `settlePowerExport` → `powerAvailable` gate → sequence guard → balance guard → ledger → meter/stamps → dispatcher `assertLeverageState`.

## Source-verified specifics and gaps

- Once-only posting is correct: a paid balance cannot be paid again without a new meter credit (source-verified).
- The duplicate path is `NO_POWER_EXPORT` when the meter is empty and `ALREADY_SETTLED` only when a balance exists but its sequence was consumed; both are specific and non-destructive (PE-06 observation, Low).
- Lien gate is enforced before settlement; it also fires with an empty meter (PE-04).
