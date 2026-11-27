# Mulcher (`mulcher` / "Mulcher") — individual-entity audit index

This folder is the standalone audit of one implement, the `mulcher`, under the
contract in `plan-prompt/equipment-22-mulcher.md`. It contains one document per
section-3 stage, a ranked findings list, and a verification ledger.

## Persona and evidence posture

- **Seed:** 42 (fixed, recorded). `standard` ruleset, default opening scenario,
  horizon 365 days / 1460 ticks, four-phase clock.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized. No
  `bun test`, no full check chain, no live provider was run. Every claim below
  is `source-verified` against current `src/` unless explicitly marked
  `committed-artifact` (catalog/reference file) or `historical` (prior audit,
  used only for ID continuity, never for status).
- Source-first: findings were derived from `src/farmbench/**` before any
  `agent-readiness*/`, `agent-sales-readiness*` or `code-quality*` report was
  consulted. Those reports contribute no status claims here.
- No source, test, catalog, config or `lat.md/` file was modified.

## Verdicts

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially supported** — identity, acquisition, settlement and observation are wired; the machine-specific compatibility, capacity, fuel and lay-up gates are not. |
| Economic viability | **Not verifiable** at runtime from a source-only audit. Source-derived economics are live inputs but caller-controlled work rates and unpriced termination paths prevent a fixed-seed profitability claim. |

**Finding counts:** Critical 0 · High 6 · Medium 4 · Low 3 (13 total).

## Stage documents

1. [Identity, catalog and discovery](stage-1-identity-catalog-discovery.md)
2. [Acquisition: cash, lease and used condition](stage-2-acquisition.md)
3. [Work enabled and compatibility](stage-3-work-enabled-compatibility.md)
4. [Best and worst field conditions](stage-4-field-conditions.md)
5. [Settings and calibration](stage-5-settings-calibration.md)
6. [Operation, capacity, buffers and refuel](stage-6-operation-capacity-refuel.md)
7. [Wear, service and breakdown](stage-7-wear-service-breakdown.md)
8. [Repair and parts](stage-8-repair-parts.md)
9. [Winter lay-up and cold start](stage-9-layup-cold-start.md)
10. [Interaction with the crop and enterprise served](stage-10-crop-interaction.md)
11. [Resale, auction and NAV](stage-11-resale-auction-nav.md)
12. [Failure modes and recovery](stage-12-failure-modes.md)
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md)

## Supporting documents

- [Findings and fixes](findings-and-fixes.md) — severity-ranked, each with an
  exact file/symbol fix and positive/negative regression scenarios.
- [Verification](verification.md) — evidence classes, gate coverage, scope
  guardrails, and what was deliberately not run.

## Evidence legend

- **source-verified** — read directly from current `src/farmbench/**`.
- **committed-artifact** — a dated catalog/reference file; evidence of what is
  shipped, not of today's runtime behavior.
- **runtime-probed** — none in this audit.
- **historical** — prior audit material; preserved IDs and probe ideas only.
