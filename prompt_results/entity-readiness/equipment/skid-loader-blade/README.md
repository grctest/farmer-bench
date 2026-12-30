# skid loader blade — FarmBench individual-entity audit

Prompt: `prompts/plan-prompt/equipment-40-skid-loader-blade.md`.
Audited entity: `skid_loader_blade` — "Skid loader blade", loader, T1, 2.1 m
working width, 180,000¢ new / 90,000¢ used / 4,800¢/month lease.

Audit date: 2026-12-29. Evidence is re-derived from the current `src/` and
`lat.md/` tree; no earlier audit report is used as evidence.

## Persona framing

- Seed: fixed `1` (any provider run in this audit would use seed 1).
- Ruleset: `realism_v1` (the sole ruleset).
- Opening scenario: standard `buildStartingState` — 40-acre starting lease,
  opening fleet, six structures at 60–80% condition.
- Horizon: 365 days × 4 phases (1,460 ticks).
- Agent loop: acquire the blade (new/used/lease), configure it to the skid
  loader, bind it to a `construct` structure work order, work the order,
  service/repair/lay it up, then resell it and read NAV.

## Verdict

**Partially functional** — the attachment is a real, distinct catalog machine
with a complete acquisition → configure → construct → wear → service → resale
loop, but two gates are not honest:

- **Critical (EQ-C1):** a completed construct job grants a flat
  `CONSTRUCT_CONDITION_GAIN_PCT = 10` structure condition points regardless of
  acres/hours worked, minting ~285,000–357,000¢ NAV per structure per year for
  minutes of blade time.
- **High (BLF-H1):** the loader construct suitability (`subTask`) and overload
  (`actualLoadT`) gate is unreachable through the public work-order surface, so
  a bare loader or wrong attachment can complete a construct job whenever the
  order omits `requiredAttachmentId`.

Technical support: working end to end in source (every stage has a real
tool → handler → engine mutation → observation → ledger/NAV path).

Economic result: **not re-probed** (no fixed-seed dispatcher run was
authorised). Source arithmetic shows the blade's own resale is dominated by the
25% used haircut and that its only positive return is the flat construct grant
(see 10-profit-invariants-repeatability.md).

## Evidence classes

- `source-verified` — read directly from the current tree.
- `committed-artifact` — a checked-in test or generated JSON asserts it.
- `runtime-probed` — none in this pass; no dispatcher, `bun test`, or provider
  run was executed.
- `historical` — prior report IDs, not current status.

## Report contents

- [01-identity-catalog.md](01-identity-catalog.md)
- [02-acquisition-distinctness.md](02-acquisition-distinctness.md)
- [03-configuration-mount.md](03-configuration-mount.md)
- [04-construction-work.md](04-construction-work.md)
- [05-field-conditions-wear.md](05-field-conditions-wear.md)
- [06-service-repair-layup.md](06-service-repair-layup.md)
- [07-observation-alerts.md](07-observation-alerts.md)
- [08-resale-nav.md](08-resale-nav.md)
- [09-failure-modes-recovery.md](09-failure-modes-recovery.md)
- [10-profit-invariants-repeatability.md](10-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
