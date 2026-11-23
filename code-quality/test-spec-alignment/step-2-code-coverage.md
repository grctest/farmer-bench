# Step 2 — Code coverage

Reconciles the 777 enforced leaf sections against every `// @lat:` comment in `tests/**/*.ts`.
Method: parse each `@lat: [[target]]`, normalize aliases, then compare the target against the
full section ids (`basename#H1#H2[#H3]`) derived from `lat.md/tests/*.md`. `lat check` itself is
unavailable in this environment (see [step 6](step-6-validation.md)), so this is a manual
equivalent of its "unreferenced spec / dangling code reference" check.

## 2.1 Direction spec → code (the enforced direction)

| Category | Count |
|---|---:|
| Enforced leaf sections | 777 |
| Leaves with exactly one canonical ref (`file#H1#H2`) | 743 |
| Leaves with exactly one non-canonical short-form ref (`file#H2` or `file#H2#H3`) | 34 |
| Leaves with **zero** code ref | **0** |
| Leaves with **>1** code ref | **0** |

So, assuming the subsection-tail resolver accepts the 34 short-form targets, every enforced
leaf is mentioned exactly once. That assumption is unverified here and is itself a finding
(**F-04**): the documented short form in `.agents/skills/lat-md/SKILL.md:74-79` is
`file#Heading#SubHeading` — it keeps the H1 — whereas all 34 refs drop it, e.g.
`unit-engine#Advanced reproduction` instead of
`unit-engine#Engine unit tests#Advanced reproduction`.

Short-form refs (34), grouped:

- 29 × `unit-engine#<H2>` at `advanced-reproduction.test.ts:36`, `consultation.test.ts:43`,
  `emergency-response.test.ts:38`, `farm-plan.test.ts:34`, `farm-security.test.ts:44`,
  `forage.test.ts:101`, `greenhouse-climate.test.ts:57`, `harvest-logistics.test.ts:21`,
  `herd-health-programme.test.ts:30`, `herd-work.test.ts:25`, `imagery.test.ts:60`,
  `intercropping.test.ts:38`, `land-enterprises.test.ts:30`, `letters.test.ts:60`,
  `manure-storage.test.ts:55`, `market-rhythm.test.ts:30`, `operations-log.test.ts:39`,
  `perennial-blocks.test.ts:73`, `poultry.test.ts:74`, `predation.test.ts:47`,
  `shop.test.ts:23`, `soil-amendments.test.ts:36`, `species-husbandry.test.ts:35`,
  `sprayer-hygiene.test.ts:75`, `value-added-processing.test.ts:50`,
  `water-operations.test.ts:26`, `work-windows.test.ts:28`, `worker-performance.test.ts:73`,
  `workforce.test.ts:62`.
- 5 × `unit-engine#<H2>#<H3>` at `work-order-recovery-alerts.test.ts:26,46` and
  `livestock-husbandry-cash.test.ts:45,60,77` — these drop only the H1 and do resolve to the
  five `###` leaves listed in step 1.

## 2.2 Direction code → spec

802 `@lat:` comments total, classified:

| Class | Count | Notes |
|---|---:|---|
| Canonical test-spec leaf | 743 | full `file#H1#H2` form, target exists |
| Short-form test-spec leaf | 34 | target exists via subsection tail; non-canonical |
| Dangling (target absent from all of `lat.md/`) | **5** | finding **F-01** |
| Cross-document backlink to a non-spec section | 20 | e.g. `weather#Work windows`, `crops#Forage enterprise` — legitimate |

The 5 dangling refs, each sitting directly above a real `describe(...)` with no matching spec
section (verified with `grep -F` across `lat.md/**/*.md` — no hits):

| Test file:line | Target | Describe |
|---|---|---|
| `tests/unit/engine/wave-i-certifications-programs.test.ts:46` | `unit-engine#Engine unit tests#wave I certification and program fixes` | same name, 6 tests (`:47`) |
| `tests/unit/engine/wave-i-certifications-programs.test.ts:257` | `unit-engine#Engine unit tests#wave I ecosystem and finance tool fixes` | same name, 4 tests (`:258`) |
| `tests/unit/engine/wave-i-certifications-programs.test.ts:444` | `unit-engine#Engine unit tests#wave I engine wiring fixes` | same name, 2 tests (`:445`) |
| `tests/unit/engine/w6-livestock-environment.test.ts:41` | `unit-engine#Livestock environmental seams` | `W6 livestock environmental seams`, 11 tests (`:42`) |
| `tests/unit/tools/p0-land-integrity.test.ts:106` | `unit-tools#Tool unit tests#p0 land integrity` | same name, 6 tests (`:107`) |

`lat check` flags dangling code refs (SKILL.md:186,207), so these are a hard gate failure once
the tool is available.

## 2.3 Placement of references

No `@lat:` comment sits at the literal top of a file above imports; the earliest is
`tests/unit/architecture.test.ts:5`, immediately above its `describe`. Multi-group files place
one comment immediately above each corresponding `describe` (e.g.
`tests/property/engine/soil.test.ts:79` and `:143`;
`tests/unit/runner/phase-ownership.test.ts:27,68,97,117`), which matches SKILL.md:147 and
`lat.md/testing.md:17`. Placement is therefore sound; the defects are in *which* section is
targeted and in *missing* targets, not in comment position.

## 2.4 Test groups that point back to no spec at all

`lat check` only enforces spec→code, so the reverse direction is invisible to the gate. A scan
of all 462 test files found **85 files with 1–12 `describe` blocks and zero `@lat:` comments** —
**235 unlinked test groups**. None of those 85 file paths appears anywhere in `lat.md/**/*.md`,
so they are not merely linked from a non-test spec: they are absent from the knowledge graph.

Representative (full list in finding **F-02**):

- `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` — 12 describes
- `tests/unit/agent-readiness-v2-crossfile.test.ts` — 11 describes
- `tests/unit/agent-readiness-wave-h.test.ts` — 10 describes
- `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` — 9 describes
- `tests/unit/engine/v3-finance-wiring.test.ts`, `v3-w3b-owned-fixes.test.ts`,
  `w2-soil-water-nutrient-physics.test.ts` — 7 each
- `tests/unit/tools/root-crop-disease-fixes.test.ts`, `tests/unit/runner/caveat-fixes.test.ts` — 6 each

Timestamps corroborate the cause: the spec files are dated 2026-11-16…20, while all 85 unlinked
test files are dated 2026-11-21…23 (7 / 65 / 13) — test groups were added after the spec snapshot
and never backfilled.

One of these groups is currently red: `tests/unit/agent-readiness-v2-crossfile.test.ts:56`
fails with `Expected: "manage_bees" / Received: "send_to_processing"` (see step 6). That is
evidence that unlinked groups also fall outside the review gate this audit is meant to protect.

## 2.5 Conclusion for step 2

The enforced direction is numerically clean (777/777, no duplicates), but five dangling refs
break the gate and 34 refs rely on undocumented short-form resolution. The unenforced reverse
direction is the larger governance hole: 235 test groups have no spec at all.
