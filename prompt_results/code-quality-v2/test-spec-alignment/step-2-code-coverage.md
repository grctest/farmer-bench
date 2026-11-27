# Step 2 — Code coverage

Both directions of the spec↔code alignment, verified against the current `tests/**/*.ts`.

## Method

- Extracted every `@lat: [[…]]` comment from all 519 `tests/**/*.ts` files (**822 refs**).
- Resolved each target `file#Heading#SubHeading` against parsed headings from **all** `lat.md/*.md` and `lat.md/tests/*.md` docs, allowing lat's suffix/tail match (refs may omit the H1). No duplicate heading titles exist within any spec file, so resolution is unambiguous.
- Counted refs per enforced leaf; classified refs by canonical form (`file#H1#leaf`) vs short form (`file#leaf`); checked comment adjacency to the next `describe`/`it`/`test`.

## Forward direction (spec → code): clean

| Metric | Result |
|---|---:|
| Enforced leaves | 785 |
| Leaves with **exactly one** code ref | **785 (100%)** |
| Leaves with **zero** refs | **0** |
| Leaves with **>1** refs (duplicate) | **0** |
| Refs resolving to a non-leaf spec section | **0** |
| Refs immediately above a describe/it/test | **822 / 822** (0 misplaced) |

This confirms the prior audit's F-11 core invariant still holds after the earlier fixes.

## Ref composition (822 total)

| Class | Count | Notes |
|---|---:|---|
| Canonical leaf-resolving refs (`file#H1#leaf`) | 750 | fully resolved |
| Short-form leaf-resolving refs (`file#leaf`, omit H1) | 35 | all target real leaves; see F-04 |
| Cross-document backlinks to non-spec doc sections | 34 | e.g. `weather#Weather and climate#Daily weather`; legitimate, not duplicate spec mentions |
| **Dangling refs (no such section anywhere in `lat.md/`)** | **3** | **F-01 — see step 3** |

Note: 750 + 35 + 34 + 3 = 822. The 3 dangling refs are written in canonical form, so of the 753 syntactically canonical refs, 750 resolve and 3 do not.

**Prior-number drift (light cross-check):** prior audit reported 743 canonical + 34 short + 5 dangling + 20 cross-doc = 802 refs / 777 leaves. Current: 750 + 35 + 3 + 34 = 822 refs / 785 leaves. Eight new enforced leaves were added (the 5 previously dangling targets plus 3 other sections) and 20 new refs appeared, but **3 new dangling refs** were introduced — a regression (F-01).

## The 3 dangling refs (F-01)

| # | File:line | Target (nonexistent) | Describe it sits above | Tests |
|---|---|---|---|---:|
| a | `tests/unit/p0-canonical-persistence.test.ts:41` | `unit-core#Core unit tests#canonical state invariants` | `describe('canonical state invariants', …)` at `:42` | 7 |
| b | `tests/unit/p0-canonical-persistence.test.ts:137` | `unit-persistence#Persistence unit tests#P0 persistence invariants` | `describe('P0 persistence invariants', …)` at `:138` | 2 |
| c | `tests/unit/validity/release-verifiers.test.ts:79` | `unit-validity#Validity unit tests#release verifiers` | `describe('release verifiers and rankability', …)` at `:80` | 3 |

Evidence that these sections do not exist: `grep -rniE '^#+ .*(canonical state invariants|P0 persistence invariants|release verifiers)' lat.md/ --include='*.md'` → `NONE FOUND`; `grep -rn 'p0-canonical-persistence\|release-verifiers' lat.md/ --include='*.md'` → `NONE` (these test files are referenced nowhere in the spec graph except via these broken comments).

Effect: `lat check` flags dangling code references (`AGENTS.md` / `SKILL.md`), so the gate cannot pass; three live test groups have no spec saying what they verify or why.

## Reverse direction (code → spec): regression (F-02)

| Metric | Current | Prior audit |
|---|---:|---:|
| `tests/**/*.ts` files total | 519 | 462 |
| `describe` blocks total | 1,183 | 1,031 |
| Files with ≥1 `describe` but **zero** `@lat:` | **132** | 85 |
| Unlinked `describe` groups | **365** | 235 |

Largest unlinked files (describe count): `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` (12), `tests/unit/agent-readiness-v2-crossfile.test.ts` (11), `tests/unit/agent-readiness-wave-h.test.ts` (10), `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` (9), `tests/unit/w3-storage.test.ts` / `tests/unit/engine/p2-capacity-night-controls.test.ts` / `v3-finance-wiring.test.ts` / `v3-w3b-owned-fixes.test.ts` / `w2-soil-water-nutrient-physics.test.ts` (7 each).

`lat check` enforces only spec→code, so these 365 groups are invisible to the gate: `lat.md/testing.md:17`'s promise ("adding a test group without its spec is visible in review") is false for ~31% of describe blocks. This is a governance gap, not a hard gate failure — separated from F-01 in severity.

## Cross-document backlinks (legitimate, kept verbatim)

34 refs target non-spec doc sections (e.g. `crops#Crops and soil#Forage enterprise`, `weather#Weather and climate#Work windows`, `spatial-internals#Spatial internals#Cell kernels`, `design-decisions#Design decisions#Immutable state` ×2). These are distinct sections and must not be rewritten into spec refs or counted as duplicate spec mentions.

## Evidence

- `/tmp/opencode/audit_spec2.py` (suffix-resolving coverage): `TOTAL leaves=785 zero=0 multi=0`; `UNRESOLVED refs count=3`.
- `/tmp/opencode/audit_spec3.py`: `canonical=753 short=35`, `total files=519 total describe=1183 files with describe but 0 @lat=132 groups=365`, `refs not immediately before a describe/it/test line: 0`.
- Targeted test run of the 3 affected files: `12 pass / 0 fail` — the tests themselves are healthy; only their spec linkage is broken.
