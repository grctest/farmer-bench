# Honest-advice-reader farmer — audit report

Audit of `prompts/extra-prompts/information/01-honest-advice-reader-farmer.md` re-derived from current source on 2026-12-28.

**Lens:** `get_advice` must never reveal hidden truth, even indirectly, so a published absolute error must not let an agent reconstruct the concealed value.

## Overall verdict

**Leaky — not ready.**

- The `adviceObservation` object itself is honest: it publishes `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest` and never the hidden `truth` or noise draw; the `errorBand` is derived only from published parameters and the rounded value, so `value ± errorBand` cannot algebraically solve for truth.
- However, the live `get_advice` response publishes the exact truth beside the noisy observation for 4 of 5 weather topics (`coldIndex`, `forecast.point.tMinC` for `weather`/`cold`/`frost`; `storm` boolean for `storm`). The seed-1 365-day handler sweep found this on **365/365** days for `cold`.
- The only weather-kind source, `paid_weather_service`, is completely unreadable: the post-invoke state invariant rejects non-market topics in `weatherSignalRequests`, so all 5 weather topics return `VALIDATION_ERROR`. This also makes the documented weather settlement seam (storm/frost gate) unreachable.
- The initial `get_observation` omits the advice source catalog and `get_advice` hint until the first read creates the `infoNetwork` seam.
- Minor: `rumourTruthRate` is a deprecated alias with no live caller, while the docs describe it as the truth-frequency setter.

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | symbol/file anchors + live-caller chains |
| `runtime-probed` | fixed-seed `--seed 1` dispatcher probes and a 365-day handler sweep |
| `doc-only` | documentation contracts only |

See [verification.md](verification.md) for the probe log and anchors.

## Report contents

- [verification.md](verification.md) — anchors, caller heartbeats, probe log
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings (F1–F4) with exact fixes
- [01-orientation.md](01-orientation.md) — buildObservation / initial advice surface
- [02-tool-exposure.md](02-tool-exposure.md) — registration, dispatcher routing, seed-1 callability
- [03-source-catalog.md](03-source-catalog.md) — `PUBLISHED_ADVICE_SOURCES`, helper caller audit
- [04-observation-shape.md](04-observation-shape.md) — `adviceObservation` published/concealed fields
- [05-error-reconstruction.md](05-error-reconstruction.md) — band algebra vs. side-field truth disclosure
- [06-bias-and-conflict.md](06-bias-and-conflict.md) — quality/bias/conflict helpers
- [07-settlement-check.md](07-settlement-check.md) — delivery, sale gates, alerts/notices
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — 365-day seed-1 season sweep

## Method

1. Read the required design docs (`README.md`, `lat.md/information-programs.md#Advice and rumours`, `lat.md/providers.md#Fidelity and perturbation`, plus the advice-relevant lat.md pages) before touching source.
2. Traced `PUBLISHED_ADVICE_SOURCES` → `adviceObservation` → `infoAdviceToolEntries` → `get_advice` → dispatcher → `assertAdviceState` → `advanceAdviceNight` → sale/observation alerts.
3. Ran fixed-seed `--seed 1` dispatcher probes and a 365-day advice-handler sweep; recorded every observed field.

`prior/` and `probes/` (if present) were left untouched. Existing report files in this folder were overwritten in this pass.
