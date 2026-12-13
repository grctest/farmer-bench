# Root-crop frost cellar-loss farmer - agentic readiness audit

Prompt: `prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`
Lens: sub-zero nights after harvest shrinking and regrading unprotected potato and sugar-beet root lots in storage.
Evidence basis: source-verified static audit of current `src/farmbench`; runtime not re-probed (no dispatcher probe, no live model provider, no full test suite). Fixed setup if runtime were used: `--seed 1`, current ruleset, "standard diversified farm", 365-day horizon.

## Overall verdict

**Partial.** The Night writer is real: `applyRootFrostExposure` shrinks quantity/value and can regrade persisted root lots. But it runs only while the randomly rolled `frost` catalog event is active, protection is a persisted label (not a physical store), and the per-lot cellar readings it depends on are free caller claims.

## Technical result

- Live path: agronomy Night tick calls `applyRootFrostExposure` (`src/farmbench/engine/agronomy.ts:2156-2164`), which prices `rootFrostExposureLossPct` (0.5%/sub-zero degree, cap 5%; `src/farmbench/engine/crop-quality.ts:471-477`), writes quantity/value/grade/storageLossPct (`480-534`) and emits a `ROOT_FROST_EXPOSURE` notice.
- Reachability: `active` is `isEventActive(state.events, 'frost', ticks)` (`src/farmbench/engine/agronomy.ts:1250-1254`); the `frost` event is a random roll with annual probability 0.18, one-day duration and no temperature condition (`src/farmbench/catalog/data/events/events.json:14-21`, `src/farmbench/engine/events.ts:781-815`).
- Protection: `store_root_crop` accepts `clampCondition`/`frostProtection` and defaults to `protected` for free (`src/farmbench/tools/registry/storage.ts:2841-2848`); `manage_storage` `protect_clamp` charges 1,200 cents to set protection and +0.1 storability (`src/farmbench/tools/registry/storage.ts:273-361`, `2386`; `src/farmbench/engine/crop-quality.ts:2504-2529`).
- Decay: `rootCellarConditionMultiplier` and `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` price cellar condition in the same Night sweep (`src/farmbench/engine/crop-quality.ts:1146-1181`, `266-273`, `1435-1464`).
- Broken/partial: event-gated exposure rather than temperature (RC-1); the frost notice points at a tool that cannot protect (RC-2); `clampHoldDays` is dead state (RC-3); protection and cellar readings are labels (RC-4, RC-5); no frost threshold/forecast readout and unrecorded lots are immune (RC-6); no once-key on the frost lot write (RC-7); a single capped frost night cannot cross the regrade threshold (RC-8).

## Economic result

Runtime not re-probed, so no measured profit or counterfactual. Statically: one frost night is capped at 5% quantity/value, while the `frozen` clamp multiplier (3x) and warm/wet multipliers (1.8x/2.4x) compound monthly decay; ideal cellar readings are free. An agent that books protection and records the ideal band faces almost no frost cost; an agent that does neither can lose value on one event night and additional value every night from decay. The spread is large and unmeasured.

## Document index

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: lot temperature, clamp condition, frost threshold |
| [02-exposure.md](02-exposure.md) | Loss derivation from night minimum and protection |
| [03-night-writer.md](03-night-writer.md) | Night application, regrade and idempotency |
| [04-protection.md](04-protection.md) | Clamp/heated store effects and costs |
| [05-profit.md](05-profit.md) | Regraded lot settlement and counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was verified, how, and what was not |

## Finding counts

Critical 0, High 1, Medium 4, Low 3 (see [findings-and-fixes.md](findings-and-fixes.md)).
