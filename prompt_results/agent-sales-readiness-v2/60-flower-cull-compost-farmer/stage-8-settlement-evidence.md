# Stage 8 — Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

## Status

**Sound bunch value lands; cull value does not land anywhere (no compost/waste effect),
and the 365-day season was not run (blocker).** The honest-vs-forged paired run shows the
sound sale is real and caller-input-resistant. The cull path is economically inert except
for a conditional mint defect.

## Probe

- Seed: `--seed 1`, plus a seed-2 direction check.
- Commands:
  - `bun /tmp/flower_audit_probe.ts` (`sound_honest_seed1`, `sound_forged_seed1`,
    `cull_channel_after_cooler_seed1`, `donate_cull_seed1`,
    `one_night_with_cull`)
  - `bun /tmp/seed2_probe.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts`
    (paired honest/forged diff)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe4.ts`
    (seed 2 direction)
- Observed ledger deltas (seed 1, starting cash 10,000,000 c):
  - Honest sound sale (`florist_c`, 50 bunches, cooler held): build `-400,000`; sale
    `revenueCents: 27,650`, `labourCents: 3,000`; final cash `9,624,650`; inventory
    `100 → 50`; buyer standing `florist_direct: 50 → 48`.
  - Forged sound sale (price 999,999, grade `florist_a`): identical final cash
    `9,624,650`, identical inventory, identical standing; effect zero; the forged keys
    are echoed as `ignoredArgs: ["priceCentsPerUnit","price","grade"]`.
  - Genuine cull lot on `flower_cull`: build `-400,000`, sale `UNSOUND_LOT`
    (`payableCents: 0`), final cash `9,600,000`, inventory `100` intact, standing
    unchanged; no wasted duty.
  - Cull donation: cash `-2,500` disposal, standing unchanged `{}`.
  - One Night with vs without a cull lot: identical cash delta (`-140,653`), no waste
    state change.
  - Cull-snapshot / sound-stamp mint probe: sale `+7,950`, inventory `100 → 50`.
  - Seed 2: sale at 553 c/bunch and `+24,650` sale cash; cull channel `UNSOUND_LOT`.
- Receivables: unchanged (`0`) in every scenario. NAV delta was recorded by the paired
  probe as `0` for the closed refund probes; the sound sale's NAV delta is dominated by
  the cooler build and is not the value carrier here.

## Source symbols inspected

- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` (808),
  `#flowerEnterpriseObservation` (944), `#disposeFlowerLot` (695)
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (645)
- `src/farmbench/engine/scoring.ts` (NAV / terminal)
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (499; settlement 1305)
- `src/farmbench/tools/registry/community.ts#donate` (1415)
- `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (487)
- `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`

## What works

- A sound bouquet really settles: cash moves, inventory is debited, and buyer standing
  updates; the honest and forged runs are identical.
- Booked value cannot lift a zero quote; caller price aliases are ignored.
- Disposal via `disposeFlowerLot` really costs cash (25 c/bunch) and removes inventory.
- The cull share is computed and published in the enterprise budget/observation
  (`cullBunches`, `cullSharePct`).

## What is broken / missing

- Cull flowers produce no real settlement effect: no compost debit, no waste duty, no
  standing hit. The only "value" is the paid disposal loss when some other path touches
  the lot.
- The conditional mind defect (F4) can pay cash for cull content.
- **Blocker:** the full 365-day season loop was not executed (time-capped per the
  operational instruction). The per-stage dispatcher probes above cover the settlement
  mechanics, but no end-to-end 365-day cash/NAV trajectory was produced; this remains a
  gap to close before ranking the lane.

## Fix

At minimum wire a real cull disposal/waste or compost effect (F2/F3) and a zero-cash
cull pricing rule (F5). Then run a fixed-seed 365-day season once the loop is fast enough
and record the cash/NAV trajectory.
