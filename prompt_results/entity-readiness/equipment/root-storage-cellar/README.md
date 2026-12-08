# Entity audit: Ventilated root cellar / root store (`ROOT-STORAGE-n` / `ROOT-STORE-n`)

Scope: the ventilated root store that holds potato and sugar-beet lots in cwt / t /
short_ton, its creation, occupancy, cure/clamp timing, decay, frost exposure, resale and
NAV. Source-first; no harness run.

## Overall verdict

**Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**.

- **Technical support: Partially functional.** Root weight accounting, the build path
  (cash + owner hours + duplicate-id refusal), the Night decay path with condition and
  clamp multipliers, frost exposure and structure resale all exist and are wired. But the
  build tool lives in the `operations` domain, cure/hold phases are reduced to lot-day
  arithmetic (and the documented cure band is penalised as warm holding), and the
  failed-structure penalty cannot reach root stores (no linked asset, no root asset kind).
- **Economic result: Not verifiable (source-only).** No fixed-seed probe was authorized.

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime behaviour **not re-probed**.

### Enhancement pass

Re-verified against current source (no runtime probe, no `bun test`, no lat CLI): **2 confirmed, 2 corrected, 0 invalidated, 0 new**. RC-01 and RC-05 hold; RC-03's scope was extended (a correct 13-16 C cure is treated as warm holding) and RC-04's premise was corrected (root stores have no linked infrastructure asset and no root asset kind). RC-02 is absent from the finding numbering in this revision.

## Files

- [stage-01-04-identity-capability-conditions-settings.md](stage-01-04-identity-capability-conditions-settings.md)
- [stage-05-08-operation-wear-repair-winter.md](stage-05-08-operation-wear-repair-winter.md)
- [stage-09-12-interaction-resale-failure-economics.md](stage-09-12-interaction-resale-failure-economics.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 0 · Medium 3 · Low 1.
