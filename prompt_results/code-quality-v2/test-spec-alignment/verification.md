# Verification evidence — test-spec alignment

All commands were run read-only against the current tree. Bun was invoked as `/workspace/.bun/bin/bun` (not on the default PATH).

## Gate results

| Gate | Exit | Output excerpt | Label |
|---|---|---|---|
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |
| `bun run types` | 0 | `tsc --noEmit` (no diagnostics) | runtime-probed |
| `bun test` | timeout | 900 s timeout, 23 `(fail)` lines recorded | runtime-probed |
| `bun run golden` | 1 | expected `e0adb84b…`, received `408500d4…` | runtime-probed |
| `bun run check` | 1 | fails at `bun run file-size` | runtime-probed |

## Static inventory (source-verified / runtime-probed)

- 16 of 17 `lat.md/tests/*.md` files carry `require-code-mention: true`; the unflagged `tests.md` has no leaf sections.
- 0 spec sections lack a leading paragraph; 0 exceed 250 characters (wiki-link text excluded).
- 884 `@lat:` comments in 421 `*.test.ts` files; 791 unique spec-file targets; 0 duplicated spec targets.
- 37 short-form `unit-engine` targets; 1 `@lat:` in the first five lines of a test file (a design-doc link).

## Captured failures relevant to this audit

```
tests/golden/noop-run.test.ts:
  Expected: "e0adb84bb32dc1f57befb5b8f3fab48050a645abd7e6265e7db1f59852978a02"
  Received: "408500d47430f6e1f1fb962cff0581afc5b2cec37c15b320904afea1662dc5bf"

tests/unit/p0-canonical-persistence.test.ts:
  test('state hash follows in-place session mutation')
  Expected: not "e79a6f4c…"; Received: "e79a6f4c…"

tests/unit/architecture.test.ts:
  expect(violations).toEqual([])
  violation: src/farmbench/engine/livestock/call-vet.ts: ../../tools/registry-types.ts

tests/unit/tools/schema-handler-parity.test.ts:
  @@ -22,2 +22,3 @@  "enforcePayback"  (unexpected key)
```

## Conclusion

The test-spec linkage gate is green and complete; the residual work is (a) three wording/consistency proposals and (b) source regressions owned by other audits. No repository file was modified by this re-audit.
