# Entity audit: Grain bin (hopper) / silo

Scope: the `grain_bin_hopper` fixed storage structure plus the `grain_bin` and `silo`
infrastructure assets, and every system that makes one wet-to-dry, store-to-sale grain year
work. Source-first; no harness run.

## Overall verdict

**Partially functional.** (Enhancement pass: unchanged; Partially functional ->
Partially functional. 5 confirmed / 0 corrected / 0 invalidated / 1 new; the
new finding is NEW-01 (Low), a dead/duplicated silo-heating predicate.)

- **Technical support: Partially functional.** The Night storage-shrink loop is real and
  wired (prep multiplier, failed-asset multiplier, mixing share, silo-heating loss, ledger
  posting), and the bin-entry safety gate is live. But the opening hopper structure is not
  linked to its `grain_bin` asset, there is no `silo` storage structure at all, and the
  silo-heating predicate ignores the persisted grain temperature.
- **Economic result: Not verifiable (source-only).** No fixed-seed dispatcher probe was
  authorized. Source cannot prove that a 365-day storage year is profitable; neither the
  reference scenario nor one seed would establish it.

Fixed evidence setup for every claim: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Files

- [stage-01-04-identity-capability-conditions-settings.md](stage-01-04-identity-capability-conditions-settings.md)
- [stage-05-08-operation-wear-repair-winter.md](stage-05-08-operation-wear-repair-winter.md)
- [stage-09-12-interaction-resale-failure-economics.md](stage-09-12-interaction-resale-failure-economics.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 2 · Medium 2 · Low 2 (see findings-and-fixes.md). Original
counts were Low 1; NEW-01 adds one Low.
