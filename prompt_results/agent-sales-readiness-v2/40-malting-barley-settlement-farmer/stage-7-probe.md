# Stage 7 — Probe (in-spec vs out-of-spec, seed 1)

**Probe intent.** Sell an in-spec and an out-of-spec lot under `--seed 1` and compare the cash delta.

**Observed this run (runtime-probed).** Seed-1 `get_specialty_terms` returned `OK` including `malting_barley`; `get_malting_n_guidance` is present in the dispatcher tool list. A full two-lot sale cannot be staged from the fresh seed-1 tool surface because no harvested malting lot exists until a season grows one. The price branch itself is **source-verified**: `markets-specialty.ts:1524-1541` applies +150c in spec and −40c out of spec, and caller price args are ignored at `:1510-1523`.

**Resolved.** The prior EIO-blocked probe (stale F-03) is resolved: runtime works and the tools are reachable; the remaining gap is reference coverage, not tool availability.

**Fix.** Add the two-lot cash-delta comparison to the committed scenario (stage 8).

Grounding: `lat.md/testing-readiness.md`, `lat.md/agent-readiness.md`, `lat.md/marketing-channels.md#Specialty contracts`.
