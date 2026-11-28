# Stage 2 — Tool exposure

`get_advice` is registered, routed and callable deterministically. **Works.** [source-verified]

- `infoAdviceToolEntries` is spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:135`; the entry validates topic before charging and supports signal reads via `signalRef` (`src/farmbench/tools/registry/info-advice.ts:239-296`).
- Seed defaults to `'farmbench'` when the dispatcher supplies none (`info-advice.ts:399-400`), so fixed-seed runs are deterministic.
- Fixed-seed probe: `seededBriefingRumours('1',0,10,8)` equals a second call byte-for-byte (7 items); advice observation for seed `'1'` is likewise RNG-keyed. [runtime-probed]

Verdict: exposed, reachable, functional.
