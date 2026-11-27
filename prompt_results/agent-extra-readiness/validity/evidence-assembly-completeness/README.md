# Evidence-assembly-completeness farmer — audit index

Persona: AI agent playing a fixed-seed 365-day season, auditing one lens — an evidence bundle is complete only when every section is present **and** release paths honor that completeness.

Docs read source-first: `lat.md/validity-evidence.md#Automated evidence assembly`, `#Baselines`, `lat.md/validity.md#Publication gates`, plus all other non-test `lat.md/*.md` and root `README.md`.

- Verdict: **Partially functional.** Assembly itself fails closed correctly (absent sections are omitted and gates fail), and `--collect` exposes a specific `missing` array with a nonzero exit for partial bundles. But the two named completeness helpers have no production caller, release uses `--self-check` instead of `--collect`, and `--base` silently drops already-shaped evidence sections.
- Evidence classes: source-verified, runtime-probed (commands recorded below), committed-artifact.

## Stage documents

| # | Stage | Doc | Result |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Docs name nine mandatory sections; the agent sees them only in source. |
| 2 | Assemble | [02-assemble.md](02-assemble.md) | `buildValidityEvidence` omits absent sections — verified. |
| 3 | Automated collection | [03-automated-collection.md](03-automated-collection.md) | Only V6/V7/V9 auto-filled; V1–V5/V8 opt-in. |
| 4 | Completeness check | [04-completeness-check.md](04-completeness-check.md) | `validityEvidenceComplete` correct but has no caller. |
| 5 | Missing-section report | [05-missing-section-report.md](05-missing-section-report.md) | Helper returns failing gate ids; unused by release. |
| 6 | Partial probe | [06-partial-probe.md](06-partial-probe.md) | `--collect --base` exits 1 with `missing`, but `--base` shape mismatch drops sections. |
| 7 | Release wiring | [07-release-wiring.md](07-release-wiring.md) | Release uses `--self-check`, not `--collect`; completeness never consulted. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Incomplete bundle blocks only when `--collect` is explicitly invoked. |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 7 severity-ranked findings.

## Probes actually run

1. `bun run scripts/validity-gates.ts --collect --base /tmp/opencode/partial-evidence.json` where the file was `{"v2":{"outcomes":[]}}` → exit 1; `evidenceKeys=["v6","v7","v9"]`; `missing=["V1","V2","V3","V4","V5","V8"]`.
2. Same with `{"outcomes":[]}` → exit 1; `evidenceKeys=["v2","v6","v7","v9"]`; V2 still fails because empty outcomes.
3. Inline `bun -e`: `buildValidityEvidence({outcomes:[]})` keys `v2`; `validityEvidenceComplete` false; `missingEvidenceSections` = V1..V9; `collectAutomatedValidityEvidence()` keys `v6,v7,v9`, complete false, missing V1,V2,V3,V4,V5,V8.
