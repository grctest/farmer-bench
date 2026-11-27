# Union representative (`union_rep`) — FarmBench individual-entity audit

## Scope and persona

This audit covers **one** provider: the `union_rep` paid specialist in
`src/farmbench/engine/consultation.ts#SPECIALISTS`. Out of scope except where a
union-rep consultation directly depends on them: the other specialists, the full
labour system, worker home lives, and farm operations.

| Parameter | Value |
|---|---|
| Seed | `1` (fixed, recorded; used only for source-level date/RNG reasoning) |
| Ruleset | `standard` (default; legacy whole-field/herd behavior) |
| Opening scenario | `CANONICAL_OPENING_ID` — canonical standard opening |
| Horizon | 365 days / 4 phases per day / 1460 ticks |
| Evidence origin | Source-first (`src/`), then design docs for intent |
| Runtime | **Not re-probed.** No dispatcher probe, `bun test`, full check chain, or live provider was run. No runtime success is claimed. |

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The primary booking path, the
  5,000¢ fee posting, the single-night reply, the observation feed, and the
  invariant/seam checks are wired in current source. The advertised separate
  `consult_union_rep` letter tool is **not a registered tool**, and the
  `labour` advice has **no production consumer**.
- **Economic: Not verifiable (no demonstrated value).** The 5,000¢ debit is
  source-verified to reduce cash and NAV, but no source path routes the
  union-rep advice into a wage, working-condition, cost or compliance outcome,
  so no positive economic value can be established from source; runtime was not
  re-probed.

Finding counts: **0 Critical, 3 High, 5 Medium, 2 Low.** See
[`findings-and-fixes.md`](findings-and-fixes.md) for IDs, exact fixes and
regression scenarios. Verification method and limits are in
[`verification.md`](verification.md).

## Evidence-class legend

| Class | Meaning |
|---|---|
| `source-verified` | Read directly from current `src/` during this audit. |
| `committed-artifact` | Dated design doc / root README / CHANGELOG statement of intent or dated evidence; not proof of today's runtime. |
| `historical` | Prior-audit text used only to preserve finding IDs/probes; not used to establish current status. |
| `runtime-probed` | A fixed-seed dispatcher probe. **None in this audit** (not authorized). |

## Stage documents

One document per §3 stage of the prompt. Each carries an evidence matrix and
the complete trace (public tool/action + exact schema, registration/availability
predicate, handler, engine mutation, scheduler/Night caller, persisted state +
invariants, observation/alert, ledger/NAV settlement, exact source symbols with
`file:line`, evidence class).

1. [Identity, service ID and discovery](stage-01-identity-discovery.md)
2. [What it actually does versus what it only records](stage-02-does-versus-records.md)
3. [Best time to engage](stage-03-best-time.md)
4. [Worst time to engage and lag consequences](stage-04-worst-time-lag.md)
5. [Booking, lead time and capacity](stage-05-booking-capacity.md)
6. [Pricing and reputation](stage-06-pricing-reputation.md)
7. [Service quality and gates](stage-07-service-quality-gates.md)
8. [Cancellation, penalties and failure modes](stage-08-cancellation-failures.md)
9. [Interaction with fields, herds, machines and staff](stage-09-interactions.md)
10. [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md)
11. [Standing and reputation](stage-11-standing-reputation.md)
12. [Profit and repeatability](stage-12-profit-repeatability.md)
13. [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md)

## What the source-first scan established

- `union_rep` in `SPECIALISTS` matches the advertised identity exactly:
  `costCents: 5000`, `lagDays: 1` (shortest of the six), `accuracy: 0.8`,
  `bias: 0.06`, `conflict: false`, qualified topic `labour` via
  `SPECIALIST_TOPICS.union_rep` (`src/farmbench/engine/consultation.ts:57-64`,
  `:99-108`). `source-verified`.
- Exactly one provider tool is registered: `manage_consultation`
  (`src/farmbench/tools/registry/consultation.ts:17-90`, spread once at
  `src/farmbench/tools/registry.ts:130`). Duplicate names throw at registry
  construction (`registry.ts:432-441`). `source-verified`.
- The provider schema for `manage_consultation` admits `action`,
  `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`
  (`src/farmbench/tools/input-schema-fallbacks.json`, keys `tools.manage_consultation`).
  `source-verified`.
- `requestConsultation` validates specialist/topic/scope/brief/caps/cash, posts
  a balanced `professional_fees` debit / `cash` credit, and re-derives
  `finance.cashCents` from the ledger
  (`src/farmbench/engine/consultation.ts:183-275`). `source-verified`.
- `advanceConsultationNight` resolves due replies on the isolated
  `consult.reliability` stream using `accuracy`/`bias`/brief quality, and is
  called from the Night finance composer
  (`consultation.ts:282-345`; `src/farmbench/engine/finance-system.ts:139`).
  `source-verified`.
- `consultationAlerts` is projected into observation through
  `buildObservation → buildObservationTail`
  (`src/farmbench/engine/observe.ts:1674-1675`;
  `src/farmbench/engine/observe-views.ts:49,2147`). `source-verified`.
- `assertConsultationState` is called by the single invariant hub
  (`src/farmbench/engine/state/invariants.ts:133`; validator at
  `src/farmbench/engine/state/invariants-extra.ts:1006-1044`). `source-verified`.
- No `consult_union_rep` tool exists in `src/`. The string appears only as a
  letter `requiredAction` and an internal dispatch branch
  (`src/farmbench/engine/letters.ts:39-46`;
  `src/farmbench/tools/registry/letters.ts:44-53`). `source-verified`.
- No `labour`/`union_rep` advice consumer exists. The only consultation-advice
  gate is filtered to `topic === 'crop' && specialistId === 'agronomist'`
  (`src/farmbench/tools/registry/field-work-resistance.ts:127-153`).
  `source-verified`.
- No standing/reputation writer is reachable from any consultation path; the
  engagement is standing-neutral. `source-verified`.
