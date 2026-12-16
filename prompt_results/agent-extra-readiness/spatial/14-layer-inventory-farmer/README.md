# Layer-inventory farmer — agent-readiness audit

Lens: every declared layer and quality channel is allocated, advanced, hashed and persisted, not
just moisture. Persona: an AI agent seeding a field and inspecting checksums/snapshots at a
fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** All 18 layers and 6 channels are allocated, hashed by `hashCells`
and persisted by snapshots with a v2 checksum, but in a default run the six `q*` rasters and
`emergence01`/`weedSeedbank01` are never advanced (the reserved-kernel seam has no public
producer), and the grid status tool exposes only moisture means.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Inventory constants published; values not. |
| 2 | Allocation | [02-allocation.md](02-allocation.md) | Every name gets a typed array. |
| 3 | Advancement | [03-advancement.md](03-advancement.md) | 10 layers written, 8 seed-only by default. |
| 4 | Hashing | [04-hashing.md](04-hashing.md) | Checksum covers all 18 layers. |
| 5 | Persistence | [05-persistence.md](05-persistence.md) | All layers, weights, accumulators, qDay. |
| 6 | LOD estimate | [06-lod-estimate.md](06-lod-estimate.md) | 29 = 18 + 6 + 3 + 2, estimate-only. |
| 7 | Live caller | [07-live-caller.md](07-live-caller.md) | Reserved kernels opt-in with no CLI. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Layer values not agent-observable. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
