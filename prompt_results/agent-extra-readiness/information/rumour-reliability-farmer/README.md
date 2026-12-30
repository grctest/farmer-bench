# Prompt: The rumour-reliability farmer

Audit of the rumour trust signal and event knowledge-flag path for
`prompts/extra-prompts/information/02-rumour-reliability-farmer.md`, re-run on
2026-12-28 against the current `lat.md/` docs and `src/` tree.

## Verdict

**Partial — live but shallow.** The rumour trust signal is deterministic,
readable and correctly ranked (seed 1 delivers 7/7 tagged rumours with a
published `reliability` band). Event attendance is reachable through the
dispatcher, persists a knowledge flag, and the flag does reach a real numeric
consumer (`get_advice` → `adviceObservation.errorBand`). But:

- No rumour field (reliability, confidence or price claim) has a decision or
  settlement consumer; the trust signal is decision-support only.
- Knowledge flags do **not** change a field risk rate, a work-order gate or a
  settlement price. Their only live effect is the advice error-band multiplier
  (and the fidelity-scaled noise inside the same read).
- `rumourTruthRate` is a deprecated, uncalled alias of `clampRumourDraw`, while
  the docs describe it as the truth-frequency source.
- `get_info_network` publishes `rumours: 0` (a never-written counter) instead of
  the generated rumours, and omits `eventOffers`.

## Evidence classes

| Evidence class | Meaning |
|---|---|
| `source-verified` | A file/symbol pair plus its live-caller chain in current `src/`. |
| `runtime-probed` | A fixed-seed (`seed: "1"`) dispatcher probe run against the public tool surface. |

All stage findings below carry both classes where relevant. Full probe captures
are in [verification.md](verification.md).

## Report contents

- [verification.md](verification.md) — probe captures, anchors, live-caller chains
- [01-orientation.md](01-orientation.md) — observation and info reads surface
- [02-seeded-generation.md](02-seeded-generation.md) — deterministic briefing rumours
- [03-trust-signal.md](03-trust-signal.md) — `RUMOUR_RELIABILITY` / `rumourTruthRate`
- [04-tool-exposure.md](04-tool-exposure.md) — registration, routing, callability
- [05-event-flags.md](05-event-flags.md) — attendance and persisted flags
- [06-flag-effect.md](06-flag-effect.md) — live consumer vs export-only
- [07-decision-settlement.md](07-decision-settlement.md) — does the mechanic change an outcome
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed full-year evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes

## Method

1. Read `README.md`, `lat.md/information-programs.md` (§Advice and rumours),
   `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/marketing-channels.md`
   and the relevant `lat.md/web-client.md` note.
2. Traced each named function from its module through its live caller chain
   into the tool dispatcher (`get_observation`, `get_info_network`,
   `get_advice`, `attend_event`) and the engine (`market-advice.ts`).
3. Ran fixed-seed dispatcher probes (P1–P7 in
   [verification.md](verification.md)) using `createRun({ seed: "1" })` and
   `invokeTool`, plus one full 365-day scripted dispatcher year (P6).
4. Did not modify `src/`, tests, catalogs, config or `lat.md/`.
