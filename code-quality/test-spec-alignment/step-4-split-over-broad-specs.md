# Step 4 — Split over-broad specs (PROPOSED only)

A leaf spec should describe one coherent test group and carry exactly one `@lat:` comment. Two
drift patterns were found: (a) one spec paragraph enumerating many distinct behaviours, and
(b) a file where several `describe` groups exist but only one has a backlink, so the single
spec silently stands for all of them. All remediation below is **proposed text**, not applied.

## 4.1 `P0 contract integrity` — overlong and over-broad (finding F-06)

Evidence: `lat.md/tests/unit-engine.md:1915-1919` is one H2 leaf whose leading paragraph at
`:1917` is **321 chars** (limit 250) and lists six separate contracts: caller floor/basis
clamping, roll/cancel fee calibration, buyer-default markers, appeal evidence, force-majeure
state sharing, and scale shrink. `Covers … with 10 tests` at `:1919`.

The test file `tests/unit/engine/p0-contracts-integrity.test.ts` has **6 `describe` groups** and
only **one** `@lat:` comment (`:69`, above the first group):

| Describe (file:line) | Tests | Current backlink |
|---|---:|---|
| `forward contract caller terms are bounded` (`:70`) | 2 | `unit-engine#Engine unit tests#P0 contract integrity` (`:69`) |
| `roll and cancel fees follow the calibrated bands` (`:116`) | 1 | none |
| `buyer default markers and permanent haircut` (`:138`) | 2 | none |
| `delivery shrink is not a shortfall` (`:218`) | 1 | none |
| `contract-default appeal requires evidence` (`:259`) | 1 | none |
| `force majeure evidence gate` (`:290`) | 3 | none |

Proposed split — keep the existing H2 but narrow it, and add five sibling leaves. Each new leaf
gets one `// @lat:` comment placed immediately above its describe (code change proposed, not
performed):

```markdown
## P0 contract integrity

Verifies caller-controlled forward terms are clamped and reported while the calibrated roll/cancel fee bands resist caller overrides.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 3 tests.

## P0 buyer default markers and haircut

Verifies a delivery shortfall writes a buyer-default marker, permanent haircut and buyback payable rather than mutating cash directly.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 2 tests.

## P0 delivery shrink is not a shortfall

Verifies ordinary scale shrink at delivery does not book a buyer default or shortfall liability.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 1 test.

## P0 contract-default appeal evidence

Verifies a buyer-default appeal requires corroborated evidence before the marker is removed.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 1 test.

## P0 force-majeure evidence gate

Verifies force-majeure filing and subsequent reads share the same recorded evidence state.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 3 tests.
```

Total remains 10 tests, so no coverage is lost. The narrower H2 paragraph is 171 chars
(≤250), clearing the hard `lat check` violation.

## 4.2 Files where extra describes have no spec/backlink

These are the "partial coverage" files from step 2.4's scan restricted to files that *do* have
at least one test-spec ref; in each case one new leaf + one new comment restores 1:1 alignment.

| Test file (unlinked describe) | Existing spec that currently stands in for it | Proposed new leaf in `lat.md/tests/…` |
|---|---|---|
| `tests/unit/engine/bees.test.ts:715` `derived split readiness and winter risk` | `unit-engine#…#pollination` (`:24`) | `## derived split readiness and winter risk` — "Verifies the derived colony-split readiness and winter-risk figures are exposed and bounded." + `Covers …bees.test.ts with N tests.` |
| `tests/unit/engine/scheduler-gate.test.ts:706` `trafficability override` | `unit-engine#…#scheduler activation and status gates` (`:337`) | `## trafficability override` — "Verifies an operator trafficability override changes the gate outcome without corrupting normal status." |
| `tests/unit/engine/spatial-nutrients-spray-health.test.ts:107` `P/K burn band is reachable and leaves normal soil alone` | `unit-engine#…#threshold table (V1 locked, identical to legacy)` (`:83`) | `## P/K burn band is reachable and leaves normal soil alone` — "Verifies the P/K burn band triggers only on the configured spatial condition." |
| `tests/unit/engine/weather-calibrated-live.test.ts:219` `default calibrated packs` | only cross-doc `weather#…` refs at `:24,73,132` — **no test-spec ref at all** | add a `unit-engine` leaf per the four describes (live calibrated weather generation, live climate regimes, live spatial/microclimate weather, default calibrated packs) and one `unit-engine#Engine unit tests#…` comment above each |
| `tests/unit/runner/nmp-compliance.test.ts:179` `manure management plan applicability` | `unit-runner#…#nutrient management plan compliance` (`:16`) | `## manure management plan applicability` — "Verifies when a manure management plan is required and that applicability is reported without charge." |
| `tests/unit/tools/memory.test.ts:395` `get_memory tool` | `unit-tools#…#update_memory tool` (`:8`) | `## get_memory tool` — "Verifies memory reads return the persisted sections and scratchpad after a valid patch." |

## 4.3 Large single groups worth an H3 split later

`tests/unit/engine/w6-livestock-environment.test.ts:42` `W6 livestock environmental seams`
holds **11 tests** under one describe and one proposed spec leaf (finding F-01B). This is
acceptable for the immediate gate fix, but if the group grows, split it into `###` leaves
(thermal-index calibration vs. stress-flag consistency) with one `@lat:` per `###`, following
the precedent already used for `unit-engine.md:1555-1577`.

## 4.4 Guardrail

No assertion or test is removed or weakened by any proposal in this step. Existing `Covers`
counts are preserved per group; where a describe contains multiple tests, the count is
recomputed from the actual `test(` calls (see step 5 for the stale-count cases).
