# Gate 7 - Recoverable at real cost

Repair/rebuild, protection, cleanup, refuel and generator service are reachable,
bounded and charged once without erasing history.

## Verified (source-verified)

- `repair_structure` prices from the full-condition basis, caps gain per call,
  and clears `stormDamagePct` only at full condition.
- `repair_infrastructure_asset` restores assets; `protectAssetsFromFlood`
  (sandbagging) is a paid protection.
- Incident response and cleanup are priced playbooks with once-keyed postings.
- `refuel`, `scheduleFuelDelivery`, `refuel_generator` recover fuel; `service_automation`.
- Protected structures can be rebuilt after sale; `enableGreenhouseClimate`
  re-opens a climate seam.
- Fuel leak cleanup restores litres but not a contamination stamp.

## Gaps

- A damaged greenhouse has no repair incentive in the quality path because its
  benefit is condition-blind (F1).
- Protected energy shortfall is not recorded as a payable (F2).

## Verdict

Recovery is priced and once-only; the protected-cultivation recovery is not
economically motivated.
