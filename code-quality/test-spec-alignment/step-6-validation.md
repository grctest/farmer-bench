# Step 6 — Validation

Read-only validation evidence gathered in this environment. No repository file was modified to
make any check pass. The prompt asks for `lat check`, `bun test`, and `bun run types` "until no
unreferenced spec or dangling code reference remains" — as the audit is analysis-only, the goal
here is to record the **baseline** and the exact re-run plan for the implementation follow-up.

## 6.1 `lat check` — UNAVAILABLE (finding F-03)

```
$ which lat
(no output)
$ lat check
/usr/bin/bash: line 1: lat: command not found
```
MCP equivalents are equally non-functional:
```
lat_check        -> "Check failed"
lat_search(...)  -> "No results found."
lat_locate("Test specifications") -> "No sections matching query."
```
`lat_search` also produced no embeddings, consistent with no `LAT_LLM_KEY` being configured.
Consequently the three checks that matter here — "All `@lat:` code refs point to existing
sections", "All `require-code-mention` leaf sections are referenced in code", and "every section
has a leading paragraph (≤250 chars)" (`.agents/skills/lat-md/SKILL.md:203-210`) — could not be
run by the tool. The manual equivalent used in steps 1–3 found:

| Manual check | Result |
|---|---|
| Leaf sections with 0 code refs | **0** (777/777 covered; 743 canonical + 34 short-form) |
| Leaf sections with >1 code ref | **0** |
| Code refs with no resolved target | **5** (F-01) |
| Leading paragraphs >250 chars | **1** (`unit-engine.md:1915`, 321 chars — F-05) |
| Leading paragraphs missing | **0** |
| `Covers [[tests/…]]` targets missing on disk | **0** |
| Frontmatter present on all 18 suite files | **yes** |

## 6.2 `bun run types` — PASS

```
$ /workspace/.tools/bun run types
$ tsc --noEmit
TYPES_EXIT=0
```

## 6.3 `bun test` — FAIL / incomplete (finding F-10)

`bun` is not on PATH in this shell; two pinned binaries exist:
`/workspace/.tools/bun` (v1.4.4) and `/workspace/.tools/bun1314/bin/bun` (v1.3.14, the version
required by `package.json:8-12`).

Run A — v1.4.4, full suite (elapsed 161 s):
```
(fail) HF-5/HF-14 apiary observation > apiary slice, alerts and bees lever reach get_observation
panic(main thread): abort() called
oh no: Bun has crashed. This indicates a bug in Bun, not your code.
TEST_EXIT=134
```
Run B — v1.4.4, filtered full-suite re-run: terminated by the 600 s command timeout with no
matching summary output (the suite did not complete).

Run C — v1.3.14, full suite: terminated by the 500 s command timeout (no summary produced).

Run D — isolated reproduction of the observed failure:
```
$ /workspace/.tools/bun test tests/unit/agent-readiness-v2-crossfile.test.ts
tests/unit/agent-readiness-v2-crossfile.test.ts:56
expect(received).toBe(expected)
Expected: "manage_bees"
Received: "send_to_processing"
(fail) HF-5/HF-14 apiary observation > apiary slice, alerts and bees lever reach get_observation
 12 pass
 1 fail
 55 expect() calls
Ran 13 tests across 1 file. [2.32s]
EXIT=1
```
Run E — golden suite with the pinned 1.3.14 binary:
```
$ /workspace/.tools/bun1314/bin/bun test tests/golden
bun test v1.3.14 (0d9b296a)
 5 pass
 0 fail
 9 expect() calls
Ran 5 tests across 2 files. [4.45s]
GOLDEN_EXIT=0
```

Interpretation: individual suites run, but the aggregate `bun test` does not complete reliably
in this sandbox (crash/timeout), and at least one real assertion failure exists — in
`tests/unit/agent-readiness-v2-crossfile.test.ts`, which is itself one of the 85 files with no
spec backlink (F-02). The failure is a product-behaviour issue and is out of scope for this
analysis; it is recorded as evidence that unlinked test groups sit outside the review gate.

## 6.4 `bun run check` — not run to completion

`package.json:13` chains lint, file/function size, types, arch, orphans, unused exports, floating
promises, cycles, catalog, realities, checklist, security, methodology, api, release, reference
and finally `bun test`. Since the last step is the unstable full suite, `check` cannot produce a
green result here. A prior agent's captured output at `/tmp/opencode/bun-check.out` contains no
test summary either.

## 6.5 Re-run plan for the implementation follow-up

After the proposed fixes in [findings-and-fixes.md](findings-and-fixes.md) are applied (by a
separate, explicit request):

1. Provision a working `lat` CLI plus `LAT_LLM_KEY` (or `LAT_LLM_KEY_FILE` / `LAT_LLM_KEY_HELPER`)
   if semantic search is needed; run `lat check`. Acceptance: 0 dangling refs, 0 unreferenced
   specs, 0 leading-paragraph violations. The 5 F-01 targets and the `unit-engine.md:1915`
   paragraph must be clean.
2. Re-run the reconciliation script from steps 1–2: expect 782 enforced leaves
   (777 + 5 new) and 807 `@lat:` comments, still exactly one reference per leaf and 0 dangling.
3. Run `/workspace/.tools/bun1314/bin/bun run types` (baseline PASS).
4. Run `/workspace/.tools/bun test` on a machine/sandbox where it completes; fix the
   independently-failing apiary observation assertion before expecting green.
5. Only then run `bun run check` last.

No command in this audit changed repository state; all writes were confined to
`code-quality/test-spec-alignment/*.md`.
