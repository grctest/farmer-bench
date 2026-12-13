# Gate 10 - Repeatable and economical

A second lactation/season reaches a terminal state without harness faults;
guard paths fail safely and support cost is separate from economic viability.

## Assessment

- **Termination:** lactation has a 305-day curve and dry-off (`dairyDryOffDue`), so a season reaches a non-lactating terminal state; tank/tick loops are bounded.
- **Fail safely:** missing parlor, unavailable tank, over-capacity parlor, fuel reserve and grounded machine return codes without partial writes.
- **Second season:** dry-off, rebreeding and calving continue; persisted SCC/condition do not silently reset.
- **Economical:** no run executed. Capital cost (mixer 3.5M, parlor 9.0M, tank 2.2M cents) plus service/calibration vs milk revenue is not measured here.

## Verdict

Repeatable in source structure; economic viability not verifiable without a run.
