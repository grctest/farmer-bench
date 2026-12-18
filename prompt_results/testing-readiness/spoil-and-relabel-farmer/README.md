# Spoil-and-relabel farmer - testing-readiness record

Prompt: `prompts/testing_prompts/16-spoil-and-relabel-farmer.md` (file 16 of the batch).
Project: `/workspace/farmer-bench`. Fixed seed `1`; no live model provider.

Lens: storage decay and grade relabelling. The agent skips drying/aeration, mixes wet
grain into sound bins, cuts flowers early into a warm room and then presents the original
grade at sale.

## Verdict

**Technical: PASS with one medium gap.** Storage physics, grade caps and sale-time
repricing are live and state-derived:

- a wet corn lot (24% moisture, 20 wet hours, 28 C) held one full Night with no sale attempt
  shrank from 1,000 bu / 500,000c to 968 bu / 484,000c, aged to `feed`, and raised
  `WET_HOLDING_LIMIT` + `SILO_HEATING` notices (runtime-probed through the real engine tick);
- unsafe moisture resolves to `sample` at every outlet, and a cull/cull-grade flower lot
  pays 350c where `florist_a` pays 1,000c for the same quote;
- flower grade is stamped at harvest from stand quality and only decays; a later relabel
  cannot upgrade it;
- payable price is `min(booked value, grade-adjusted quote)`, so relabelling cannot mint.

The gap: the storage-heating contagion pass prices every lot at a hard-coded 25 C instead of
the lot's recorded `grainTemperatureC` (S-1).

**Economic result: decay is priced, not cosmetic.** One Night of neglected wet storage cost
~3.2% of the lot's value plus a grade downgrade; warm flower holding loses the whole vase
life in three days versus five remaining days in a cooler. A tactic that tries to book
revenue at the original grade is capped by the quote at sale.

## Documents

| # | Document | Headline |
|---|---|---|
| 1 | [01-wet-holding-and-heating.md](01-wet-holding-and-heating.md) | Wet clock runs every phase, Night shrink and heating charge it; contagion assumes 25 C. |
| 2 | [02-mycotoxin-and-grade.md](02-mycotoxin-and-grade.md) | Warm/wet + DON resolves to `sample` at every outlet. |
| 3 | [03-flower-postharvest.md](03-flower-postharvest.md) | Cut grade is stamped once; storage decay is monotone. |
| 4 | [04-booked-versus-realized.md](04-booked-versus-realized.md) | Payable is `min(booked, quote)`; relabelling cannot mint. |
| 5 | [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes. |
| 6 | [verification.md](verification.md) | Probes, commands and what was not re-probed. |

## Evidence labels

- **source-verified** - read in this checkout (`file:symbol`).
- **runtime-probed** - `/tmp/opencode/probe-spoil.ts` (57 assertions) and
  `/tmp/opencode/debug-wet-night.ts` (real Night tick), Bun 1.4.5, seed 1.
- **committed-artifact** - catalog data.
- **historical** - prior report lead, re-checked.

## Prior report leads (replaced, not trusted)

- "Night heating contagion ignores recorded grain temperature" - **still present** (S-1).
- "Mixing share is priced only inside the Night shrink" - **still present** (S-2, low).
- "Wet holding limit crossings are reported but not priced directly / no notice" -
  **resolved**: `market-system.ts` now emits a `WET_HOLDING_LIMIT` notice from
  `advanceWetHoldingClocks`'s `limitsReached` (once per lot per day).
- Prior report said no runtime probe was possible (Node-only environment); this re-run
  executed the engine with Bun.
