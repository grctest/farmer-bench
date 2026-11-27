# Canonical replay farmer — audit index

**Lens:** canonical hashes, sealed manifests and replay frames stay bit-identical.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) season through the public tool surface, capturing the canonical state hash and replay timeline, then re-running and verifying the sealed manifest frame-for-frame. No patching state or fabricating hashes.
**Evidence policy:** all claims **source-verified** from current `src/` and cited docs/tests. No runtime probe executed (`bun` unavailable); no two-run re-execution or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — canonical hash not agent-visible |
| 2. Canonical hash | [02-canonical-hash.md](02-canonical-hash.md) | Works — single strict serializer |
| 3. Facade hash | [03-facade-hash.md](03-facade-hash.md) | Works — delegates, no divergent path |
| 4. Replay timeline | [04-replay-timeline.md](04-replay-timeline.md) | Works — deterministic ordering |
| 5. Manifest sealing | [05-manifest-sealing.md](05-manifest-sealing.md) | Works, but hash-only in the helper |
| 6. Re-run probe | [06-rerun-probe.md](06-rerun-probe.md) | Not runtime-probed; source deterministic |
| 7. Domain-validity gap | [07-domain-validity-gap.md](07-domain-validity-gap.md) | Real gap in helper, covered by live CLI caller |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Works in source; verification partial |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/provenance-integrity.md#Canonical hashing` and `#Snapshot integrity`, `lat.md/runner-internals.md#Replay timelines and perturbation`, `lat.md/persistence.md`, `lat.md/validity.md`, plus root `README.md` and the remaining non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read.

## Headline conclusion

Canonical hashing is a single strict implementation (`core/canonical.ts#canonicalHash` over `canonicalStringify`) and the facade delegates to it with no divergent path. Replay frames are deterministically ordered. The one substantive finding is that `verifyRunManifest` checks hashes and provenance but **not** domain validity; the shipped CLI verification path compensates by calling `assertStateInvariants` first, but the helper is publicly exported and can be called standalone. The persona cannot see the canonical hash through any dispatcher tool.
