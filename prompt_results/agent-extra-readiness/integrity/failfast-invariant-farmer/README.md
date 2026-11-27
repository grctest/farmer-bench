# Fail-fast invariant farmer — readiness audit index

Audited the narrow systems lens: **does every mutation boundary funnel through the fail-fast invariant hub?** Persona: a fixed-seed (`--seed 1`) agent issuing work orders/sales through tools, driving Night, and reloading persisted state — no internals, no hand-edited state files, no live model provider.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/`.
- **Runtime-probed** = probes I actually ran:
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-hub bun /tmp/opencode/fb-probes/probe-hub-committed.ts` → `/tmp/opencode/fb-probes/out-hub.json` (invalid cash state through session/tool/Night).
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-integ2 bun /tmp/opencode/fb-probes/probe-integ.ts` → `out-integ.json` (direct hub throws for duplicate ids, negative cash, cash/ledger mismatch, fractional inventory).

## Stage documents

1. [Orientation](01-orientation.md)
2. [Tool commit boundary](02-tool-commit-boundary.md)
3. [Night tick boundary](03-night-tick-boundary.md)
4. [Canonical envelope construction](04-canonical-envelope.md)
5. [Persisted read boundary](05-persisted-read-boundary.md)
6. [Delegated validators](06-delegated-validators.md)
7. [Fail-fast enforcement](07-fail-fast-enforcement.md)
8. [Evidence and settlement](08-evidence-and-settlement.md)

## Verdict

**BROKEN at one boundary.** The hub is comprehensive on Night ticks, effect application, scheduler completion, run creation and persisted reads — but **not on tool commits**. Canonical-envelope helpers named in the docs have no live callers. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **High** — `invokeToolCore` commits `result.state` without calling the hub; probe shows an invalid cash/ledger state survives a mutating tool and throws only at Night.
2. **High** — `state/canonical.ts#toCanonical`/`#parseCanonicalEnvelope` and the model-canonical wrappers have no callers; boundaries use `core/canonical.ts#canonicalStringify`.
3. **Medium** — `endPhase` validation is conditional (`facade.ts:301-307`); hub coverage depends on phase/flags rather than being unconditional at every commit.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/invariants.md#Invariant hub:9-16`, `lat.md/state-model.md#Canonical envelopes:15-22`, `lat.md/error-model.md`, `lat.md/engine-support.md`.
