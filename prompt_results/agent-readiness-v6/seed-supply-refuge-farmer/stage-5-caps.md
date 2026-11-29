# Stage 5: Caps — seed-supply-refuge-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Stock caps + quantity validation | source-verified |
| Reachable | Safe-integer quantities | source-verified |
| Executed | `INPUT_STOCK_CAPS` enforced at order | source-verified |
| Effective | On-hand + incoming counted; no caller override | source-verified |
| Observable | Stock/displays published | source-verified |
| Settled | Ledger agreement | source-verified |
| Repeatable | Buffer/hoarding bounded | source-verified |

## Trace (source-verified)

Category stock caps, positive safe-integer quantities and on-hand-plus-incoming accounting are enforced; caller-supplied stock overrides are ignored (SS-04 closed).

## Positive path

An order within cap is accepted and counted once.

## Negative / guard path

An over-cap or negative quantity is refused without charge.

## Exact source symbols

- `engine/input-market.ts#INPUT_STOCK_CAPS#supplierOrderFill`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
