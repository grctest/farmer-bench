# Findings and fixes — pasture-grazing-lease-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F1

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Stocking density aggregates every leased field's `pastureAcres` (`engine/livestock-tick.ts`), but `pastureIntake` selects only the FIRST eligible field (`fields.findIndex` at `engine/livestock-tick-helpers.ts:139-142`). With several leased fields, intake understates supply while all acres dilute density, so overstocking penalties and feed sufficiency disagree.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** In `engine/livestock-tick-helpers.ts#pastureIntake`, iterate all fields with `pastureAcres>0 && forageKgHa>0`, debit proportionally, and return summed per-head intake against one canonical field list for density.

**Positive regression (proposed).** Two leased fields of 100 acres each feed the herd proportionally and density reflects 200 acres.

**Negative regression (proposed).** Graze with two leased fields; only the first is debited while density uses both.

### F2

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `lease_pasture` returns `ignoredArgs` listing `rateCentsPerAcre`/`rateCentsPerAum`/`animalUnitMonths` (`tools/registry/leases.ts:976-979`) although those inputs are clamped and used to compute rent and AUM (`:1050-1053`, `:1094`). The agent is told its priced inputs were discarded when they were honored within bands.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Build `ignoredArgs` from actually-unused keys only; report effective rate/AUM values and clamped `animalUnitMonths` in `data`.

**Positive regression (proposed).** Result distinguishes clamped-but-honored inputs from truly ignored ones.

**Negative regression (proposed).** Pass a rate above the published band; today the result lists it as ignored though a clamped rate was charged.

### F3

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `establish_paddock` generates ids from `paddocks.length+1` (`tools/registry/housing.ts:822`) while `establishPaddock` throws a `TypeError` at the 64-paddock cap (`engine/housing.ts:403-404`) rather than returning a domain `RECORD_CAP_EXCEEDED` code; the 65th create faults instead of failing safely. `establish_paddock` is a real public tool — no creation alias is missing.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Check the cap in `engine/housing.ts#establishPaddock` and return a domain `RECORD_CAP_EXCEEDED` result before mutation (or pre-check in the tool handler); use a monotonic suffix for ids.

**Positive regression (proposed).** 65th paddock creation returns a specific, non-destructive result code.

**Negative regression (proposed).** Establish 64 paddocks; the 65th currently throws a TypeError.

Severity tally (open): Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/grazing.ts` (current owner of grazing allocation).
Changed files: `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/registry/leases.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — pasture and grazing-lease farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F1 | Medium | OPEN (source-verified) | Stocking density aggregates every leased field's `pastureAcres` (`engine/livestock-tick.ts`), but `pastureIntake` selects only the FIRST eligible field (`fields.findIndex` at `engine/livestock-tick-helpers.ts:139-142`). With several leased fields, intake understates supply while all acres dilute density, so overstocking penalties and feed sufficiency disagree. | In `engine/livestock-tick-helpers.ts#pastureIntake`, iterate all fields with `pastureAcres>0 && forageKgHa>0`, debit proportionally, and return summed per-head intake against one canonical field list for density. | Two leased fields of 100 acres each feed the herd proportionally and density reflects 200 acres. | Graze with two leased fields; only the first is debited while density uses both. |
| F2 | Medium | OPEN (source-verified) | `lease_pasture` returns `ignoredArgs` listing `rateCentsPerAcre`/`rateCentsPerAum`/`animalUnitMonths` (`tools/registry/leases.ts:976-979`) although those inputs are clamped and used to compute rent and AUM (`:1050-1053`, `:1094`). The agent is told its priced inputs were discarded when they were honored within bands. | Build `ignoredArgs` from actually-unused keys only; report effective rate/AUM values and clamped `animalUnitMonths` in `data`. | Result distinguishes clamped-but-honored inputs from truly ignored ones. | Pass a rate above the published band; today the result lists it as ignored though a clamped rate was charged. |
| F3 | Low | OPEN (source-verified) | `establish_paddock` generates ids from `paddocks.length+1` (`tools/registry/housing.ts:822`) while `establishPaddock` throws a `TypeError` at the 64-paddock cap (`engine/housing.ts:403-404`) rather than returning a domain `RECORD_CAP_EXCEEDED` code; the 65th create faults instead of failing safely. `establish_paddock` is a real public tool — no creation alias is missing. | Check the cap in `engine/housing.ts#establishPaddock` and return a domain `RECORD_CAP_EXCEEDED` result before mutation (or pre-check in the tool handler); use a monotonic suffix for ids. | 65th paddock creation returns a specific, non-destructive result code. | Establish 64 paddocks; the 65th currently throws a TypeError. |

## Now-fixed / resolved since the 2026-11-28 snapshot
None confirmed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
