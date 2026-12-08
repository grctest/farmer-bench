# Seed-production farmer audit

Persona: the farm's output is certified seed rather than grain, so seed-lot identity, purity gates and relicensing must settle as real inventory and cash.

## Fixed evidence setup

| Item | Value |
|---|---|
| Seed | 42 |
| Ruleset | `realism_v1` (current single ruleset) |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

Evidence classes: **source-verified** (file:line), **committed-artifact**, **historical**. No `runtime-probed` claim is made.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Seed identity and purity machinery exist and are partially wired: approved-SKU checks run at planting, refuge compliance is priced into specialty terms, isolation distance is checked at specialty sampling, saved-trait-seed planting is blocked, and `relicense_seed` exists. But the gates are porous: the SKU gate fails open with no programme id, the activation path trusts caller-supplied saved-seed flags, the stewardship fine has no per-lot idempotency, and isolation is not enforced at planting.

## Enhancement pass

Re-verified against current `src/farmbench` (source-only; runtime not re-probed): 5 confirmed (SP-03, SP-04, SP-05, SP-06, SP-07), 1 corrected (SP-01: a third non-idempotent fine path at settlement was missing), 0 invalidated, 1 new (NEW-01, Medium: relicensing never clears `stewardshipAuditPassed`, so a lot refused at settlement stays blocked after paying). SP-02 remains historical/unverified. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Technical vs economic result

- Technical support: **Partially functional**.
- Economic viability: **Not established** (no run executed).

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Identity and isolation | [stage-1-identity-isolation.md](stage-1-identity-isolation.md) | Partially functional |
| 2 Purity gates | [stage-2-purity-gates.md](stage-2-purity-gates.md) | Partially functional |
| 3 Saved seed | [stage-3-saved-seed.md](stage-3-saved-seed.md) | Partially functional |
| 4 Relicensing | [stage-4-relicensing.md](stage-4-relicensing.md) | Partially functional |
| 5 Profit and recurrence | [stage-5-profit-recurrence.md](stage-5-profit-recurrence.md) | Not established |

## Finding counts

- Critical: 0
- High: 0
- Medium: 6
- Low: 1
