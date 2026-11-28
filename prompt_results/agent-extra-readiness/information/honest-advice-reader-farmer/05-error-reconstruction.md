# Stage 5 — Error reconstruction

The suspected seam (publish exact error → solve for truth) is **fixed**: only a coarse band is exposed. [source-verified] [runtime-probed]

- Probe: `value 183.32` vs hidden truth `123.45`; realized error `≈59.87`; published `errorBand 145.75`. The band is a loose upper bound, so `value ± errorBand` yields `[37.57, 329.07]`, not the concealed value. [runtime-probed]
- Fidelity floor 0.15 prevents a paid reader from collapsing the band to a point (`info-network.ts:270-276,335-338`).
- Live caller chain: `info-advice.ts:482-487` → `adviceObservation` → `read.value/errorBand` (`:499-505`) and `data.observation` (`:626`); no branch publishes `noise` or `truth`.
- Design intent: `lat.md/information-programs.md#Advice and rumours` — "cannot algebraically recover hidden truth". [committed-artifact]

Verdict: no algebraic reconstruction path on the advice-read seam.
