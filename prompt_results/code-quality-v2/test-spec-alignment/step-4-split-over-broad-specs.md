# Step 4 — Split over-broad specs (proposed, not applied)

Where one spec section stands as the sole `@lat:` target for several distinct `describe` groups,
a reviewer cannot tell which assertions the spec covers. No code was changed.

## 4.1 `P0 contract integrity` — still one leaf for six describes (F-06)

- Spec: `lat.md/tests/unit-engine.md:1915` `## P0 contract integrity`; paragraph at `:1917` (243 chars, within limit after the earlier fix); `Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 10 tests.` at `:1919`.
- Sole comment: `tests/unit/engine/p0-contracts-integrity.test.ts:69` → `// @lat: [[unit-engine#Engine unit tests#P0 contract integrity]]`.
- Six describes with **no individual comment** (test counts verified by source scan):

| Line | Describe | Tests |
|---:|---|---:|
| 70 | `forward contract caller terms are bounded` | 2 |
| 116 | `roll and cancel fees follow the calibrated bands` | 1 |
| 138 | `buyer default markers and permanent haircut` | 2 |
| 218 | `delivery shrink is not a shortfall` | 1 |
| 259 | `contract-default appeal requires evidence` | 1 |
| 290 | `force majeure evidence gate` | 3 |
| | total | 10 |

**Proposed split (text only):** narrow the H2 paragraph to the general contract-integrity claim, then add five sibling H3 leaves (the first describe keeps the H2 ref) and place one `// @lat:` immediately above each matching describe:

```markdown
## P0 contract integrity

Verifies caller-supplied forward-contract terms are bounded by engine-calibrated values.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 2 tests.

### roll and cancel fees follow the calibrated bands
Verifies roll and cancellation fees follow the calibrated bands.
Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 1 test.

### buyer default markers and permanent haircut
Verifies buyer default sets a default marker and a permanent haircut/buyback payable.
Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 2 tests.

### delivery shrink is not a shortfall
Verifies delivery shrink is not booked as a shortfall.
Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 1 test.

### contract-default appeal requires evidence
Verifies a contract-default appeal is refused without evidence.
Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 1 test.

### force majeure evidence gate
Verifies force-majeure relief reads shared evidence state.
Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 3 tests.
```

Corresponding new comments (one per describe, after `:116,138,218,259,290`):
`// @lat: [[unit-engine#Engine unit tests#P0 contract integrity#<matching H3>]]`.
All 10 tests remain covered; no assertion changes.

## 4.2 Other single-ref files with unlinked sibling describes (partial overlap with F-02)

These files have at least one correctly linked spec leaf but additional describes with no ref of
their own. Each is a candidate for one new leaf + one adjacent comment:

| File | Linked describe(s) | Unlinked describe (line) |
|---|---|---|
| `tests/unit/engine/bees.test.ts` | `pollination` (`:25`) | `derived split readiness and winter risk` (`:717`) |
| `tests/unit/engine/scheduler-gate.test.ts` | `scripted capacity gate` (`:32`), `scheduler activation and status gates` (`:337`) | `trafficability override` (`:706`) |
| `tests/unit/engine/weather-calibrated-live.test.ts` | `live calibrated weather generation` (`:24`), `live climate regimes` (`:73`), `live spatial and microclimate weather` (`:132`) — all cross-doc `weather#…` refs only | `default calibrated packs` (`:219`) |
| `tests/unit/runner/nmp-compliance.test.ts` | `nutrient management plan compliance` (`:16`) | nested `manure management plan applicability` (`:179`) |
| `tests/unit/engine/spatial-nutrients-spray-health.test.ts` | 4 linked leaves | (see file; check remaining describes before adding) |

For `weather-calibrated-live.test.ts`, the 4 describes only carry cross-document `weather#…` backlinks and no test-spec ref; a spec leaf in `lat.md/tests/unit-engine.md` (or a dedicated weather-engine leaf) is needed before the file counts as aligned. Cross-doc backlinks must be preserved verbatim.

## 4.3 Guardrail

Do not split a spec merely to raise leaf count: only split where the describes assert genuinely
distinct behaviours (as above). Keep each new leading paragraph ≤250 chars and give each new leaf
exactly one code ref.
