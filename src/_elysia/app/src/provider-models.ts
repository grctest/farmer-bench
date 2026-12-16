/** Cached provider model catalogs for the AI cockpit model picker. */
import type { ProviderModelsView } from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Provider configuration#Model catalog]]
export interface ProviderModelCatalogOptions {
  /** Performs the actual provider discovery for one provider id. */
  readonly load: (provider: string) => Promise<ProviderModelsView>;
  readonly now?: () => number;
  readonly ttlMs?: number;
}

export interface ProviderModelCatalog {
  /**
   * Returns a catalog view. Cached entries are reused until the TTL expires;
   * concurrent callers share one in-flight discovery, and `refresh` bypasses
   * the cache once without stampeding the provider.
   */
  load(provider: string, refresh?: boolean): Promise<ProviderModelsView>;
}

/** Model catalogs change rarely; five minutes keeps discovery off the hot path. */
export const PROVIDER_MODEL_CACHE_TTL_MS = 5 * 60_000;

export function createProviderModelCatalog(
  options: ProviderModelCatalogOptions,
): ProviderModelCatalog {
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? PROVIDER_MODEL_CACHE_TTL_MS;
  const cache = new Map<
    string,
    { readonly at: number; readonly value: ProviderModelsView }
  >();
  const inflight = new Map<string, Promise<ProviderModelsView>>();
  return {
    async load(provider, refresh = false) {
      const cached = cache.get(provider);
      if (!refresh && cached !== undefined && now() - cached.at < ttlMs) {
        return { ...cached.value, cached: true };
      }
      const pending = inflight.get(provider);
      if (pending !== undefined) return pending;
      const request = options
        .load(provider)
        .then((value) => {
          cache.set(provider, { at: now(), value });
          return value;
        })
        .finally(() => {
          inflight.delete(provider);
        });
      inflight.set(provider, request);
      return request;
    },
  };
}
