# Layer-inventory farmer — agent-readiness audit

**Lens:** under one realism mode, every declared raster layer and quality channel is
allocated, advanced, hashed, persisted and *observable* — not just moisture.
**Persona:** an AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public
tool registry.

**Verdict: READY-WITH-GAPS.** Allocation, hashing and snapshot persistence cover the full
18-layer + 6-channel inventory with a v2 checksum, and closed quality reaches harvest
settlement through `gridQualityFactorFor`. But (H1) no public tool exposes layer/channel
*values*, so a missing or frozen layer cannot be observed in a seeded run, and (H2) eight
declared rasters (`emergence01`, `weedSeedbank01`, the six `q*`) are allocated/hashed/snapshotted
yet never advanced in a default run — the reserved-kernel producer has no public setter.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Inventory constants exist in source; values are not surfaced to the agent. |
| 2 | Allocation | [02-allocation.md](02-allocation.md) | `allocFieldGrid` makes a typed array for every `LAYER_NAMES` entry. PASS. |
| 3 | Advancement | [03-advancement.md](03-advancement.md) | 10 layers + 6 accumulators advance; 8 rasters stay at seed values by default. |
| 4 | Hashing | [04-hashing.md](04-hashing.md) | `hashCells` covers all 18 layers; `gridLiveChecksum` adds weights/channels/qDay. PASS. |
| 5 | Persistence | [05-persistence.md](05-persistence.md) | Snapshots persist/restore every array; `checksumV2` covers non-raster data. PASS. |
| 6 | LOD estimate | [06-lod-estimate.md](06-lod-estimate.md) | `18+6+3+2 = 29` is estimate-only; documented divergence is intentional. PASS. |
| 7 | Live caller | [07-live-caller.md](07-live-caller.md) | Three published helpers have no non-test caller; one opt-in seam has no producer. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Quality closes reach NAV, but layer liveness is unobservable via tools. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including a **Resolved since prior audit** subsection.

## Method and evidence labels (read this first)

- **source-verified** = read in the current checkout at `/workspace/farmer-bench`; every
  finding cites a `file#symbol` pair plus its live-caller chain (caller included).
- **committed-artifact** = a checked-in `lat.md` doc or committed artifact.
- **runtime-probed** = none. Per the operator constraint, no tests, test harnesses or CI
  checks were run, and no fixed-seed dispatcher probe was executed. Findings therefore
  rely on static file/symbol evidence, not on observed runtime output.
- **historical** = the prior report in this folder, treated only as a lead.

Probe note: `farmbench smoke --seed 1` is a clock-only smoke test
(`src/farmbench/cli/commands/smoke.ts#runSmokeCommand`, lines 31–79: four `advancePhase`
calls, output `m0_noop_clock_smoke`, "does not run farm mechanics"). It cannot seed a
field or grid. The named `bun test tests/unit/engine/grid-tick-wiring.test.ts` and
`bun scripts/bench/tick-bench.ts` probes were deliberately not executed; "runtime
behavior was not re-probed" for this audit.

## Documents consulted

Design docs: all non-test `lat.md/*.md` files (notably `spatial-realism.md#Grid truth`,
`spatial-realism.md#Grid snapshots`, `spatial-internals.md#Cell addressing and hashing`,
`spatial-internals.md#Grid IO`, `tool-plumbing.md#Grid observability tool`,
`persistence-formats.md#Grid snapshots`) plus the root `README.md`. `plans/`, `deferred/`,
`lat.md/tests/**` and `lat.md/.cache/**` were not read, per the prompt.
