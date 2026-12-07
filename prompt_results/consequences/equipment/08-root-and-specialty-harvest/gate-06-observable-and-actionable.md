# Gate 6 — Observable and actionable

Verdict: **Pass (partial set)**.

| Alert | Code | Enabling tool | Evidence |
|---|---|---|---|
| Cellar setting out of band | `ROOT_STORAGE_SETTING_OUT_OF_BAND` | sell_spot (`tools/registry/storage.ts:2733`) | source-verified |
| Root holding window | `rootHoldingAlerts` | status (`engine/crop-quality.ts`) | source-verified (symbol) |
| Potato holding window | `potatoStorageHoldingWindow` | `:2438` | source-verified |
| Clamp already protected | `PRECONDITION_FAILED` | configure_root_store (`:177`) | source-verified |
| Flower cut window | `flowerCutWindowAllows` detail | (`engine/flower-contract.ts:113`) | source-verified |

Full enabling-tool resolution for every root/flower alert was not exhaustively checked.
