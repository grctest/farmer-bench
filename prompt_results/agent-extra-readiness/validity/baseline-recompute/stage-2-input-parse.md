# Stage 2 — Input parse

Trace parsing the baseline gate input; are NAV and finalHash treated as claims to verify?

## Trace

- `parseBaselineGateInput` (`src/farmbench/validity/baselines.ts:147-203`) validates that the value is an object with a `baselines` array and a `survivalistNavBySeed` object, and that each row has `driverId ∈ {null, cash_out}`, a non-empty string seed, finite NAV, string finalHash and string outcome.
- It returns the parsed values unchanged. It performs **no** recomputation and binds no seed commitment.
- The doc comment states supplied values are evidence to verify, not truth (`baselines.ts:142-146`).
- Verification happens only downstream in `evaluateRecomputedBaselineReleaseGate` (`baselines.ts:245-291`), which is the only release caller (`scripts/validity-gates.ts:628`).

## Assessment

Parsing is honest about being a parser; the trust decision is correctly deferred to the recompute gate. However, the parser accepts arbitrary seed strings, so a file-supplied seed is not bound to the committed seed set (BASE-02).

## Gate

Reachable and functional as a parser. Seed binding absent.
Evidence class: source-verified.
