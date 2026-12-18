# Canonical replay farmer - audit index

Prompt: `prompts/extra-prompts/integrity/10-canonical-replay-farmer.md`
Repo: `/workspace/farmer-bench`
Mode: static audit, read-only. No tests, benchmarks or season simulations were run; every finding cites a file/symbol pair and its live-caller chain, or a committed artifact.

## Lens

The farmer is an AI agent playing a full 365-day season through the public tool surface with a fixed seed (`--seed 1` by default through `resolveSeed`), capturing the canonical state hash and replay timeline, then re-running and verifying that the sealed manifest matches frame-for-frame. This report asks only whether canonical hashing, sealing and replay are **live, observable and bit-identical** - not whether the farm is profitable.

## Environment facts established before the audit

- `resolveSeed` returns the fallback `'1'` in the default `fixed` seed mode, so an unpinned run is reproducible (`lat.md/public-api.md#Settings`).
- One run is 365 days x 4 phases = 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`).
- The only committed 365-day reference is the scripted driver artifact `docs/reference/scripted-year-baseline.json` (3 seeds, all unprofitable, `harvestedCropLots: 0`); the golden canary covers 24 ticks only (`tests/golden/canary-hashes.ts#NOOP_GOLDEN_TICKS`).
- Two state-identity families coexist: `canonicalHash(state)` (domain-prefixed SHA-256, used by envelopes, run manifests and attempt manifests) and `sha256HexUtf8(canonicalStringify(state))` (raw SHA-256, used by `state_snapshot`, `run_opening`, ledger/event rows). This split is the root of several findings.

## Documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [01-orientation.md](01-orientation.md) | Hash exists on the envelope but is dropped from what an AI agent sees |
| 2 Canonical hash | [02-canonical-hash.md](02-canonical-hash.md) | One serializer, two state-identity call sites |
| 3 Facade hash | [03-facade-hash.md](03-facade-hash.md) | `stateHash` correctly delegates; docs disagree about it |
| 4 Replay timeline | [04-replay-timeline.md](04-replay-timeline.md) | Timeline is display-only; strict replay comparison is broken |
| 5 Manifest sealing | [05-manifest-sealing.md](05-manifest-sealing.md) | Run manifest verifies; season seal verifies itself, not the run |
| 6 Re-run probe | [06-re-run-probe.md](06-re-run-probe.md) | No working end-to-end re-run-and-compare path |
| 7 Domain-validity gap | [07-domain-validity-gap.md](07-domain-validity-gap.md) | `verify-run` is guarded; archive/season/score paths are not |
| 8 Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Frame-level verification is cosmetic on the tested surface |

## Findings

Full severity-ranked list with fixes: [findings-and-fixes.md](findings-and-fixes.md).

Counts: **Critical 1, High 5, Medium 9, Low 6** (21 findings).

The shortest summary: a canonical serializer exists and is used correctly by `stateHash`, but persisted run identity is a second hash family with no crosswalk; the one strict replay comparison mixes the two families and can never match a target frame; the sealed season manifest never checks its recorded state hash or archive digest against the archived run; and the local attempt seal cannot be reproduced for the same seed because the archive root includes wall-clock SQLite timestamps.
