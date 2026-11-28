# Verification — Wind turbine site (`wind`)

Verdict: **Partially functional**. Technical support: A `wind` site is catalog-backed, converted with the same guards, generates from capacity × PR × 8760 × a state-derived wind multiplier (not the solar helper), settles once per year with a floor and caller-proof export, and is disclosed in status. No decommission discharge exists; published regime multipliers affect generation indirectly through daily wind.. Economics: 1,400,000¢/acre capital, 160,000¢/acre reference revenue, 6 kW/acre at PR 0.35 and 8¢/kWh are source-verified; no fixed-seed payback was run..

## Method

1. Read the prompt end to end, then read current `lat.md/` design docs and root `README.md`/`CHANGELOG.md` as the implementation map.
2. Adopt the persona and record seed/ruleset/scenario/horizon (below).
3. Re-derive reality from `src/` by direct reads: catalog rows → registry/availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
4. Search for live callers of every named helper before calling any mechanic dead.
5. Compare each prior finding in this folder with current source; keep, revise, or mark resolved.
6. Rewrite every deliverable in this folder; change nothing outside it.

## Persona record and evidence classes

- Seed/ruleset/scenario/horizon: `fixed seed not executed (source-only)` / `current working-tree src/ + lat.md/ implementation map` / `agent converts one empty field to a metered wind site and settles one year` / `365-day season plus a second year for settlement persistence (not run)`.
- **source-verified**: claim read directly from current `src/` in this pass (primary class for every finding).
- **committed-artifact**: the pre-existing documents in this folder, used only to preserve finding IDs and locate probes; dated, not proof of current behavior.
- **runtime-probed**: none. No minimal fixed-seed public-dispatcher probe was run because no explicit operator authorization was given.
- **historical**: prompt premises that predate current source (e.g., a crop absent when the prompt was authored but present now).

## What was deliberately not run

- `bun test` and the full check chain (explicitly excluded by the prompt).
- Live model provider or full 365-day seasonal simulation; therefore no claim of runtime success, crop profitability, or deterministic seed outcome is made.
- Any change to source, tests, catalog, configuration, prompts, golden/reference artifacts, `lat.md/`, or folders outside the eight assigned deliverable folders.

## Verification notes specific to this entity

- The wind branch at diversified-enterprises.ts:797-800 was checked directly; the solar helper is not credited for wind.
- Regime ordering was not counterfactually executed; it is inferred from the appliedWind formula and the clamp.

## Source-derived conclusions that do not require runtime

- Catalog membership, constant magnitudes, exported-vs-private helpers, presence/absence of live callers, and guard ordering are decidable from source alone.
- Whether a dispatcher path actually succeeds, whether a fixed seed is profitable, and whether a rejection code is returned at runtime are **not** established here.

## Deliverables rewritten in this pass

- README.md, findings-and-fixes.md, verification.md, and one document per section-3 stage listed in the README index.
