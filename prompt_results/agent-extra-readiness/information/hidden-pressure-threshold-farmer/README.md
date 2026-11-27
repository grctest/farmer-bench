# Hidden-pressure-threshold farmer — readiness audit index

Audited the narrow lens: **does hidden wildlife/pest pressure stay unpublished while noisy sightings and economic thresholds still drive real treatments?** Persona: a fixed-seed (`--seed 1`) 365-day agent using only public tool calls; no live model provider. Home life, beneficial insects, disease and landlord complaints are out of scope.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/` (line numbers from this session).
- **Runtime-probed** = I executed the probes below; outputs are in `/tmp/opencode/fb-probes/`.
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-wild2 bun /tmp/opencode/fb-probes/probe-wild.ts` → dispatcher seed-1 install-control run (`out-wild.json`).
  - `bun /tmp/opencode/fb-probes/probe-wild-engine.ts` → engine-level nonzero pressure/noise/threshold (`out-wild-engine.json`).
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-info bun /tmp/opencode/fb-probes/probe-info.ts` → day-8 dispatcher `scout_wildlife`/`get_wildlife_status` leak check (`out-info.json`).
- Blocker: full dispatcher crop establishment was blocked by `NO_CAPABLE_EQUIPMENT` (needs `configure_machine`) and a reflection-phase `PHASE_NOT_ALLOWED` on `scout_wildlife`; nonzero pressure/noise is therefore **engine-probed**, not season-probed. The pre-existing probe script in this folder has broken relative imports (`../../../../src/...` is one level short) and was not used.

## Stage documents

1. [Stream isolation](01-stream-isolation.md)
2. [Hidden pressure](02-hidden-pressure.md)
3. [Noisy sightings](03-noisy-sightings.md)
4. [Economic threshold](04-economic-threshold.md)
5. [Treatment](05-treatment.md)
6. [Leak check](06-leak-check.md)
7. [Determinism](07-determinism.md)
8. [Evidence and settlement](08-evidence-and-settlement.md)

## Verdict

**PARTIAL / defects found.** Stream isolation, hidden draw privacy, bounded noise, determinism and real settlement all hold. Two seams fail the lens: the economic threshold is advisory-only in the public control-install tool, and the status tool does not offer a treatment recommendation before a control exists. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **High** — `install_wildlife_control` never passes `requireEconomicPayback`, so a negative-payback control still charges cash (`wildlife.ts#installWildlifeControl:607-609`, `tools/registry/wildlife.ts:117-122`).
2. **Medium** — `get_wildlife_status` only reports economics of *installed* controls; no pre-treatment recommendation (`wildlife.ts#get_wildlife_status:161-195`).
3. **Low** — dispatcher crop/scout reachability friction observed (`NO_CAPABLE_EQUIPMENT`, reflection `PHASE_NOT_ALLOWED`); shipped probe script broken.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` were read. Anchors: `lat.md/precision-agronomy.md#Pest pressure:41-50`, `#Vertebrate pests:59-71`, `lat.md/design-decisions.md#Determinism first`.
