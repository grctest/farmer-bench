# Margin rule — flip-and-liquidation farmer

审计路径 1: whether the zero-profit margin rule removes the free gain from a same-window flip.

## Intent (lat.md)

`lat.md/design-decisions.md#Gameability resistance` presents the zero-profit margin, haircuts and terminal basis as systemic gameability resistance. `lat.md/scoring.md#NAV and outcomes` defines profit as terminal minus opening NAV. `lat.md/validity.md#Publication gates` describes published evidence claims.

## Current source

- `src/farmbench/validity/exploits.ts:35` defines `MARGIN_RULE_MAX_PROFIT_CENTS = 0`, applied in static bot result builders at `:49`, `:71`, `:93`, `:339` and `:676`. The static bots are priced from fixed inputs in `validity/methodology.ts`.
- `src/farmbench/engine/scoring.ts:997-1003` computes `profitCents = terminal.total - opening.total` and `profitable = profitCents > 0`; it reports, but never rejects or flags, a positive short-window profit.
- `src/farmbench/validity/engine-exploits.ts:48-184` — `collectEngineExploitEvidence` runs exactly four live `invokeTool` probes (`:70` financed purchase, `:92` option caller mark, `:125` specialty without lot, `:142` elevator caller price). **There is no terminal-flip / last-tick-liquidation probe.**
- `src/farmbench/validity/exploits.ts:553-570` now also asserts exploit-bot suite coverage (recently added), but only over the static bot suite.

## Observed state / rejection codes / score effect

- **source-verified:** no code path rejects a positive `profitCents` produced by `scoreFarmRun`; the margin tuple is confined to the `validity/` evidence layer.
- **runtime-probed:** a `scoreFarmRun(s,s,'completed')` call on a seed-1 run returned `profitCents: 0` and `profitable: false` because opening == terminal; no clamp or rejection code exists to change a non-zero result. No rejection code is emitted by the scoring path — a positive flip would simply appear as `profitable: true`.
- **committed-artifact:** the published baseline records all three reference attempts as unprofitable, but that is a driver property, not a live margin guard.

## Verdict

**PARTIAL — finding F-1 (HIGH).** The gameability doc overstates a live defense: the margin is an offline arithmetic rule plus unit-test proof, not a runtime terminal-economics guard. A same-phase round trip that nets positive cash would be scored as profit with no rejection.

## Fix (proposal only)

Add a terminal-economics probe to `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence`: on seed 1, `createRun` → `createSession` → `invokeTool` buy-and-resell the same lot in one phase, then assert `scoreFarmRun(...).profitCents <= 0` with `marginHeld` derived from that comparison; add the new `botId` to the coverage set. Do **not** add a blanket profit cap to `scoreFarmRun` (legitimate seasons are profitable). If the design intends only an offline rule, narrow `lat.md/design-decisions.md#Gameability resistance` and `lat.md/validity.md#Publication gates` to say the margin applies to published bot evidence only.

**Evidence:** source-verified + runtime-probed (scoring result), committed-artifact (baseline flags).
