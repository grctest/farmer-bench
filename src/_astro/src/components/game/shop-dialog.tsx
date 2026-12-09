import { useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money } from '@/lib/format';

type ShopTab = 'seeds' | 'inputs' | 'animals' | 'equipment' | 'people';

const TABS: readonly ShopTab[] = [
  'seeds',
  'inputs',
  'animals',
  'equipment',
  'people',
];

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pick(
  value: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const entry = value[key];
    if (typeof entry === 'string' && entry.length > 0) return entry;
  }
  return undefined;
}

export function ShopDialog({
  open,
  context,
  orderProductKey,
  onChoose,
  onClose,
}: {
  open: boolean;
  context: TurnContext | undefined;
  orderProductKey: string;
  onChoose: (actionId: string, prefill?: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const [tab, setTab] = useState<ShopTab>('seeds');
  const [query, setQuery] = useState('');
  if (!open || context === undefined) return null;

  const products = context.products
    .map(asRecord)
    .map((record) => ({
      id: pick(record, ['productId', 'product_id', 'id']),
      name: pick(record, ['name', 'label']) ?? 'Product',
      category: pick(record, ['category']) ?? 'input',
    }))
    .filter(
      (product): product is { id: string; name: string; category: string } =>
        product.id !== undefined,
    );
  const seeds = products.filter((product) =>
    product.category.toLowerCase().includes('seed'),
  );
  const needle = query.trim().toLowerCase();
  const shown = (tab === 'seeds' ? seeds : products).filter(
    (product) =>
      needle.length === 0 ||
      product.name.toLowerCase().includes(needle) ||
      product.id.toLowerCase().includes(needle),
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/30 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Farm shop"
        className="mx-auto mt-12 w-full max-w-2xl rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Farm shop</h2>
            <p className="text-sm text-muted-foreground">
              Cash {money(context.finance.cashCents)} · orders arrive next
              morning
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {TABS.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => setTab(entry)}
              className={`rounded border px-2 py-1 text-xs capitalize ${
                tab === entry
                  ? 'bg-foreground text-background'
                  : 'hover:bg-muted'
              }`}
            >
              {entry}
            </button>
          ))}
        </div>

        {tab === 'animals' ? (
          <div className="mt-4 space-y-2">
            <Button onClick={() => onChoose('buy-livestock')}>
              Buy livestock
            </Button>
            <p className="text-sm text-muted-foreground">
              Species, head count, housing, and cost preview open in the
              purchase form.
            </p>
          </div>
        ) : tab === 'equipment' ? (
          <div className="mt-4 space-y-2">
            <Button onClick={() => onChoose('buy-machine')}>
              Buy machinery
            </Button>
            <p className="text-sm text-muted-foreground">
              Dealer inventory, financing, and delivery open in the purchase
              form.
            </p>
          </div>
        ) : tab === 'people' ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => onChoose('hire-worker')}>
              Hire a worker
            </Button>
            <Button
              variant="outline"
              onClick={() => onChoose('manage-workforce')}
            >
              Manage the crew
            </Button>
            <Button variant="outline" onClick={() => onChoose('train-worker')}>
              Train a worker
            </Button>
          </div>
        ) : (
          <>
            <Input
              className="mt-3"
              aria-label="Search products"
              placeholder="Search products"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <ul className="mt-2 max-h-80 divide-y overflow-auto rounded border">
              {shown.map((product) => (
                <li
                  key={product.id}
                  className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {product.category} · {product.id}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    onClick={() =>
                      onChoose('order-input', {
                        [orderProductKey]: product.id,
                      })
                    }
                  >
                    Order
                  </Button>
                </li>
              ))}
              {shown.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                  No matching products.
                </li>
              ) : null}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
