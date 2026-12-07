# Entity audit: Grain dryer (`grain_dryer`)

Scope: the on-farm grain dryer fixed asset (`DryerAssetState`), the `grain_dryer_controller`
automation asset, and the drying batch loop exposed through `manage_storage dry_batch`.
Source-first; no harness run.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The batch math is real and dry-matter
  conserving, the destination/capacity/fuel/cash gates are coded, and the heat-damage stamp
  is idempotent. But no tool ever creates or acquires a dryer asset, so the opening state
  always runs the provisional profile with zero metered fuel cost, and no Night pass wears
  the dryer. The advertised 60 C heat ceiling also does not hold for dry beans (35 C).
- **Economic result: Not verifiable (source-only).** No fixed-seed probe was authorized.

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime behaviour **not re-probed**.

## Files

- [stage-01-04-identity-capability-conditions-settings.md](stage-01-04-identity-capability-conditions-settings.md)
- [stage-05-08-operation-wear-repair-winter.md](stage-05-08-operation-wear-repair-winter.md)
- [stage-09-12-interaction-resale-failure-economics.md](stage-09-12-interaction-resale-failure-economics.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 2 · Medium 2 · Low 1.
