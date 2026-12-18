import { Settings2 } from 'lucide-react';
import {
  type FocusEvent,
  type ReactElement,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import type { JsonObject, JsonValue } from 'type-fest';
import { api } from '@/api/client';
import type { ProviderModelsView, ProviderModelView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

// @lat: [[web-client#Web client#Components#Model Select]]
/** Models the operator hid for one provider, persisted in localStorage. */
const DISABLED_KEY = 'farmbench:disabled-models';

/** Catalogs longer than this window their rows; shorter ones stay in flow. */
const VIRTUALIZE_AT = 50;
const MODEL_ROW_HEIGHT = 28;

/** Client cache so switching providers back and forth does not refetch. */
const catalogCache = new Map<string, ProviderModelsView>();
const inflight = new Map<string, Promise<ProviderModelsView>>();

function readDisabled(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DISABLED_KEY);
    const parsed: JsonValue = raw === null ? {} : JSON.parse(raw);
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      return {};
    }
    const record = parsed as JsonObject;
    const result: Record<string, string[]> = {};
    for (const [provider, ids] of Object.entries(record)) {
      if (Array.isArray(ids)) {
        result[provider] = ids.filter(
          (id): id is string => typeof id === 'string',
        );
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeDisabled(value: Record<string, string[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISABLED_KEY, JSON.stringify(value));
  } catch {
    return;
  }
}

/** Fetches a provider catalog once per client session, sharing in-flight work. */
async function fetchCatalog(
  provider: string,
  refresh = false,
  cacheKey = provider,
): Promise<ProviderModelsView> {
  if (!refresh) {
    const cached = catalogCache.get(cacheKey);
    if (cached !== undefined) return { ...cached, cached: true };
    const pending = inflight.get(cacheKey);
    if (pending !== undefined) return pending;
  }
  const request = api
    .listProviderModels(provider, refresh)
    .then((view) => {
      catalogCache.set(cacheKey, view);
      return view;
    })
    .finally(() => {
      inflight.delete(cacheKey);
    });
  inflight.set(cacheKey, request);
  return request;
}

export interface ModelSelectProps {
  readonly provider: string;
  readonly value: string;
  readonly onChange: (model: string) => void;
  /** Cache identity when one provider can point at different servers. */
  readonly cacheKey?: string;
}

type ModelRowProps = {
  models: readonly ProviderModelView[];
  hidden: ReadonlySet<string>;
  onToggle: (id: string) => void;
};

function ModelRow({
  index,
  models,
  hidden,
  onToggle,
  style,
  ariaAttributes,
}: RowComponentProps<ModelRowProps>) {
  const model = models[index];
  if (model === undefined) return null;
  return (
    <li {...ariaAttributes} style={style}>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={!hidden.has(model.id)}
          onChange={() => onToggle(model.id)}
        />
        <span className="truncate">{model.id}</span>
        {model.supportsTools ? null : <Badge variant="outline">no tools</Badge>}
      </label>
    </li>
  );
}

function modelKey(index: number, data: ModelRowProps): string {
  return data.models[index]?.id ?? String(index);
}

/**
 * Single-model picker backed by the provider's advertised catalog.
 *
 * Only listed models can be selected. The cog lets the operator hide models
 * they never want to run (an expensive option stays one click from being
 * picked by accident otherwise); hidden models persist per provider.
 */
export function ModelSelect({
  provider,
  value,
  onChange,
  cacheKey = provider,
}: ModelSelectProps): ReactElement {
  const [catalog, setCatalog] = useState<ProviderModelsView | undefined>(
    catalogCache.get(cacheKey),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [disabled, setDisabled] = useState<Record<string, string[]>>(() =>
    readDisabled(),
  );

  useEffect(() => {
    let live = true;
    setCatalog(catalogCache.get(cacheKey));
    setLoading(true);
    setError(undefined);
    fetchCatalog(provider, false, cacheKey)
      .then((view) => {
        if (!live) return;
        setCatalog(view);
        if (view.error !== undefined) setError(view.error);
      })
      .catch((cause: unknown) => {
        if (live) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [provider, cacheKey]);

  const refresh = (): void => {
    setLoading(true);
    setError(undefined);
    fetchCatalog(provider, true, cacheKey)
      .then((view) => {
        setCatalog(view);
        if (view.error !== undefined) setError(view.error);
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : String(cause));
      })
      .finally(() => setLoading(false));
  };

  const hidden = useMemo(
    () => new Set(disabled[provider] ?? []),
    [disabled, provider],
  );
  const models = catalog?.models ?? [];
  const enabled = models.filter((model) => !hidden.has(model.id));
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: MODEL_ROW_HEIGHT,
    key: `${provider}:${models.length}`,
  });
  const keepFocusedRowVisible = (event: FocusEvent<HTMLElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const position = target
      .closest('[aria-posinset]')
      ?.getAttribute('aria-posinset');
    if (position === null || position === undefined) return;
    const index = Number(position) - 1;
    if (Number.isInteger(index) && index >= 0) {
      listRef.current?.scrollToRow({ index });
    }
  };

  useEffect(() => {
    if (enabled.length === 0) {
      if (value !== '') onChange('');
      return;
    }
    if (!enabled.some((model) => model.id === value)) {
      onChange(enabled[0]?.id ?? '');
    }
  }, [enabled, value, onChange]);

  const toggle = (id: string): void => {
    const current = new Set(hidden);
    if (current.has(id)) current.delete(id);
    else current.add(id);
    const next = { ...disabled, [provider]: [...current].sort() };
    setDisabled(next);
    writeDisabled(next);
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <select
          aria-label="Model"
          className="w-full rounded border bg-background px-2 py-1"
          value={value}
          disabled={loading || enabled.length === 0}
          onChange={(event) => onChange(event.target.value)}
        >
          {enabled.length === 0 ? (
            <option value="">
              {loading
                ? 'Loading models…'
                : provider === 'ollama'
                  ? 'No models available · ollama pull <model>'
                  : 'No models available'}
            </option>
          ) : (
            enabled.map((model) => (
              <option key={model.id} value={model.id}>
                {model.id}
                {model.contextTokens > 0
                  ? ` · ${Math.round(model.contextTokens / 1000)}k ctx`
                  : ''}
                {model.supportsTools ? '' : ' · no tools'}
              </option>
            ))
          )}
        </select>
        <Popover>
          <PopoverTrigger
            aria-label="Configure models"
            title="Enable or hide models"
            className="rounded border px-2 py-1 text-sm hover:bg-muted"
          >
            <Settings2 className="h-4 w-4" />
          </PopoverTrigger>
          <PopoverContent className="w-72 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">Models for {provider}</p>
              <Button size="sm" variant="ghost" onClick={refresh}>
                Refresh
              </Button>
            </div>
            {models.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {loading
                  ? 'Loading…'
                  : provider === 'ollama'
                    ? 'No models advertised. Pull one with ollama pull <model>.'
                    : 'No models advertised.'}
              </p>
            ) : models.length > VIRTUALIZE_AT ? (
              <List
                tagName="ul"
                className="max-h-64"
                rowCount={models.length}
                rowHeight={rowHeight}
                rowComponent={ModelRow}
                rowProps={{ models, hidden, onToggle: toggle }}
                rowKey={modelKey}
                defaultHeight={256}
                overscanCount={4}
                listRef={listRef}
                onFocus={keepFocusedRowVisible}
              />
            ) : (
              <ul className="max-h-64 space-y-1 overflow-auto">
                {models.map((model) => (
                  <li key={model.id}>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!hidden.has(model.id)}
                        onChange={() => toggle(model.id)}
                      />
                      <span className="truncate">{model.id}</span>
                      {model.supportsTools ? null : (
                        <Badge variant="outline">no tools</Badge>
                      )}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              Hidden models stay out of the picker for this provider.
            </p>
          </PopoverContent>
        </Popover>
      </div>
      {error === undefined ? null : (
        <p className="text-xs text-destructive">{error}</p>
      )}
      {loading ? (
        <p className="text-xs text-muted-foreground">Fetching model catalog…</p>
      ) : null}
    </div>
  );
}
