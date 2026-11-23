# Step 4 — Keep behavior (PROPOSED ONLY — nothing applied)

## Check: did any audit reference appear in a user-facing message or tool result?

No. The §3.4 condition ("if a reference appeared inside a user-facing message or
tool result, replace it with equivalent system-level wording without changing
control flow or codes") is **vacuous here** — there is nothing to reword in the
runtime surface.

Evidence:

| Surface | Search result |
|---|---|
| `src/**` tool descriptions (`TOOL_REGISTRY`, `registry/**`) | 0 audit-folder or prompt-folder references. |
| `src/**` result / error messages and result codes | 0 audit-folder references. The `audit`-worded strings are domain concepts: `src/farmbench/tools/registry-work-orders.ts:815-841` `auditNote` ("spreader audit: planned … metered actual …"), `src/farmbench/runner/results.ts:244` "attempts preserved for audit but excluded from rankings", `src/farmbench/engine/care.ts` / `stewardshipAudit` fine paths. |
| `src/farmbench/api-manifest.json` | 0 audit-folder strings; contains only domain symbols (`scenarioFamily`, `scenarioSeedSet`, `PROMPT_TEMPLATE_HASH`, `promptFingerprint`, …). |
| `docs/reference/tools/**` | 0 audit-folder strings. |

## Behavior-parity contract for the proposed edits

Every proposal in step 3 is documentation/config-name-only, so the following must
remain byte-identical after implementation:

- **Control flow and result codes** — no handler, dispatcher, tool, or engine
  function is touched; no `code`/`ok`/`redirect` value changes.
- **Physics, values, draws and system order** — no number, seed, RNG stream,
  phase, or `runTick` system ordering changes; golden hashes and the
  `docs/reference/scripted-year-baseline.json` artifact stay unchanged.
- **Prompt/transcript hashes** — `PROMPT_TEMPLATE_HASH`, `promptFingerprint`,
  `canonicalHash` inputs and provider prompt text are untouched.
- **File-size gate semantics** — the cap (`MAX_LINES = 1_500`) and the "ratchet"
  behavior (`check-file-length.ts:9-13,53-87`) stay identical. The only proposed
  change is which *paths the gate scans*: audit output folders join `lat.md/` as
  excluded analysis prose. Current `currentByPath`/`removed` logic remains, so a
  genuinely new oversized production file still fails.
- **Test coverage** — proposed test-file renames/docstring rewrites change no
  assertion, no `describe`/`test` body, and no `@lat:` target except the three
  `wave-i` backlinks that are already broken and therefore restore validation
  rather than remove coverage.
- **Lat graph behavior** — wiki links that are replaced point at existing
  symbols/sections; `lat.md/agent-readiness.md:49`'s broken link is repaired or
  removed, never replaced with another dangling target.

## Seed/provider discipline

All evidence was gathered with fixed-seed, provider-free commands (`bun test`
with seeds 1/2/3 already committed in the reference baseline, `bun run check`,
`lat check`, static greps). No `farmbench run --driver ai`, no live provider call,
and no unseeded simulation was used. The single focused rerun was:

```
/workspace/.tools/bun1314/bin/bun test tests/unit/agent-readiness-v2-crossfile.test.ts
-> 12 pass / 1 fail (pre-existing assertion at line 56), 13 tests, 55 expect() calls
```

That failure predates this audit and is **not** caused by, or fixable within, the
isolation proposals; it is reported in step 6 and in `findings-and-fixes.md`.
