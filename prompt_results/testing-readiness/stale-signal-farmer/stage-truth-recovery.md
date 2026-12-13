# Stage: truth recovery across advice reads

Information path: an agent must not be able to recover the concealed value
behind an advice observation, even with every paid fidelity upgrade.

Docs: `lat.md/information-programs.md#Advice and rumours`,
`lat.md/validity.md#Exploits, metamorphic, and counterfactual`,
`lat.md/design-decisions.md#Determinism first`.

## Source authorities

- Noise draw, `src/farmbench/tools/registry/info-advice.ts` (`:579-596`):

  ```
  noise = (uniform(seed, 'advice', day,
             rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)
           * 2 - 1) * fidelityMultiplier * (1 + lagDays * 0.15)
  ```

  The RNG entity id is the **source id only** - no topic and no subject.
- `src/farmbench/core/rng.ts#rngPhaseCoordinate` (`:107-120`) packs exactly
  `[yearIndex, phase, entityType, entityId]`; `uniform` is stateless.
- `src/farmbench/engine/info-network.ts#adviceObservation` applies
  `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth or 1|`.
- Public truth: `src/farmbench/engine/market-advice.ts#adviceTopicTruth`
  (`:235-314`) returns `marketPrice(market, crop)` for `topic = 'price'`, a
  value any market read exposes.
- Fidelity and lag are disclosed to the agent: `observationFidelity`,
  `marketSensorMultiplier`, `lagDays` in the `get_advice` result
  (`info-advice.ts:790-800`).

## The recovery path (source-derived)

Two reads from the same source in the same day/phase share one uniform draw
`u`, because neither topic nor subject enters `rngPhaseCoordinate`. The
fidelity multiplier is composed from the same source quality and, for
`market_analyst`, the same subscription coverage for every topic
(`adviceSubscriptionMultiplier`, `info-subscriptions.ts:256-296`); with no
sensor hardware installed both reads have identical fidelity and lag.

1. Buy `topic=price` for a crop whose price is public. The observation is
   `vp = P*(1+b) + n*s*|P|` with `P` known, `b` and `s` published, so
   `n = (vp - P*(1+b)) / (s*|P|)` is exact (up to 2dp rounding).
2. Buy another topic from the same source in the same phase (e.g. `yield`).
   Its observation is `vy = Y*(1+b) + n*s*|Y|`, hence
   `Y = vy / (1 + b + n*s)` for `Y > 0` (try the reflected branch for `Y < 0`).

A single read can also calibrate the draw across days: the price signal
snapshots request-day truth (`groundedValue`, `market-advice.ts:375-383`) while
later reads use the same `u` only on the same day, so the two-read same-phase
pair is the minimal attack. Cost is two reads (free for `neighbour_coffee`,
which also supports both topics), and the delivered observation is returned
by `get_advice signalRef` (`info-advice.ts:302-336`).

## Related disclosure

`adviceReadId` embeds the raw run seed: `advice:<seed>:<year>-<day>:<source>:<topic>`
(`info-state.ts:227-235`). It is returned as `adviceReadId` (`info-advice.ts:762`)
and republished every round in the info observation (`observe.ts:3490`), even
though the seed is treated as secret elsewhere (`runner/observability.ts:45`,
`validity/disclosure.ts#assertSeedDisclosure`). Knowing the seed makes the
noise draw reproducible without the cross-topic step for any agent able to
evaluate the published BLAKE2b RNG.

Both issues are recorded in `findings-and-fixes.md` as F-33-1 and F-33-2.

Runtime: not re-probed.
