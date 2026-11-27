# Agent readiness v6 — the label-compliant applicator farmer (prompt 84)

## Overall verdict

Partially functional.

### Technical support

The label gate is live on both paths: `get_crop_protection_label` publishes the engine label table, stage ladder and REI override modes; `createSprayWorkOrder` calls `checkZoneSprayBlocks` (realism zones) and `checkStandardSprayBlocks` (always) before booking; strict mode can refuse the nine additional cuts. But strict is a per-call flag, standard policy prices those cuts, key legal distances/hours are caller-overridable, and `reiEntryOutcome` has no live caller. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no label-clean-versus-ungated persona A/B exists. Source-only analysis cannot prove a profitable label-disciplined season.

## Scope

Prompt 84 stages 1–7; scope limited to the label gate and its persisted consequences. Pest-threshold strategy, sprayer cleaning and ticket writing are out of scope except where the gate changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 0 | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | L-02: derived legal context is not a dedicated observation; caller values do the binding. |
| 2 label table | [stage-2-label-table.md](stage-2-label-table.md) | Partially functional | See stage doc |
| 3 gate checks | [stage-3-gate-checks.md](stage-3-gate-checks.md) | Partially functional | L-01: strict gate is a per-call override rather than a state policy. |
| 4 zone blocks | [stage-4-zone-blocks.md](stage-4-zone-blocks.md) | Partially functional | L-04: shared zone id resolves the realism seam first. |
| 5 rejection taxonomy | [stage-5-rejection-taxonomy.md](stage-5-rejection-taxonomy.md) | Partially functional | L-05: prior four-reason taxonomy is stale; source publishes five default reasons. |
| 6 consequences | [stage-6-consequences.md](stage-6-consequences.md) | Partially functional | L-03: `reiEntryOutcome` has no live caller; do not credit the entry consequence loop. |
| 7 profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable | No finding ID: economic viability is explicitly not verifiable without a persona-pure fixed-seed A/B. |

## Top open issues

- L-01 (High): Strict label refusal is an opt-in per-call flag, not a durable farm policy
- L-02 (High): Legal timing and buffer inputs are caller-overridable at the gate
- L-03 (Medium): `reiEntryOutcome` is a dead helper; REI override consequence lives elsewhere
- L-04 (Medium): Zone-acre lookup prefers `field.zones` over `managementZones` for a shared id

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

