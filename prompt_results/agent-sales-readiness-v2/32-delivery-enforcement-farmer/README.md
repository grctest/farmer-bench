# Delivery enforcement — agent-readiness audit

Lens: a run-level seam turns spot sales into delivery-required; default runs may silently settle
direct. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface
(no live model provider).

**Verdict: READY-WITH-GAPS.** The run-level authority `deliveryEnforcementEnabled` returns true for
the `standard` run config, and both `settle_elevator` and `schedule_delivery` honour it. But
`sell_spot` adds a local `hasDeliveryInfrastructure` guard that does not recognise `standard`, so in
a plain `--seed 1` run the DELIVERY_REQUIRED branch is skipped and the sale settles direct unless
the caller passes `enforceDelivery: true`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Flag echoed; not shown before sale. |
| 2 | Flag source | [02-flag-source.md](02-flag-source.md) | State-derived; `standard` → true. |
| 3 | Sell branches | [03-sell-branches.md](03-sell-branches.md) | Both branches exist; guarded by infra check. |
| 4 | Booking dependency | [04-booking-dependency.md](04-booking-dependency.md) | Enforced sale requires booking/haul. |
| 5 | Settlement path | [05-settlement-path.md](05-settlement-path.md) | Cash at delivered ticket, not offer. |
| 6 | Default-run probe | [06-default-run-probe.md](06-default-run-probe.md) | Default run settles direct (source). |
| 7 | Evidence | [07-evidence.md](07-evidence.md) | Forced run pays freight/queue. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Seam changes outcomes; no probe run. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
