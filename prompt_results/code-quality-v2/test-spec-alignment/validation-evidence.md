# Validation evidence (supplement)

This file retains the evidence index used by the previous audit, refreshed against current source.

- **Lat graph:** `node_modules/.bin/lat check` → EXIT=0, `All checks passed in 33.1s`.
- **Spec frontmatter:** `lat.md/tests/unit-engine.md` now has `require-code-mention: true` (resolved); `lat.md/tests/tests.md` still has none (no leaf sections).
- **Backlink coverage:** 791 unique enforced spec targets, each cited exactly once; 884 total `@lat:` comments including design-doc links.
- **Type gate:** `bun run types` → EXIT=0.
- **Test gate:** `bun test` did not complete within 900 s; 23 failures recorded. Golden, architecture, schema-parity, and canonical-persistence failures are detailed in [verification.md](verification.md).

No `lat.md/`, source, test, or config file was changed to obtain these results.
