# Gate 5 - Persistent

Health, SCC, contamination, spoilage, temperature history, wear, hours and
service debt survive documented ticks/phases/years.

## Evidence (source-verified)

- Herd `scc`, `mastitis`, `tankTempC`, `unitProduct` buckets, `lactationDay`,
  treatments/withdrawals persist on the herd record.
- Milk lots persist grade, moisture/quality and source-herd lineage in
  inventory until sold or disposed.
- Machine `condition`, `engineHours`, `lastServiceEngineHours`,
  `calibrationDays`, `linerHours`, `outOfService`, `readyTick` persist.
- `fedTMRUntilDay/Year` persists across the year boundary.
- Year rollover does not clear SCC, condition, calibration stamps or
  withdrawals in source; lay-up is year-scoped.
- No 730-day replay was executed (not re-probed).

## Verdict

Persistent in source. Runtime carryover: not re-probed.
