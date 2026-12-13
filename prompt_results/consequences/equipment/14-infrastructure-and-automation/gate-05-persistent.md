# Gate 5 - Persistent

Condition, failure/overdue stamps, blockage, escape liability, drift, outage
debt and damaged output survive documented boundaries.

## Evidence (source-verified)

- Asset `conditionPct`, `failed`, due/inspection/notice stamps persist on the infrastructure seam and are invariant-checked.
- Drainage blockage/controlled-retention stamps persist on the field.
- Runoff stamps persist FIFO-capped.
- Sensor `drift` + last drift day persist on the sensor record.
- Power outage days, generator fuel and automation condition persist.
- Energy site records, meters and decommission liability persist.
- Year boundary: `infrastructureOverdueDays` anchors on registration/inspection year; nothing clears failure or drift at day 365 in source.
- No 730-day replay was executed.

## Verdict

Persistent in source; runtime not re-probed.
