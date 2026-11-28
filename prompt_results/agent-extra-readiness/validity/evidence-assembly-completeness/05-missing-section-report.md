# Stage 5 — Missing-section report

Verdict: partial. Evidence: source-verified + runtime-probed.

`evidence.ts#missingEvidenceSections:99-106` derives the list from `validityReleaseReport(...).results.filter(r => !r.pass).map(r => r.id)`. It therefore names *failing* gates, including present-but-invalid ones — an agent may try to "supply" a section that is already present but invalid (E15-F2).

Live caller: `scripts/validity-gates.ts#runCollection:595`, emitted as the `missing` field. It is not itself used to compute `publishable` (`:583-584`), which comes from `report.publishable && verifiersSatisfied && performanceParity.pass`.

Probe: base with only `v4`/`v8` → `missing ["V1","V2","V3","V5"]`; no base → `missing` includes V1–V5, V8. `lat.md/validity-evidence.md:53` accurately says "names every failing gate id", so the doc and code agree; the prompt's "missing-section" label is the drift.
