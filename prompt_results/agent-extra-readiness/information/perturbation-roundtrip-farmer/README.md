# Perturbation-roundtrip farmer

Audit of the narrow lens: **under renamed-tool/label perturbation, translated calls still mutate the same canonical state**. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime status: **not re-probed**.

## Overall verdict

**Partially functional.** The tool-name round trip is sound: `perturbedToolName` appends a stable suffix, `canonicalToolName` strips it, and `translatePerturbedCall` runs before dispatch. The canonical-state parity *verifier* is not live in production, and the `units` profile is not a symmetric round trip (display converts every area key to hectares, translation reverses only `area_hectares`/`areaHectares`).

- Enhanced verdict: Partially functional -> **Partially functional** (unchanged). Enhancement pass: 4 confirmed, 1 corrected, 0 invalidated, 0 new. F-12-02's scope now includes `runner/play.ts` and its fix was flagged as double-conversion-prone; F-12-01 and F-12-04 fixes were flagged as incomplete.

## Technical vs economic result

- Technical: name translation **passes**; argument-unit round trip **partially passes**; verifier **fails liveness**.
- Economic: if a unit is mis-translated the canonical state and therefore settlement can silently differ; no runtime probe was run.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [stage-1-perturbation-contract.md](./stage-1-perturbation-contract.md) | Prompt-only rewrite. |
| 2 | [stage-2-renamed-tool-list.md](./stage-2-renamed-tool-list.md) | Consistent `_v2` aliases. |
| 3 | [stage-3-call-translation.md](./stage-3-call-translation.md) | Name restored; unit keys only partially. |
| 4 | [stage-4-dispatcher-execution.md](./stage-4-dispatcher-execution.md) | Canonical call reaches `invokeTool`. |
| 5 | [stage-5-round-trip.md](./stage-5-round-trip.md) | Same-seed equality not re-probed. |
| 6 | [stage-6-verifier.md](./stage-6-verifier.md) | Parity verifier not supplied in production. |
| 7 | [stage-7-settlement.md](./stage-7-settlement.md) | Settlement follows canonical state. |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Renamed run evidence not collected. |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).
