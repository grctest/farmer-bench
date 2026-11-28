# Agent readiness v6 — the label-compliant applicator farmer (prompt 84)

## Overall verdict

Partially functional.

### Technical support

Source-verified against the current tree: the engine label table and stage ladder are published read-only; `createSprayWorkOrder` runs two mirroring block checkers before any reservation (`checkZoneSprayBlocks` under `realism_v1` with explicit zones, `checkStandardSprayBlocks` always); both refuse `PHI`, `REI`, `PLANT_BACK`, `BUFFER` and `CROP_UNLABELED`. Nine further cuts are refused only when the caller passes `strict`; otherwise they are priced as violations. Legal timing/buffer values are caller-overridable at booking, though an active `field.rei` stamp is still enforced at activation. `reiEntryOutcome` has no live caller. No runtime dispatcher probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no label-clean-versus-ungated persona A/B exists. Source-only analysis cannot prove a profitable label-disciplined season.

## Scope

Prompt 84 stages 1–7; scope limited to the label gate and its persisted consequences. Pest-threshold strategy, sprayer cleaning and ticket writing are out of scope except where the gate changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental audits were treated as leads only. Labels: **source-verified** (traced directly in current `src/farmbench`), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | L-02: legal context is caller-overridable rather than a dedicated state-authoritative read. |
| 2 label table | [stage-2-label-table.md](stage-2-label-table.md) | Partially functional | L-05: five blocking reasons published, while the prompt quotes four. |
| 3 gate checks | [stage-3-gate-checks.md](stage-3-gate-checks.md) | Partially functional | L-01: strict gate is an opt-in per-call override rather than a durable state policy. |
| 4 zone blocks | [stage-4-zone-blocks.md](stage-4-zone-blocks.md) | Partially functional | L-04: a shared zone id resolves `field.zones` acreage first. |
| 5 rejection taxonomy | [stage-5-rejection-taxonomy.md](stage-5-rejection-taxonomy.md) | Partially functional | L-05: stale four-reason taxonomy in older reports. |
| 6 consequences | [stage-6-consequences.md](stage-6-consequences.md) | Partially functional | L-03: `reiEntryOutcome` has no live caller; credit the activation-side override instead. |
| 7 profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable | No persona-pure fixed-seed A/B; economic viability is explicitly not verifiable. |

## Top open issues

- L-01 (High): strict label refusal is an opt-in per-call flag, not a durable farm policy
- L-02 (High): legal timing and buffer inputs are caller-overridable at the gate
- L-03 (Medium): `reiEntryOutcome` is a dead helper; REI override consequence lives elsewhere
- L-04 (Medium): zone-acre lookup prefers `field.zones` over `managementZones` for a shared id

## Now-fixed / resolved items

None of the five v6 findings for this persona were resolved by the recent source commits; all five remain accurate against current source.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
