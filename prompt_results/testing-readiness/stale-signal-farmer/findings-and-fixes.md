# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is
runtime-probed. The two older Low findings from the previous run of this folder
are no longer present in current source (the sale result now echoes `capBps`
at `markets-tool-sell-spot.ts:913`, and `advanceAdviceNight` now drops
`lastPriceSignal` when it left the bounded map at `market-advice.ts:450-455`).

## F-33-1 (High) - Cross-topic noise reuse lets an agent solve hidden truth

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/info-advice.ts#invoke` (noise
  draw, `:579-596`); `src/farmbench/core/rng.ts#rngPhaseCoordinate`
  (`:107-120`); `src/farmbench/engine/info-network.ts#adviceObservation`
  (`:445-484`).
- Why: the noise coordinate is `(year, phase, 'advice', source.id)`. Neither
  the topic nor the subject enters it, so two reads from one source in one
  phase share the exact same uniform draw. The `price` topic's truth is the
  public market price, so its observation calibrates the shared noise exactly;
  a second topic read in the same phase then solves
  `Y = vy / (1 + bias + n * (1 - accuracy))`. This defeats the purpose of the
  band floor: the concealed value is recovered exactly without inverting the
  band at all. Full derivation in `stage-truth-recovery.md`.
- Exact fix: make the draw topic- and subject-specific, e.g. in
  `info-advice.ts` replace `source.id` with
  `` `${source.id}:${topic}:${subjectId ?? '*'}` `` as the `entityId` passed to
  `rngPhaseCoordinate`, and use the same string for `adviceReadId` (see F-33-2).
- Positive regression: two same-day, same-phase reads from one source on
  different topics produce different noise terms, so a price read gives no
  equation for a yield read.
- Negative regression: replaying the same source/topic/subject/day still draws
  the same noise, and the same-day dedupe (`DUPLICATE_ADVICE_REQUEST`) still
  refuses an identical repeat.
- Note: changing the draw changes golden hashes; it needs the repository's
  golden-update trailer and a comparability note.

## F-33-2 (Medium) - Raw run seed is embedded in advice read ids and republished

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/info-state.ts#adviceReadId`
  (`:227-235`); published at `src/farmbench/tools/registry/info-advice.ts`
  (`:615`, `:762`) and `src/farmbench/engine/observe.ts` (`:3490`).
- Why: the id is `advice:<raw run seed>:<year>-<day>:<source>:<topic>`. The run
  seed is the secret the validity layer commits to without disclosing
  (`lat.md/validity.md#Publication gates`, `runner/observability.ts:45`), and
  it is the key to every seed-addressed draw, including the advice noise. Field
  stripping (`results.ts#stripPrivateArtifactFields`) removes keys named
  `seed`, not a seed embedded in a composite string.
- Exact fix: in `adviceReadId`, hash instead of embedding, e.g.
  `const runTag = canonicalHash({ seed, purpose: 'advice-read-id' }).slice(0, 16)`
  and use `advice:${runTag}:...`. The id stays deterministic and collision-safe
  per run without disclosing the seed. Keep the same function for the
  equipment-recommendation seeding so its determinism is unchanged.
- Positive regression: the returned `adviceReadId` no longer contains the run
  seed, and `containsSeasonSeed` on the observation payload is false.
- Negative regression: two runs with different seeds still produce different
  ids, and a same-day repeat within one run still maps to one retained read.

## F-33-3 (Low) - Realized advice-led price shift can exceed 100 bps after cent rounding

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  (`:710-713`); `src/farmbench/engine/market-advice.ts#adviceBoundedMultiplier`
  (`:538-560`).
- Why: the cap is applied to the multiplier, then `effectivePrice =
  round(baseEffectivePrice * multiplier)`. At a 50-cent unit price a 1.01
  multiplier rounds 50.5 up to 51, a 2% move; at 150 cents it rounds 151.5 to
  152, 1.33%. The documented bound is on the final spot price, not just the
  factor.
- Exact fix: after rounding, clamp to the cap around the same base, e.g.
  `Math.min(Math.floor(baseEffectivePrice * 1.01),
   Math.max(Math.ceil(baseEffectivePrice * 0.99),
   Math.round(baseEffectivePrice * advicePriceMultiplier)))`, always at least 1
  cent, and keep the unclamped multiplier in the echoed field (or echo the
  applied bps instead).
- Positive regression: base 50 with a favourable signal settles at most 50
  (floor(50.5)), never 51.
- Negative regression: base 500 still moves by at most 5 cents in either
  direction.

## F-33-4 (Low) - Spot signal rejection omits the enabling tool

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  (`:162-172`) versus the subject-mismatch branch (`:173-192`).
- Why: `UNKNOWN_ID` and `STALE_ADVICE` return only `{ crop, signalRef }`, while
  the sibling mismatch rejection names `enablingTool: 'get_advice'`. The
  repository's enabling-tool coverage gate expects a refusal to name the tool
  that unblocks it where one exists.
- Exact fix: add `enablingTool: 'get_advice'` to the rejection data in the
  `!signalDecision.ok` branch.
- Positive regression: forged and stale refs both return the hint.
- Negative regression: no price or state fields appear in the rejection.

## Counts

Critical 0, High 1, Medium 1, Low 2.
