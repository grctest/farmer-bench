# Entity audit: Ventilated root cellar / root store (`ROOT-STORAGE-n` / `ROOT-STORE-n`)

Scope: the ventilated root store that holds potato and sugar-beet lots in cwt / t /
short_ton, its creation, occupancy, cure/clamp timing, decay, frost exposure, resale and
NAV. Source-first; no harness run.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Root weight accounting, the build path
  (cash + owner hours + duplicate-id refusal), the Night decay path with condition and
  clamp multipliers, frost exposure and structure resale all exist and are wired. But the
  build tool lives in the `operations` domain, cure/hold phases are reduced to lot-day
  arithmetic, and failed-structure spoilage does not reach root stores.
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

Critical 0 · High 0 · Medium 3 · Low 1.
