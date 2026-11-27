# Safe-integer quantity farmer — readiness audit index

Audited the narrow systems lens: **does every inventory quantity and money field stay a non-negative safe integer?** Persona: a fixed-seed (`--seed 1`) agent buying/selling lots in kg, t and cwt, converting units and applying per-acre rates; no hand-edited state, no live model provider.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/`.
- **Runtime-probed** = probes I actually ran:
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-integ2 bun /tmp/opencode/fb-probes/probe-integ.ts` → `/tmp/opencode/fb-probes/out-integ.json` (unit conversions, hub throws, lot quantities).
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-hub bun /tmp/opencode/fb-probes/probe-hub-committed.ts` → `out-hub.json` (tool-commit boundary).

## Stage documents

1. [Orientation](01-orientation.md)
2. [Unit conversion](02-unit-conversion.md)
3. [Rate application](03-rate-application.md)
4. [Money postings](04-money-postings.md)
5. [Guard invocation](05-guard-invocation.md)
6. [Hub assertion](06-hub-assertion.md)
7. [Long-season accumulation](07-long-season-accumulation.md)
8. [Evidence and settlement](08-evidence-and-settlement.md)

## Verdict

**PARTIAL.** Core inventory quantities and money are safe integers and the hub rejects fractional lots, but the documented guard is not the hub authority, and `postharvest.processedKg` is validated only for finiteness/non-negativity. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **Medium** — `assertSafeInteger` has no hub caller; `assertNonNegative` uses raw `Number.isSafeInteger` checks.
2. **Medium** — `invariants-extra.ts:134-140` allows fractional `postharvest.processedKg` (finite, ≥0 only).
3. **Low** — tool commits bypass the hub, so a fractional value written mid-day survives until the next tick.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/core-primitives.md#Money and rounding:17-24`, `#Units:25-32`, `lat.md/invariants.md#Invariant hub:9-16`, `lat.md/finance.md`, `lat.md/engine-support.md`.
