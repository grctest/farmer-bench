# Evidence-assembly-completeness audit — index

**Audit folder:** `agent-extra-readiness/validity/evidence-assembly-completeness/`
**Lens:** a validity evidence bundle is complete only when every section is present and passing, and release paths must honor that completeness.
**Persona:** an agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, then trying to publish the result.

## Scope and method

- Design docs read (per prompt §1): all non-test `lat.md/*.md` docs (focus: `validity-evidence.md#Automated evidence assembly`, `validity.md#Publication gates`, `validity-evidence.md#Baselines`) and root `README.md`. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` were not read.
- Live-caller traces were run for every symbol named in the prompt across `src/`, `scripts/`, `tests/`.
- Fixed-seed/script probes were executed through the public tool surface with `/home/opencode/bun` (Bun 1.4.4). The workspace mount intermittently returned EIO on reads, so probes were run from `/var/tmp/fb-audit`, a retry-built, byte-identical snapshot (verified by sha256 for `evidence.ts`, `gates.ts`, `validity-gates.ts`, `release.ts`, `dispatcher.ts`, `cli.ts`). No source file was modified.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — gate count documented, mandatory section list not |
| 2. Assemble | [02-assemble.md](02-assemble.md) | Works — partial input stays partial, gates fail closed |
| 3. Automated collection | [03-automated-collection.md](03-automated-collection.md) | Broken — `--base` can mask/override live checks |
| 4. Completeness check | [04-completeness-check.md](04-completeness-check.md) | Works but uncalled — zero live callers |
| 5. Missing-section report | [05-missing-section-report.md](05-missing-section-report.md) | Broken semantics — reports failing, not just missing |
| 6. Partial-probe | [06-partial-probe.md](06-partial-probe.md) | Works — `--collect` exits 1 with specific gate ids |
| 7. Release wiring | [07-release-wiring.md](07-release-wiring.md) | Broken — release never consults completeness |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Broken — publication block is advisory only |

## Bottom line

The completeness *helpers* work in isolation: a partial bundle is reported as incomplete (`missing = V1,V2,V3,V4,V5,V8`, exit 1). The *system* does not: `validityEvidenceComplete` and `missingEvidenceSections` have no live callers, `scripts/release.ts#runReleaseWorkflow` runs nine steps none of which is a validity gate, and a `--base` file can override the live dominance/security probes or disable deterministic checks entirely. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
