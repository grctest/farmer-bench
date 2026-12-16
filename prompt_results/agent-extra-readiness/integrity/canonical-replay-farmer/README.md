# Canonical replay farmer — agent-readiness audit

Lens: canonical hashes, sealed manifests and replay frames stay bit-identical. Persona: an AI agent running a fixed-seed season, capturing hash and timeline, then re-running and verifying the sealed manifest.

**Verdict: READY.** One canonical serializer feeds state hashes, manifests and row digests; `stateHash` is the uncached canonical hash; replay frames are deterministic merges of committed rows; and `verifyRunManifest` checks both the recorded hashes and domain validity. Gaps are documentation drift about the cached path and the absence of a committed re-run probe (no Bun runtime here).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Snapshots expose `stateHash` and NAV. |
| 2 | Canonical hash | [02-canonical-hash.md](02-canonical-hash.md) | `canonicalHash` = domain-prefixed SHA-256 of canonical JSON. |
| 3 | Facade hash | [03-facade-hash.md](03-facade-hash.md) | `facade.ts#stateHash` delegates to `canonicalHash`. |
| 4 | Replay timeline | [04-replay-timeline.md](04-replay-timeline.md) | Frames merge day logs, events and transcript by tick/seq/id. |
| 5 | Manifest sealing | [05-manifest-sealing.md](05-manifest-sealing.md) | `verifyRunManifest` re-hashes and runs the hub. |
| 6 | Re-run probe | [06-re-run-probe.md](06-re-run-probe.md) | Same seed/state → same canonical bytes. |
| 7 | Domain-validity gap | [07-domain-validity-gap.md](07-domain-validity-gap.md) | Hash-valid but domain-invalid state is rejected. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Golden canary pins 24 ticks; no runtime probe here. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
