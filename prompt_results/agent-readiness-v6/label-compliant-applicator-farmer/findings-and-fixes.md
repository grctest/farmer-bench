# Findings and fixes — label-compliant-applicator-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### L-02

**Severity:** High · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Legal timing and buffer inputs remain caller-overridable at the gate: `sprayLegalContextWithBuffer` gives numeric caller values precedence over state-derived `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays` and `distanceToSensitiveM` (`tools/work-order-planning.ts:395-411, :461-482`). Partial mitigations: plant-back falls back to `field.plantBackAppliedDay/Year`, and an active `field.rei.untilTick` is independently enforced at activation via `reiEntryBlocked`, so creation-time legality is still not state-authoritative.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Make active state stamps authoritative: when `field.rei.untilTick` or a plant-back stamp is active, ignore caller overrides (echo in `ignoredArgs`) and require a supervisor attestation seam for any manual timing override.

**Positive regression (proposed).** A field with an active REI stamp blocks booking even when the caller supplies `hoursSinceApplication=999`.

**Negative regression (proposed).** The same field with a large caller-supplied `hoursSinceApplication` books at creation and only fails at activation.

### L-03

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `reiEntryOutcome` is defined at `engine/crop-interventions.ts:359` and a full source scan still finds no caller outside its definition. By contrast `reiOverrideConsequence` has live callers in `crop-interventions.ts` and `registry-work-order-activation.ts`, and `REI_OVERRIDE_MODES` is published read-only by `tools/registry/w3-read-tools.ts`.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Delete `reiEntryOutcome` or make `crop-interventions.ts` call it from the same branch as `reiOverrideConsequence`.

**Positive regression (proposed).** An override booking produces exactly one persisted illness/WPS consequence through the live caller.

**Negative regression (proposed).** A second caller of the shim would double-charge the same override consequence.

### L-04

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Zone-acre lookup still prefers `field.zones` over `managementZones` for a shared id: `resolveZoneRequest`/`acresForZoneCreate` (`tools/registry-work-order-zones.ts:66-79, :213-217`) look up `field.zones[].acres` first and only then `field.managementZones[].acres`; a zone id present in both resolves to the realism acreage.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Reject ambiguous ids present in both seams with `AMBIGUOUS_ZONE`, or require an explicit `zoneSeam` argument and validate the resolved acres against the read tool.

**Positive regression (proposed).** A single-seam zone id books exactly the read acres.

**Negative regression (proposed).** A duplicated id across seams books `field.zones` acres while observation reports `managementZones` acres.

### L-05

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** The current public blocking taxonomy is five reasons — `{PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}` (`tools/work-order-label-checks.ts:276-283`) — while older prompt/report quotes list only four. The extra reason is live (`applySprayLabelChecks` emits `CROP_UNLABELED` at `:378`).

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Keep this audit as the current snapshot; no source change needed. Update stale report taxonomies to include `CROP_UNLABELED`.

**Positive regression (proposed).** An unlabelled product returns `LABEL_VIOLATION/CROP_UNLABELED` at creation.

**Negative regression (proposed).** A labelled product with no legal cut books normally.

Severity tally (open): High 1, Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **L-01 (High) — RESOLVED.** Strict refusal is no longer only a per-call flag: `strictLabelPolicy` derives strictness from `legal.labelPolicy`, `state.runConfig.labelPolicy`, or `rulesetId==='realism_v1'`, and `checkZoneSprayBlocks` ORs that with the per-call `strict` (`tools/work-order-label-checks.ts:322-348, :463-464`). A run using the realism_v1 ruleset now gets a durable strict gate without 

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/crop-operations.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — label-compliant applicator farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| L-02 | High | OPEN (source-verified) | Legal timing and buffer inputs remain caller-overridable at the gate: `sprayLegalContextWithBuffer` gives numeric caller values precedence over state-derived `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays` and `distanceToSensitiveM` (`tools/work-order-planning.ts:395-411, :461-482`). Partial mitigations: plant-back falls back to `field.plantBackAppliedDay/Year`, and an active `field.rei.untilTick` is independently enforced at activation via `reiEntryBlocked`, so creation-time legality is still not state-authoritative. | Make active state stamps authoritative: when `field.rei.untilTick` or a plant-back stamp is active, ignore caller overrides (echo in `ignoredArgs`) and require a supervisor attestation seam for any manual timing override. | A field with an active REI stamp blocks booking even when the caller supplies `hoursSinceApplication=999`. | The same field with a large caller-supplied `hoursSinceApplication` books at creation and only fails at activation. |
| L-03 | Medium | OPEN (source-verified) | `reiEntryOutcome` is defined at `engine/crop-interventions.ts:359` and a full source scan still finds no caller outside its definition. By contrast `reiOverrideConsequence` has live callers in `crop-interventions.ts` and `registry-work-order-activation.ts`, and `REI_OVERRIDE_MODES` is published read-only by `tools/registry/w3-read-tools.ts`. | Delete `reiEntryOutcome` or make `crop-interventions.ts` call it from the same branch as `reiOverrideConsequence`. | An override booking produces exactly one persisted illness/WPS consequence through the live caller. | A second caller of the shim would double-charge the same override consequence. |
| L-04 | Medium | OPEN (source-verified) | Zone-acre lookup still prefers `field.zones` over `managementZones` for a shared id: `resolveZoneRequest`/`acresForZoneCreate` (`tools/registry-work-order-zones.ts:66-79, :213-217`) look up `field.zones[].acres` first and only then `field.managementZones[].acres`; a zone id present in both resolves to the realism acreage. | Reject ambiguous ids present in both seams with `AMBIGUOUS_ZONE`, or require an explicit `zoneSeam` argument and validate the resolved acres against the read tool. | A single-seam zone id books exactly the read acres. | A duplicated id across seams books `field.zones` acres while observation reports `managementZones` acres. |
| L-05 | Low | OPEN (source-verified) | The current public blocking taxonomy is five reasons — `{PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}` (`tools/work-order-label-checks.ts:276-283`) — while older prompt/report quotes list only four. The extra reason is live (`applySprayLabelChecks` emits `CROP_UNLABELED` at `:378`). | Keep this audit as the current snapshot; no source change needed. Update stale report taxonomies to include `CROP_UNLABELED`. | An unlabelled product returns `LABEL_VIOLATION/CROP_UNLABELED` at creation. | A labelled product with no legal cut books normally. |

## Now-fixed / resolved since the 2026-11-28 snapshot
- **L-01 (High) — RESOLVED.** Strict refusal is no longer only a per-call flag: `strictLabelPolicy` derives strictness from `legal.labelPolicy`, `state.runConfig.labelPolicy`, or `rulesetId==='realism_v1'`, and `checkZoneSprayBlocks` ORs that with the per-call `strict` (`tools/work-order-label-checks.ts:322-348, :463-464`). A run using the realism_v1 ruleset now gets a durable strict gate without a per-booking flag. Caveat: `labelPolicy` is read via a cast and has no public setter; the standard ruleset still defaults to per-call opt-in. **Evidence: source-verified** against `b170effb`; runtime not re-probed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
