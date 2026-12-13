# Stage 2 - Exposure

Stage question: does `rootFrostExposureLossPct` derive loss from the night's minimum temperature and whether the lot is protected?

## What works

- The helper is explicit and bounded: zero for a protected clamp or a non-freezing night, otherwise `clamp(-tMinC * 0.005, 0, 0.05)` - 0.5% per sub-zero degree, capped at 5% per night (`src/farmbench/engine/crop-quality.ts:471-477`).
- `applyRootFrostExposure` applies it only to root weight lots - product id containing `potato`/`sugar_beet` in `cwt`/`t`/`short_ton` (`src/farmbench/engine/application-constraints.ts:1925-1958`) - skips lots whose clamp is `protected`, and carries the realized loss into a `ROOT_FROST_EXPOSURE` notice (`src/farmbench/engine/crop-quality.ts:491-533`).
- Non-finite or warm temperatures return zero, so a missing reading cannot mint a loss (`471-477`, `491-493`).
- The notice message states the loss percentage, the actual minimum temperature and the remedial hint ("re-clamp or sell before further loss", `511-513`).

## What is broken or missing for an AI agent

- **The physical trigger is not the temperature.** The Night call passes `active: frost`, where `frost = isEventActive(state.events, 'frost', ticks)` (`src/farmbench/engine/agronomy.ts:1250-1254`, `2157-2160`). The `frost` event is rolled per tick from an annual probability of 0.18 with a 4-tick (one-day) duration and no temperature condition (`src/farmbench/catalog/data/events/events.json:14-21`; roll at `src/farmbench/engine/events.ts:781-815`). Consequences:
  - A real sub-zero night with no rolled event applies nothing. With an annual probability of 0.18, roughly four in five years have no frost event at all, and many event days fall in warmer months where the day minimum stays above 0 C.
  - A frost event on a mild day applies nothing, because `tMinC >= 0` short-circuits.
  - The agent can force the flag by staging the event through `arm_disaster_campaign` with `eventId` on a future day (`src/farmbench/tools/registry/events.ts:256-305`; `src/farmbench/engine/events.ts:364-390`), which makes the mechanic reachable but turns exposure into a scripted event rather than a weather consequence. The staging path for a single event charges no retainer (only the compound-campaign path charges `DISASTER_CAMPAIGN_ARMING_COST_CENTS`, `src/farmbench/engine/events.ts:683`, `704`).
  - The agent also cannot tell from the notice or readout whether a coming sub-zero night will be priced, because the gate is invisible in every readout (RC-1, RC-6).
- **The temperature is regional, not the store's.** The call passes the farm-level `weather.tMinC` (`src/farmbench/engine/agronomy.ts:2158`), even though field-level microclimate exists (`src/farmbench/engine/weather.ts:847-900`) and the lot carries its own recorded cellar temperature. A heated store at +7 C still takes the regional frost loss when the event fires; an unheated cellar records +7 C for free and skips nothing in the frost step but pays less decay (RC-4, RC-5).
- **Protection is checked as a label only.** `protected` is the sole skip; a lot labelled `frozen` takes the frost loss and the 3x decay multiplier at the same time (`src/farmbench/engine/crop-quality.ts:498`, `1443-1446`).

## Verdict

The formula is sound and the write is bounded, but the trigger is a random event flag, not the sub-zero night the lens models. The old prompt-context note "Night exposure shrinks quantity/value and regrades persisted lots" is accurate as far as the writer goes; the reachability defect remains.
