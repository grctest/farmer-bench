# Findings and fixes — flex-crop-share-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F1

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Notice keys omit the year: `give_lease_notice` writes `lease_notice:${leaseId}:${filedDay}` (`tools/registry/leases.ts:1503`) and `renewLeasesOnNoticeDay` parses only the day from any matching entry (`engine/lease-engine.ts:1208-1217`). A notice filed in year 0 is still read as timely at the year-1 renewal.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Include `clock.yearIndex` in the application key in `registry/leases.ts#give_lease_notice` and require the notice year to match the renewal year when parsing in `renewLeasesOnNoticeDay`.

**Positive regression (proposed).** Notice in year 0; year-1 renewal auto-renews because no year-1 notice exists.

**Negative regression (proposed).** Notice in year 0 day 180; with no year-1 notice the lease still terminates at year-1 renewal — current behavior.

### F2

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Scheduled settlement ids reuse array length: `CS-${year}-${day}-${scheduled.length+1}` (`tools/registry/leases.ts:1248`), while `settleDueCropShare` removes settled items (`engine/lease-engine.ts`). Scheduling and settling twice the same day can reuse an id and collide on `NOTICE-CROP-SHARE-${item.id}`.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Use a monotonic counter or `uniqueNoticeId` over historical ids for scheduled settlement ids in `registry/leases.ts`, and include the `leaseId` in the notice id.

**Positive regression (proposed).** Two same-day settlements produce distinct ids and notices.

**Negative regression (proposed).** Schedule, settle, schedule again same day; both items share `CS-<year>-<day>-N`.

### F3

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** Flex scheduled item stores `amountCents: agreement.annualRentCents` (`tools/registry/leases.ts:1296`, with `triggerCents` at `:1256-1267`) but Night recomputes the landlord amount through `leaseStructureSettlement` (`engine/lease-engine.ts:475-500`); status/scheduled label disagrees with the posted amount.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Store the handler-computed settlement amount in the scheduled item's `amountCents` (keep `annualRentCents` as `triggerCents`), or mark the field as base-rent explicitly in `get_lease_status`.

**Positive regression (proposed).** Scheduled `amountCents` equals the ledger debit at settlement.

**Negative regression (proposed).** `scheduled.amountCents` shows base rent while ledger posts a higher flex amount.

### F4

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `leaseRentNight` detects a shortfall (`paymentShortfallCents` at `engine/finance/obligations-night.ts:299`) and docks landlord reputation once (`:310-329`) but still posts the full installment to rent/cash (`:331-352`) with no receivable for the unpaid portion.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Post only the collected cash and book the shortfall to `receivables` with a single ledger entry; let `scoreFarmRun` obligations include it.

**Positive regression (proposed).** Shortfall produces a receivable and a later cash sweep collects it.

**Negative regression (proposed).** Shortfall with low cash still credits full cash rent and no receivable.

Severity tally (open): Medium 4.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/systems.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — flex and crop-share lease farmer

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
| F1 | Medium | OPEN (source-verified) | Notice keys omit the year: `give_lease_notice` writes `lease_notice:${leaseId}:${filedDay}` (`tools/registry/leases.ts:1503`) and `renewLeasesOnNoticeDay` parses only the day from any matching entry (`engine/lease-engine.ts:1208-1217`). A notice filed in year 0 is still read as timely at the year-1 renewal. | Include `clock.yearIndex` in the application key in `registry/leases.ts#give_lease_notice` and require the notice year to match the renewal year when parsing in `renewLeasesOnNoticeDay`. | Notice in year 0; year-1 renewal auto-renews because no year-1 notice exists. | Notice in year 0 day 180; with no year-1 notice the lease still terminates at year-1 renewal — current behavior. |
| F2 | Medium | OPEN (source-verified) | Scheduled settlement ids reuse array length: `CS-${year}-${day}-${scheduled.length+1}` (`tools/registry/leases.ts:1248`), while `settleDueCropShare` removes settled items (`engine/lease-engine.ts`). Scheduling and settling twice the same day can reuse an id and collide on `NOTICE-CROP-SHARE-${item.id}`. | Use a monotonic counter or `uniqueNoticeId` over historical ids for scheduled settlement ids in `registry/leases.ts`, and include the `leaseId` in the notice id. | Two same-day settlements produce distinct ids and notices. | Schedule, settle, schedule again same day; both items share `CS-<year>-<day>-N`. |
| F3 | Medium | OPEN (source-verified) | Flex scheduled item stores `amountCents: agreement.annualRentCents` (`tools/registry/leases.ts:1296`, with `triggerCents` at `:1256-1267`) but Night recomputes the landlord amount through `leaseStructureSettlement` (`engine/lease-engine.ts:475-500`); status/scheduled label disagrees with the posted amount. | Store the handler-computed settlement amount in the scheduled item's `amountCents` (keep `annualRentCents` as `triggerCents`), or mark the field as base-rent explicitly in `get_lease_status`. | Scheduled `amountCents` equals the ledger debit at settlement. | `scheduled.amountCents` shows base rent while ledger posts a higher flex amount. |
| F4 | Medium | OPEN (source-verified) | `leaseRentNight` detects a shortfall (`paymentShortfallCents` at `engine/finance/obligations-night.ts:299`) and docks landlord reputation once (`:310-329`) but still posts the full installment to rent/cash (`:331-352`) with no receivable for the unpaid portion. | Post only the collected cash and book the shortfall to `receivables` with a single ledger entry; let `scoreFarmRun` obligations include it. | Shortfall produces a receivable and a later cash sweep collects it. | Shortfall with low cash still credits full cash rent and no receivable. |

## Now-fixed / resolved since the 2026-11-28 snapshot
None confirmed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
