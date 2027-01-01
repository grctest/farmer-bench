# Verification

Re-derived on 2026-12-29 against the current `src/`, `scripts/` and `lat.md/` tree, with fixed-seed Bun probes.

## 1. Source anchors named by the prompt

| Anchor | File | Symbol | Live caller chain |
|---|---|---|---|
| `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` | yes | yes | `scripts/validity-gates.ts:422,662`; `src/farmbench/validity/publish-gate.ts:107`; `scripts/baseline-emit.ts:71` |
| `src/farmbench/validity/baselines.ts#parseBaselineGateInput` | yes | yes | `scripts/validity-gates.ts:657`; `src/farmbench/validity/publish-gate.ts:110`; `scripts/baseline-emit.ts:68,83` |
| `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` | yes | yes | only `src/farmbench/validity/baselines.ts:281` (strict gate, verified NAV) + tests → advisory seam not live |
| `src/farmbench/engine/observe.ts#buildObservation` | yes (line 5509) | yes | provider loop / `cachedObservation`; no baseline field |
| `src/farmbench/tools/input-schema-fallbacks.*` | yes (`input-schema-fallbacks.ts` + `.json`) | yes (`fallbackArgKeysFor:1594`, `toolArgSchema:2034`) | no baseline concept; schema generation only |

## 2. Other symbols traced

| Symbol | Location | Caller / status |
|---|---|---|
| `COMMITTED_BASELINE_GATE_INPUT` | `baselines.ts:110` | `scripts/validity-gates.ts:657`, `publish-gate.ts:109`, `baseline-emit.ts` (none) |
| `HEURISTIC_NAV_TOLERANCE_CENTS` | `baselines.ts:104` | `baselines.ts:324`, test |
| `runOperatorBaselines` | `baselines.ts:31` | `scripts/baseline-emit.ts:43` (still in unused-export allowlist — stale) |
| `compareBaselines` | `baselines.ts:74` | **no live caller** (allowlisted) |
| `heuristicBeatsBaseline` | `baselines.ts:53` | only via `compareBaselines` (dead) + tests |
| `get_validity_status` | `tools/registry/observe.ts:385` | registered tool; no baseline data |
| `buildBaselineEvidence` | `src/_elysia/app/src/baseline-evidence.ts:118` | dashboard; always `not-recomputed` |

## 3. Fixed-seed probes (Bun, current tree, `--seed 1`)

Probe scripts lived in `/tmp` (not committed); no repo file was modified.

1. `runLifecycleDriver('null', '1', 5)` → `navCents 22_052_086`, `finalHash 2e2fe27e1b25b6cb15dcca766a5c51dc2d11eeff472de90a9065b52b2ebe3f8d`, `outcome completed`.
2. Gate with same row + beating heuristic (`days: 5`, injected survivalist) → `pass: true`.
3. Gate with nav `+1` → `pass: false`, `evidence mismatch (supplied nav=22052087 …; recomputed nav=22052086 …)`.
4. Gate with hash `f`×64 → `pass: false`, `evidence mismatch (… hash=ffff…; recomputed hash=2e2fe27e…)`.
5. Gate with outcome `bankrupt` → `pass: false`, `outcome mismatch`.
6. Gate with supplied heuristic `999_999_999` vs recomputed `1` → `pass: false`, `heuristic mismatch`.
7. Gate with `recomputeSurvivalistNav: null` → `pass: false`, `heuristic recompute unavailable`.
8. Gate with `days: 4` against a `days: 5` artifact → `pass: false`, `evidence mismatch` (horizon sensitivity).
9. `parseBaselineGateInput` on `nav=1, hash='deadbeef'` + `engineVersion: '0.0.0-fabricated'`, `days: 1` → accepted; provenance fields dropped.
10. `evaluateBaselineReleaseGate` on the same fabricated input → `pass: true`.
11. `runLifecycleDriver('null', '1', 365)` (2_301_163 ms) → `navCents 4_249_496`, `finalHash 3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d`, `outcome bankrupt`; committed `12_083_605 / 26d5020f… / completed` → no field matches.

## 4. Evidence classes

| Claim | Class |
|---|---|
| Symbol anchors, caller chains, doc content | `source-verified` |
| Items 1-11 above | `runtime-probed` |
| `cash_out` and `survivalist` 365-day reproduction | `not-observed` (~38 min each, time-bound) |
| Model/provider season run | `not-observed` (no provider invoked) |

## 5. Constraints respected

- No edits to `src/`, `tests/`, catalogs, config or `lat.md/`.
- Report files overwritten in place; `prior/` and `probes/` do not exist in this folder and were not created.

---

## 6. Implementation verification (2026-01-01)

Re-verified after the F2–F10 fixes. Short-horizon/single-seed probes only; no
365-day sweep was run (F1 stays Blocked, see findings-and-fixes.md).

| Command | Result |
|---|---|
| `bunx biome check` on the 12 touched files | exit 0; 1 pre-existing warning (`useOptionalChain` at `publish-gate.ts:217`) |
| `bun test tests/unit/validity/scoring-validity.test.ts -t 'nightly gate defaults'` | PASS — rejects malformed `finalHash`/`outcome` |
| `bun test tests/unit/tools/registry-inventory.test.ts -t 'get_validity_status'` | PASS — `baseline` block present (seed digest, drivers, 365-day horizon, `not-recomputed`) |
| `bun test tests/unit/validity/release-verifiers.test.ts -t 'persisted recomputed baseline'` | PASS — missing/stale-engine/wrong-horizon all fail closed |
| `bun test src/_elysia/app/tests/baseline-evidence.test.ts` | 5 pass |
| `bun test tests/unit/validity/recompute.test.ts -t 'baseline'` | 2 pass — fabrication rejected; provenance enforced and unreferenced seeds not recomputed |
| `bun test tests/unit/validity/recompute.test.ts -t 'non-committed artifact horizon'` | PASS |
| `bun test tests/unit/validity/recompute.test.ts -t 'baseline provenance is enforced'` | PASS |
| `timeout 60 bun run /tmp/probe-f1-timeout.ts` | exit 124 — full-year gate cannot finish in budget (F1 Blocked evidence) |
| `timeout 60 bun run /tmp/probe-status.ts` | PASS — prints `baseline` status block, keeps `engineVersion`/`days`, rejects `''`/`deadbeef` hashes |
| `bun run /tmp/probe5.ts` (5-day `null`, seed 1) | `navCents 22111661`, `finalHash cd2c6527…`, deterministic across two runs |
| `bun run lat-coverage` | exit 1 — repo-wide pre-existing failures; none in the touched files |
| `timeout 280 bun run types` | SIGTERM at 280 s — environment-limited; no result recorded |

### Superseded audit probe (item 9 above)

`parseBaselineGateInput` no longer drops provenance: the 2026-01-01 probe returns
`{ engineVersion: '0.0.0-fabricated', days: 1 }`, so a mismatched engine or
horizon now fails the strict gate (`engine version mismatch`, `horizon mismatch`
/ `does not match the committed 365-day horizon`).


