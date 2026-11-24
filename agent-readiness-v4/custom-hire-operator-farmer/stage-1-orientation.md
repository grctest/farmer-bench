# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.1 asks for `get_contractor_rate`, `get_community`, `get_reputation`, `get_machinery_status`, `get_profit_levers` and contractor quote/capacity visibility.

## Current state

**Works (source-verified, runtime not re-probed).** `get_contractor_market` publishes eight weeks of quotes plus `contractorScore` and `cancellationPct` (`src/farmbench/tools/registry/machinery.ts:845-882`); `get_machinery_status` embeds adjusted quotes (`:187-236`); `get_competitors` publishes seeded contractor capacity; `get_profit_levers` lists `custom_work` and `custom_capacity` (F10). `get_contractor_rate` remains a thin caller-fed calculator (v3 residual).

**Broken/missing.** NEW-2: `get_contractor_market` returns raw base quotes (`:856-868`) while the booking path applies reputation/drawdown adjustments (`:212-224`, `:1182-1184`), so the read can show capacity/rate the agent cannot actually book. N2 residual: the NPC competitor arena is empty on the plain opening.

## Fix

Apply `contractorAdjustedRemainingPct` in the read tool and report the adjusted values. Exact fix in `findings-and-fixes.md`.

## Verdict

Orientation surface is rich but its quote read and booking write disagree after a booking.
