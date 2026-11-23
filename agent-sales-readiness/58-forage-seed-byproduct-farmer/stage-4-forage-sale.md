# Stage 4 — Forage sale

The agent calls `sell_forage` through the dispatcher and needs the engine-derived quote to be authoritative and a caller-supplied price rejected. This stage is **the one part that genuinely works**: the tool is exposed, reachable, settles real cash, and ignores caller prices. The only defect is that its RFV input is inert (Stage 3), so it pays a flat catalog price.

## What works

- `sell_forage` is registered in `marketsToolEntries` at `src/farmbench/tools/registry/markets.ts:945-1029` (order 51.9, domain `markets`, phase `M/A/E`), the group is spread into `TOOL_REGISTRY` (`registry.ts:63,143`), and `invokeToolCore` resolves tools generically via `findTool(name)` (`dispatcher.ts:881,937`). Probe: `sell_forage registered: true, domain: markets, phase: M/A/E`.
- Validation is sound: product must be `hay`/`silage` (`:953-960`), quantity positive and finite (`:961-976`), a matching inventory lot with sufficient quantity must exist (`:977-993`), and a catalog price must be found (`:994-999`). Probe: `sell_forage(seed-corn)` → `VALIDATION_ERROR { reason: 'product must be hay or silage' }`.
- **Caller-supplied prices are rejected/ignored.** The handler never reads any price argument; it derives `pricePerKg` from the catalog base price and RFV factor (`:994-1004`) and reports the effective price. Probe: supplying `priceCentsPerKg:9999` produced `priceCentsPerKg:18, revenueCents:1800, callerPriceIgnored:true`. A caller cannot mint cash by inflating the price.
- Settlement is real: `sellSpotLot` (`:1005-1015`; engine `markets.ts:376-494`) debits `cash`, reduces inventory quantity and book value, and posts an 8-line balanced ledger crediting `crop_sales`. Probe: `ok:true, code:OK, revenueCents:1800`. [[lat.md/events-markets#Markets and prices]] [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- **Engine quote is authoritative but RFV-blind.** `pricePerKg = catalogPrice * clamp(testedRfv ?? 100 / 100)` (`markets.ts:1000-1004`); because the inventory lot never carries `testedRfv`, the multiplier is always 1.0 (Stage 3/F-01). The agent's lab investment cannot improve the quote.
- **Silage is priced at 6 ¢/kg** (`feed.json:183-189`) with the same flat multiplier; the same RFV gap applies.
- No channel/delivery path is offered on `sell_forage` (unlike `sell_spot`'s `scheduleHaul`), so hay has no buyer-standing or freight dimension — the persona cannot build buyer reputation through forage. [[lat.md/marketing-channels]]

## How to fix

- Fix the RFV data seam in Stage 3 so `lot.testedRfv` is populated; no change to the quote formula is needed once the field is live.
- Optionally accept a `channel` argument and route through `market-channels`/buyer-standing logic so forage sales can affect buyer reputation, consistent with the advertised marketing channels.

## Evidence

Source-verified: `markets.ts:945-1029`; `engine/markets.ts:376-494`; `registry.ts:63,143`; `dispatcher.ts:881,937`; `feed.json:165-195`. Probe (seed 1): registered true; `ok:true code:OK priceCentsPerKg:18 revenueCents:1800 callerPriceIgnored:true`; `sell_forage(seed) VALIDATION_ERROR product must be hay or silage`. Probe executable only via `./node_modules/.bin/bun` with `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe`; shared-mount EIO risk recorded in README.
