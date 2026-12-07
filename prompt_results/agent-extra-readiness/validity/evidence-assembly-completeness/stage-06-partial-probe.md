# Stage 6 — Partial probe

Publish a bundle with one section removed via `--collect --base`; does release
block?

## Evidence matrix

| Scenario | Outcome | Source |
| --- | --- | --- |
| Remove a mandatory section (e.g. V4) | `report.publishable=false` → `--collect` exits 1 → release stops | `scripts/validity-gates.ts:665-688`, `scripts/release.ts:294-297` |
| Publish the incomplete bundle directly | `evidenceComplete=false` → `allowed=false` | `src/farmbench/validity/publish-gate.ts:68-80` |
| `--base` supplies a section | Merge injects it (`normalizeEvidenceBase`) | `scripts/validity-gates.ts:417-491` |
| `--base` supplies `v9` | Masks the measured boundary in the evidence (`base.security ??`) | `src/farmbench/validity/evidence.ts:453-460` |
| `--base` supplies unknown section (v11–v13) | Throws `unsupported key` | `scripts/validity-gates.ts:442-461` |

## Trace

- Tool/schema: `--collect --base <evidence.json>`.
- Registration/availability: release command.
- Handler: `runCollection` (`scripts/validity-gates.ts:570`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: base sections merged over auto-collected.
- Observation/alert: `missing`, `publishable`.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/validity-gates.ts#runCollection`.
- Evidence class: source-verified.

Verdict: **Partially functional**: removal blocks, but `--base` can mask a live
measurement rather than being limited to externally-derived sections.
