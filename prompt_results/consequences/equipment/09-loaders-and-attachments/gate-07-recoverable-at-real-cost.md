# Gate 7 - Recoverable at real cost

Reconfigure, refuel/service, repair, construct rework, inspect/repair and
cleanup are reachable, bounded and charged once.

## Verified (source-verified)

- **Reconfigure:** `configure_machine` restamps the attachment, charges switch hours.
- **Refuel:** `refuel` fills from the yard tank at delivered price.
- **Service/repair:** `schedule_maintenance`, `repair_machine`
  (`repairQuoteCents`/`repairDowntimeDays`), shop `orderParts`/`openRepairJob`/
  `completeRepairJob`.
- **Construct rework:** another construct order adds up to 10 points; idempotent
  by work-order id.
- **Inspection/repair of assets:** `inspect_infrastructure_asset` and
  `repair_infrastructure_asset` (cash repair, or work-order-backed gain).
- **Cleanup:** spill contain/clean and fire cleanup are once-keyed.

## Gaps

- Recovery from misuse has no cost to recover: the misuse uplift and tip hazard
  are never applied (F1), so there is nothing to repair.
- Attachments cannot be cleaned of residue: `clean_implement` restricts
  `CLEANABLE_KINDS` to `tillage`/`planter` (`machinery-logistics.ts:427`), so a
  muddy loader bucket has no cleanout action (F6).

## Verdict

Recovery is priced and once-only for the live paths; misuse and attachment
cleaning are missing.
