# Gate 9 — Settled and durable

**Gate verdict: PASS for the live postings; PARTIAL for the unreachable rescue legs.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Product use | `crop_protection`/inventory at settlement | per order completion | journal |
| Work-order fuel/wear | `fuel`/`inventory` or cash; `repairs`/cash | per progressed pass | journal |
| Cleanout | `crop_protection`/cash 4,000 | none (repeatable by design) | journal |
| Rinsate | `crop_protection`/cash 1,500 (+25,000 fine) | `RINSE-<year>-<day>-<machine>` | journal + record |
| Storage | `crop_protection`/cash | record append | journal |
| Repair | `repairs`/cash/inventory | `repairLedgerOnceKey` | journal |
| Drift complaint | neighbour standing, no cash | one notice id per order/neighbour | state |
| Stop breach | `crop_protection`/cash rebook | one notice id | journal |
| Boom spill | **no posting path** (no writer) | n/a | n/a |
| Machine spill cleanup | `losses`/cash | per-spill once-key | journal (unreachable) |
| Fire loss/cleanup | `losses`/cash | per-fire keys | journal |

## Duplicate-hook checks

- Legal rinsate is idempotent per machine/day; a repeat returns
  `ALREADY_CONTAINED`.
- Cleanout is intentionally repeatable but is charged each time; there is no
  double-heal because residue is already absent after the first.
- Repair and fire legs are once-keyed.
- Spray completion applies field effects once per order; zoned spray commits once per zone.

## NAV reconciliation

Crop inventory and growing stands are valued by state; the spray expense and
fines reduce cash once. The missing outlet gate means contaminated output keeps
its ordinary grade value, so NAV does not reflect the persisted residue.

## Evidence

Source-verified. Replay execution: **not re-probed**.
