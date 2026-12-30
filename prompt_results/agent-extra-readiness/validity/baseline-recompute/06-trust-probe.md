# 06 — Trust probe

**Stage question:** supply a favourable NAV/finalHash with no rerun artifact — are they accepted as truth?

## The two gates

`src/farmbench/validity/baselines.ts` exposes two different gates:

- **advisory** — `evaluateBaselineReleaseGate` (lines 210-237): compares the supplied `survivalistNavBySeed` against the supplied baseline NAVs, with **no recomputation**. `pass: true` for any self-consistent fabrication.
- **strict** — `evaluateRecomputedBaselineReleaseGate` (lines 245-291): re-runs every driver from the supplied seed and compares.

## Probe (`runtime-probed`)

Fabricated input, no rerun artifact: `{ baselines: [{ driverId: 'null', seed: '1', navCents: 1, finalHash: 'deadbeef', outcome: 'completed' }], survivalistNavBySeed: { '1': 2 } }`

```
parseBaselineGateInput(fabricated)                          -> accepted verbatim (no error)
evaluateBaselineReleaseGate(fabricated)                     -> { pass: true, baselineIds: ["null"], failures: [] }
evaluateRecomputedBaselineReleaseGate(fabricated, {days:5}) -> fails closed: evidence/outcome mismatch
```

So the *advisory* gate would accept the fabrication as truth, and `parseBaselineGateInput` accepts it as a claim. The strict gate is the only thing standing between the fabricated file and a pass.

## Is the advisory gate reachable in production?

No live path calls it with supplied data:

| Caller | Argument |
|---|---|
| `src/farmbench/validity/baselines.ts:281-284` (inside the strict gate) | `survivalistNavBySeed: verifiedNav` — recomputed |
| `tests/unit/validity/scoring-validity.test.ts:502,505` | test only |

`rg` over `src/` and `scripts/` finds no other reference to `evaluateBaselineReleaseGate`. So the "supplied NAV/finalHash treated as truth" seam is **not live**: it is a dead advisory function whose only production caller is the strict gate passing verified values.

## Remaining trust-surface issues

1. **`src/_elysia/app/src/baseline-evidence.ts:49-73,118-130`** renders the committed values as `state: 'not-recomputed'` with `detail: 'supplied - unverified; no rerun artifact backs this value'` — honest, but neither `verified` nor `mismatch` is ever reachable from the dashboard because no rerun artifact is stored (`:26-43`).
2. **`get_validity_status`** (`src/farmbench/tools/registry/observe.ts:385-420`) does not mention baselines at all, so an agent has no indication that a baseline trust boundary exists.
3. **Shape laxity** in `parseBaselineGateInput`: `finalHash` accepts `''`/`'deadbeef'` and `outcome` accepts any string, so malformed supplied values are only rejected by the recompute.

## Verdict for this stage

- **Works:** the strict gate rejects fabricated NAV/hash/outcome and fabricated heuristic claims (probed); no live path trusts supplied baseline values.
- **Broken / missing:** the advisory gate still exists, is documented in prose as "blocks release on regression", is a module-level export (not re-exported in `src/farmbench/public/ops-validity.ts:12-16`), and would pass a fabricated file if wired; nothing agent-visible shows the trust state; no persisted artifact can ever flip `not-recomputed` to `verified`.
- **Fix:** delete or unexport `evaluateBaselineReleaseGate` (or rename to `...FromVerifiedNav` and require a proof token), tighten `parseBaselineGateInput`'s `finalHash`/`outcome` validation, and surface the baseline recompute state through `get_validity_status`.

