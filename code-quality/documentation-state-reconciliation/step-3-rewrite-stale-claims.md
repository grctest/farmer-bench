# Step 3 — Rewrite stale claims

This step decides which documentation text must change to make `README.md` and `lat.md/` read as a snapshot of current behavior. Per the analysis-only banner, **exact replacement prose is specified in [findings-and-fixes.md](findings-and-fixes.md)** (one evidence/effect/fix section per finding); this document records the decision and rationale only. No gate may be weakened and no test deleted to make a claim true — the direction of change is always doc → code reality.

## Policy applied

1. A statement about current state that is contradicted by an artifact or source symbol is stale, not "future work".
2. Historical audit wording is acceptable only when the heading/paragraph explicitly frames it as history; `lat.md/agent-readiness.md` repeatedly labels historical snapshots "(current implemented state)", so stale facts inside them must be corrected or explicitly dated.
3. Hypothetical/unimplemented designs do not belong in `lat.md/` as present-tense behavior; if one is found, move it to a plan/proposal outside `lat.md/`. No such hypothetical design was found in the audited docs — the problem is the inverse (fixed behavior still described as unfixed).
4. Where a section was renamed or a subsystem moved, `lat.md/navigation.md` must follow. **No subsystem rename was found**; `navigation.md` points at live symbols (`facade.ts#endPhase`, `tick.ts#runTick`, `registry.ts#TOOL_REGISTRY`, `run-store.ts#openRunStore`, `session.ts#runProviderDay`), so no navigation edit is required by this reconciliation.
5. Wiki links must survive rewrites; the one moved path is handled in [step 5](step-5-link-continuity.md).

## Claims requiring rewrite

| Claims | Document | Why it is stale | Finding |
|---|---|---|---|
| C-02, C-03 | `README.md:3` | Headline says the reference is "not reliably profitable" and the benchmark is not proven-playable; all three seeds are profitable with an enforced floor. | F-01 |
| C-07 | `README.md:5` | "evidence, not a profitability claim" contradicts `check-reference-year.ts`. | F-01 |
| C-42, C-43, C-44, C-45 | `lat.md/validity-evidence.md:11` | Four mutually inconsistent profitability statements in one paragraph; two are the exact inverse of the artifact. | F-02 |
| C-52, C-54, C-55, C-56 | `lat.md/agent-readiness.md:15,27,35,43` | "~$50k in the red", "no profitability floor" repeated across four snapshots. | F-03 |
| C-52 (line 67) | `lat.md/agent-readiness.md:67` | "Profitability floors … remain external-data work" after floor landed. | F-03 |
| C-57, C-58, C-59 | `lat.md/agent-readiness.md:49,55,61` | Three audit families described as "not yet run" although 55/59/7 audit folders exist; one also has a wrong path and dangling link. | F-04 |
| C-34 | `lat.md/validity.md:9` | Ten topics attributed to nine gates; code names differ. | F-05 |
| C-22, C-26 | `lat.md/cli-and-operations.md:9,29` | Command list incomplete/abstract; human-play source link points at the per-line executor instead of the CLI entry. | F-06 |
| C-29 | `lat.md/cli-commands.md:5` | "Each command opens one run store" is false for catalog/smoke/models. | F-07 |
| C-16 | `README.md:48` | Check-chain description omits 13 of 18 stages and is silent about the current lint failure. | F-08 |
| C-61 | `lat.md/agent-readiness.md:15` | "grain-sale fix absent" contradicts `:23` and `runner-scripts.md:11`. | F-09 |
| C-21 | `lat.md/lat.md:5` | Illustrative `[[section]]` is parsed as a real link and cannot resolve. | F-10 |
| C-60 | `lat.md/agent-readiness.md:63-65` | 489-char leading paragraph violates the ≤250 rule. | F-11 |
| C-13 | `README.md:18` | "or newer" vs exact `engines.bun` pin. | F-12 |

## Claims deliberately left unchanged

- **C-01, C-04–C-06, C-08–C-12, C-14, C-15, C-17–C-20** — verified by source/probe as written.
- **C-23–C-25, C-27, C-28, C-30–C-33, C-35–C-41, C-46–C-51, C-53** — verified against live symbols or artifacts.
- **C-49, C-50** — historical failure-path audits; they describe past probe outcomes and are explicitly framed as audit findings, not shipped guarantees. Changing them would require re-running those audits, which is out of scope here.
- **`lat.md/validity.md#Performance profile evidence`** — "Profiles now isolate persistence samples" is timeline phrasing but is backed by `runPerformanceProfile`/`PerformanceSample`; no behavioral contradiction, so left alone.

## Out-of-scope changes explicitly not proposed

- No gate is loosened: the profitability floor, golden trailer gate, capability probes, and validity gates stay exactly as implemented.
- No test is deleted or weakened. The full `bun test` run showed failures (see [step 6](step-6-validation.md)), but those are a separate code-quality owner's problem; documentation must not hide them.
- No source, config, plan, deferred doc, generated instruction file, or audit-output folder is edited.
