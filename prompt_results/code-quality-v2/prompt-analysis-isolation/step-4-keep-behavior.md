# Step 4 — Keep behavior (parity check, proposals only)

## Premise

The prompt requires that if an audit reference appears in a user-facing message
or tool result, it be replaced with equivalent system-level wording **without
changing control flow or codes**. The static search found **no** such occurrence:
the full audit-folder alternation returned zero matches in `src/**` (including
`src/farmbench/api-manifest.json`) and `docs/**`. There is therefore **no
user-facing string to reword**, and no result code, tool description, notice
text, or error message is affected by any proposal in this audit.

## Parity checks by proposal

| Proposal | Runtime surface touched | Control flow / codes | Parity verdict |
|---|---|---|---|
| §3.1 remove `AUDIT_OUTPUT_PREFIXES` from `scripts/check-file-length.ts`, centralize exclusions in `.gitignore` | Build-time verification script only, not shipped runtime | `MAX_LINES` (`check-file-length.ts:19`), the `lat.md/` skip (`:49`), the file-list command (`:32-38`), the baseline/ratchet logic (`:74-101`) and all exit codes are unchanged. `git ls-files … --exclude-standard` (`:34`) already filters ignored files, so the scanned set is identical. | **Preserved.** Gate still reports the same 23 baselined files and the same cap semantics. |
| §3.1 alternative (positive `PRODUCT_ROOTS` allowlist) | Same script | Changes which root-level files are scanned | **Not fully preserved** — requires deliberate rebaseline; documented as the inferior option. |
| §3.2 delete one audit-pointer sentence in `lat.md/environmental-systems.md:35` | Docs only | None | **Preserved** — the paragraph's implemented-state claims and source-symbol links remain. |
| §3.3 reword readiness docs | Docs only | None; wiki links to non-audit concept sections/source symbols kept. Removing audit-folder links can only reduce dangling references, never add runtime coupling. | **Preserved.** |
| §3.4 reword test docstrings/`describe` strings | Test metadata only | No assertion, test body, or `@lat:` comment changes; `@lat:` targets at `wave-i-certifications-programs.test.ts:46,257,444` stay valid against `lat.md/tests/unit-engine.md:3073,3079,3085`. | **Preserved.** |
| §3.4 file renames | Test filenames | No code change, but external citations to old names become stale | **Behavior preserved; reference integrity needs a coordinated sweep** (tracked as an out-of-scope blocker). |

## User-facing wording that is legitimately unchanged

- `scenario` strings in `src/farmbench/runner/scenario-library.ts` (e.g. seed ids
  at `:57-255`, family validation at `:467-577`) are benchmark scenario
  identifiers, not prompt-folder references — keep verbatim.
- Provider prompt construction under `src/farmbench/providers/**` is a runtime
  capability — keep verbatim.
- Result/message strings containing `audit` (e.g. `scripts/check-security.ts:239`
  "Security audit found high-severity findings", `scripts/checklist-audit.ts:526`
  "Plan 14 checklist coverage…") describe verification outcomes — keep verbatim.

## Control-flow assertion

No proposal in this audit edits a branch, constant, return value, exit code,
schema, or tool registry. The only executable file touched is
`scripts/check-file-length.ts`, where the change is the removal of a filter that
skips already-ignored paths; all other edits are comments, documentation prose,
or test labels.
