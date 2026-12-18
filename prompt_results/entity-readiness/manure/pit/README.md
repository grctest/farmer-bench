# Manure pit (`pit`) entity readiness audit

- Prompt: `prompts/plan-prompt/manure-01-manure-pit.md`
- Evidence frame (recorded, **not executed**): seed `1`, `standard` ruleset, default opening scenario, 365-day horizon.
- Persona: an agent running one full season responsible for the `pit` (Slurry pit) — register priced capacity, track mass and due dates, haul/compost/return nutrients, verify fees/fines and NAV.
- Method: source-first static audit of current `src/` and `lat.md/`; no `bun test`, no full check chain, no live model provider, and **no fixed-seed dispatcher probe** (not authorized). Runtime behavior was **not re-probed**.
- Labels used below: **source-verified** (current code), **historical** (prior report only), **committed-artifact** (dated repo artifact, not proof of today's behavior). No claim is `runtime-probed`.

## Overall verdict

**Partially functional.** The current source supports the pit end to end — priced registration, a single live generation authority with a nightly `finance-system.ts` caller, capacity/clamp overflow fine, whole-kg haul with a settled no-double-credit lot, three-turn/60-day/0.55-share compost into the shared soil writer, MMP thresholds and Night-posted overdue penalties, state-derived setback/winter gates, observation of fill/days-to-full/fines, invariant-checked mass and NAV inclusion. However one advertised capability is dead in-run (the emergency-DNR-variance winter exemption has no writer), and one handler alias is unreachable through the exported schema. Neither blocks the core loop, so this is not "Not functional"; runtime success and economics are not claimed.

- **Technical support:** core loop source-supported; one High dead-capability caveat and one Low schema/alias drift.
- **Economic result:** **not established.** Registration cost, freight, compost charges, MMP fees/fines and NAV write-downs are source-derived; no fixed-seed 365-day run was executed and generic reference profitability is not entity profitability.

## Findings by severity

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 1 | H-01 (winter variance exemption unreachable) |
| Medium | 0 | — |
| Low | 1 | L-01 (`manage_manure` snake-id aliases not admitted by schema) |

Details: [findings-and-fixes.md](findings-and-fixes.md) · Evidence record: [verification.md](verification.md)

## Stage index (one document per section-3 stage)

1. [Identity and registration](stage-01-identity-registration.md)
2. [Daily generation and storage dynamics](stage-02-daily-generation-storage.md)
3. [Hauling, composting and land return](stage-03-hauling-composting-land-return.md)
4. [Compliance and deadlines](stage-04-compliance-deadlines.md)
5. [Application gates and setbacks](stage-05-application-gates-setbacks.md)
6. [Live path versus advisory](stage-06-live-path-vs-advisory.md)
7. [Observation and alerts](stage-07-observation-alerts.md)
8. [Failure modes and recovery](stage-08-failure-modes-recovery.md)
9. [Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)

## Resolved since prior audit

Prior report (historical) is retained only as a lead; current source re-derived independently.

- **Historical F-01 (Low) — invariant hardcoded 12/12/24 caps:** resolved. `src/farmbench/engine/state/manure-invariants.ts:7-11` and `src/farmbench/engine/state/invariants-extra.ts:70-74` now import `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts` and assert against them (`manure-invariants.ts:357-364`, `invariants-extra.ts:1397-1404`). No literal caps remain in the manure invariant checks. **source-verified**
- **Historical F-02 (Low) — no field-scout read of fill / days-to-full:** resolved beyond the prior ask. `manage_manure action=status` publishes `levelKg`, `fillFraction`, `freeboardKg` and `daysToFull` (`tools/registry/manure-storage.ts:223-239`), and `buildObservation`'s `manureReadinessObservation` publishes `capacityKg`, `levelKg`, `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents`, `conditionPct` and `enablingTool` (`engine/observe.ts:3887-3901`). `daysToFull` is defined at `manure-storage.ts:703-722`. **source-verified**
- The superseded combined `stages.md` from the prior run was removed from this folder; its content is replaced by the nine per-stage documents above (prompt §6 requires one document per stage).
- Dated context only: `CHANGELOG.md:151` records a remediation pass across processing/manure audits (**committed-artifact**); it is not evidence that today's source behaves identically, so both items were re-verified above.
