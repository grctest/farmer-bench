# Stage 3: Advice generation and error band

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=extension_bulletin)`. |
| Exported schema | Caller `accuracy` not admitted; observed value from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `adviceObservation(source.id, truth, noise, fidelityMultiplier)` (:514-519). |
| Engine mutation | Noise scaled by `1-accuracy` (:350-353); band floored at `MIN_ADVICE_ERROR_BAND_MULTIPLIER=0.15` (:296,357-366). |
| Scheduler / Night caller | `finance-system.ts:146` for price topic. |
| Persisted state / invariants | `AdviceRead.value`/`errorBand` persist. |
| Observation / alert | `accuracy`, `bias`, `errorBand`, `conflictOfInterest` returned. |
| Ledger / NAV settlement | None for the read itself. |
| Exact source symbols | `info-network.ts#adviceObservation:337#MIN_ADVICE_ERROR_BAND_MULTIPLIER:296`. |

## Stage-specific reality

A seeded, bounded noisy recommendation is drawn with the published 0.78 accuracy and 0.02 bias; the published band is a coarse bucket derived from published parameters, floored at 0.15, and never reveals the realized noise draw. Caller-supplied accuracy cannot change it (EB-04, Low).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Seeded bounded noise with published accuracy/bias | `info-network.ts:350-366` | source-verified | full |
| 0.15 band floor | `info-network.ts:296,357-360` | source-verified | full |
| Caller accuracy ignored | closed schema; `:343` resolves by id | source-verified | full — EB-04 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **EB-04 (Low)** — Accuracy/bias and band floor are fixed-table values; add a forgery regression.

## Stage verdict

Noise generation is seeded, bounded and caller-proof.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
