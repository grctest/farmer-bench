import { type ReactNode, useEffect, useState } from 'react';
import { api } from '@/api/client';
import { $config } from '@/api/queries';
import type {
  ConfigView,
  ProviderKeyView,
  ProviderModelView,
  ServerSettingsView,
} from '@/api/types.ts';
import { withErrorBoundary } from '@/components/common/error-boundary';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useStore } from '@/hooks/use-store';
import {
  densityStore,
  devModeStore,
  eventRailStore,
  reduceMotionStore,
  seedVisibilityStore,
  soundStore,
  themeStore,
} from '@/state/ui-state';

type ConfigState = ReturnType<typeof $config.get>;

interface OllamaProbe {
  readonly ok: boolean;
  readonly message: string;
  readonly models: readonly ProviderModelView[];
}

const CONTEXT_TOKENS_MAX = 1_000_000;

function ollamaSourceLabel(
  source: ServerSettingsView['ollamaBaseUrlSource'] | undefined,
): string | undefined {
  if (source === 'dashboard') return 'Saved in the dashboard';
  if (source === 'environment') return 'Set by the server environment';
  if (source === 'default') return 'Server default';
  return undefined;
}

// @lat: [[web-client#Web client#Islands and pages#Settings screen]]
function SettingsScreenInner() {
  const config = useStore($config);
  const theme = useStore(themeStore);
  const density = useStore(densityStore);
  const eventRail = useStore(eventRailStore);
  const seedVisibility = useStore(seedVisibilityStore);
  const devMode = useStore(devModeStore);
  const sound = useStore(soundStore);
  const reduceMotion = useStore(reduceMotionStore);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Provider keys and the Ollama address are editable here; other server
          configuration is read-only. Display preferences stay in this browser.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Provider keys</CardTitle>
          <CardDescription>
            Keys saved here are stored on the server in your FarmBench data
            directory, never in this browser, and never shown in full again. New
            jobs pick up changes immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <ConfigGate config={config}>
            {(view) => (
              <>
                <ProviderKeyRow
                  label="OpenRouter"
                  provider="openrouter"
                  providerKey={view.providerKeys.openrouter}
                />
                <ProviderKeyRow
                  label="opencode"
                  provider="opencode"
                  providerKey={view.providerKeys.opencode}
                />
                <p className="text-xs text-muted-foreground">
                  Ollama runs locally and needs no API key; configure its
                  address below.
                </p>
              </>
            )}
          </ConfigGate>
        </CardContent>
      </Card>

      <OllamaCard config={config} />

      <Card>
        <CardHeader>
          <CardTitle>Server configuration</CardTitle>
          <CardDescription>
            Paths and runtime defaults for this server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <ConfigGate config={config}>
            {(view) => (
              <>
                <Row label="Data directory" value={view.dataDir} mono />
                <Row label="Seed mode" value={view.seedMode} />
                <Row label="Log level" value={view.logLevel} />
                <Row
                  label="Max parallel runs"
                  value={String(view.maxParallelRuns)}
                />
                <Row
                  label="opencode base URL"
                  value={view.opencodeBaseUrl}
                  mono
                />
                <Row
                  label="Observability"
                  value={view.observability ?? 'default'}
                />
                <Row
                  label="Perturbation"
                  value={view.perturbation ?? 'default'}
                />
                <Row label="Stance" value={view.stance ?? 'default'} />
                <Row label="Version" value={view.version} />
              </>
            )}
          </ConfigGate>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Operator session</CardTitle>
          <CardDescription>
            This browser authenticates with an HttpOnly cookie; no token is kept
            in browser storage.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void api
                .endSession()
                .catch(() => undefined)
                .then(() => window.location.assign('/'));
            }}
          >
            Sign out
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Display preferences</CardTitle>
          <CardDescription>Persisted in localStorage.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <Choice
            label="Theme"
            value={theme}
            options={['light', 'dark', 'system']}
            onChange={(value) =>
              themeStore.set(value as 'light' | 'dark' | 'system')
            }
          />
          <Choice
            label="Density"
            value={density}
            options={['comfortable', 'compact']}
            onChange={(value) =>
              densityStore.set(value as 'comfortable' | 'compact')
            }
          />
          <Toggle
            label="Event rail visible"
            checked={eventRail}
            onChange={(value) => eventRailStore.set(value)}
          />
          <Toggle
            label="Show seeds in local views"
            checked={seedVisibility}
            onChange={(value) => seedVisibilityStore.set(value)}
          />
          <Toggle
            label="Sound effects (off by default)"
            checked={sound}
            onChange={(value) => soundStore.set(value)}
          />
          <Toggle
            label="Reduce motion"
            checked={reduceMotion}
            onChange={(value) => reduceMotionStore.set(value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Developer</CardTitle>
          <CardDescription>
            Inspection aids for debugging, off by default.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <Toggle
            label="Show tool inspection in Guided Farm"
            checked={devMode}
            onChange={(value) => devModeStore.set(value)}
          />
          <p className="text-xs text-muted-foreground">
            When enabled, the guided farm exposes the underlying tool calls in a
            dialog. It does not change the run.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

/** Renders server-backed content, an explicit error with retry, or loading. */
function ConfigGate({
  config,
  children,
}: {
  config: ConfigState;
  children: (view: ConfigView) => ReactNode;
}) {
  if (config.data !== undefined) return <>{children(config.data)}</>;
  if (config.error !== undefined) {
    return (
      <div className="space-y-2">
        <p className="text-destructive">Could not load configuration.</p>
        <p className="text-xs text-muted-foreground">
          {errorMessage(config.error)}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => $config.revalidate()}
        >
          Retry
        </Button>
      </div>
    );
  }
  return <p className="text-muted-foreground">Loading configuration…</p>;
}

/** One provider credential: masked status, add/replace, and delete. */
export function ProviderKeyRow({
  label,
  provider,
  providerKey,
}: {
  label: string;
  provider: string;
  providerKey: ProviderKeyView;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  const report = (cause: unknown): void => {
    setError(errorMessage(cause));
  };

  const save = (): void => {
    const key = value.trim();
    if (busy || key === '') return;
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    api
      .setProviderKey(provider, key)
      .then(() => {
        setEditing(false);
        setValue('');
        setNotice('Saved. New jobs use this key immediately.');
        $config.revalidate();
      })
      .catch(report)
      .finally(() => setBusy(false));
  };

  const remove = (): void => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    api
      .deleteProviderKey(provider)
      .then(() => {
        setConfirmingDelete(false);
        setNotice('Deleted.');
        $config.revalidate();
      })
      .catch(report)
      .finally(() => setBusy(false));
  };

  const source =
    providerKey.source === 'environment'
      ? 'from the environment'
      : providerKey.source === 'dashboard'
        ? 'saved in the dashboard'
        : undefined;

  return (
    <div className="space-y-2 rounded border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{label}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {providerKey.configured ? providerKey.masked : 'not configured'}
            {source === undefined ? '' : ` · ${source}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing((current) => !current);
              setValue('');
              setError(undefined);
              setNotice(undefined);
              setConfirmingDelete(false);
            }}
          >
            {providerKey.configured ? 'Replace key' : 'Add key'}
          </Button>
          {providerKey.configured ? (
            <Button
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (confirmingDelete) remove();
                else setConfirmingDelete(true);
              }}
            >
              {confirmingDelete ? 'Confirm delete' : 'Delete'}
            </Button>
          ) : null}
          {confirmingDelete ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmingDelete(false)}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </div>
      {providerKey.source === 'environment' ? (
        <p className="text-xs text-muted-foreground">
          This key comes from the server environment. Deleting it here hides it
          for this data directory.
        </p>
      ) : null}
      {editing ? (
        <div className="flex flex-wrap items-center gap-1">
          <Input
            className="min-w-48 flex-1"
            type="password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label={`${label} API key`}
            placeholder="Paste API key"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') save();
            }}
          />
          <Button
            size="sm"
            disabled={busy || value.trim() === ''}
            onClick={save}
          >
            {busy ? 'Saving…' : 'Save'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditing(false);
              setValue('');
              setError(undefined);
            }}
          >
            Cancel
          </Button>
        </div>
      ) : null}
      {notice === undefined ? null : (
        <p className="text-xs text-muted-foreground" role="status">
          {notice}
        </p>
      )}
      {error === undefined ? null : (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

/** Ollama server address card; connection testing uses the model catalog. */
function OllamaCard({ config }: { config: ConfigState }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ollama</CardTitle>
        <CardDescription>
          Local model server used by the ollama provider. No API key is
          required.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        <ConfigGate config={config}>
          {(view) => <OllamaSettings config={view} />}
        </ConfigGate>
      </CardContent>
    </Card>
  );
}

/** Editable Ollama base URL with save, reset, and a live reachability probe. */
export function OllamaSettings({ config }: { config: ConfigView }) {
  const savedContext =
    config.ollamaContextTokens === null ||
    config.ollamaContextTokens === undefined
      ? ''
      : String(config.ollamaContextTokens);
  const [baseUrl, setBaseUrl] = useState(config.ollamaBaseUrl);
  const [context, setContext] = useState(savedContext);
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();
  const [probe, setProbe] = useState<OllamaProbe | undefined>();

  useEffect(() => {
    if (edited) return;
    setBaseUrl(config.ollamaBaseUrl);
    setContext(savedContext);
  }, [config.ollamaBaseUrl, savedContext, edited]);

  const parsedContext = (): number | null | undefined => {
    const trimmed = context.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) &&
      parsed >= 1 &&
      parsed <= CONTEXT_TOKENS_MAX
      ? parsed
      : undefined;
  };
  const contextValue = parsedContext();
  const contextInvalid = contextValue === undefined;
  const changed =
    baseUrl.trim() !== config.ollamaBaseUrl ||
    contextValue !== (config.ollamaContextTokens ?? null);

  const report = (cause: unknown): void => {
    setError(errorMessage(cause));
  };

  const run = (work: Promise<ServerSettingsView>, success: string): void => {
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    work
      .then((view) => {
        setBaseUrl(view.ollamaBaseUrl);
        setContext(
          view.ollamaContextTokens === null
            ? ''
            : String(view.ollamaContextTokens),
        );
        setEdited(false);
        setNotice(success);
        $config.revalidate();
      })
      .catch(report)
      .finally(() => setBusy(false));
  };

  const save = (): void => {
    const url = baseUrl.trim();
    if (busy || url === '' || contextValue === undefined) return;
    const body: { baseUrl?: string; contextTokens?: number | null } = {};
    if (url !== config.ollamaBaseUrl) body.baseUrl = url;
    if (contextValue !== (config.ollamaContextTokens ?? null)) {
      body.contextTokens = contextValue;
    }
    if (body.baseUrl === undefined && body.contextTokens === undefined) return;
    run(api.setOllamaSettings(body), 'Ollama settings saved.');
  };

  const reset = (): void => {
    if (busy) return;
    run(api.resetOllamaSettings(), 'Ollama settings reset to server values.');
  };

  const test = (): void => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    setProbe(undefined);
    api
      .listProviderModels('ollama', true)
      .then((models) =>
        setProbe({
          ok: models.preflight.ok,
          message: models.preflight.message,
          models: models.models,
        }),
      )
      .catch(report)
      .finally(() => setBusy(false));
  };

  const baseSource = ollamaSourceLabel(config.ollamaBaseUrlSource);
  const contextSource = ollamaSourceLabel(config.ollamaContextTokensSource);
  const overridden =
    config.ollamaBaseUrlSource === 'dashboard' ||
    config.ollamaContextTokensSource === 'dashboard';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <span className="mb-1 block text-muted-foreground">
            Ollama base URL
          </span>
          <Input
            aria-label="Ollama base URL"
            spellCheck={false}
            placeholder="http://127.0.0.1:11434"
            value={baseUrl}
            onChange={(event) => {
              setBaseUrl(event.target.value);
              setEdited(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') save();
            }}
          />
        </div>
        <div className="w-36">
          <span className="mb-1 block text-muted-foreground">
            Context length
          </span>
          <Input
            aria-label="Ollama context length"
            aria-invalid={contextInvalid}
            inputMode="numeric"
            placeholder="Ollama default"
            value={context}
            onChange={(event) => {
              setContext(event.target.value);
              setEdited(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') save();
            }}
          />
        </div>
        <Button
          size="sm"
          disabled={busy || !changed || baseUrl.trim() === '' || contextInvalid}
          onClick={save}
        >
          {busy ? 'Saving…' : 'Save'}
        </Button>
        {overridden ? (
          <Button size="sm" variant="outline" disabled={busy} onClick={reset}>
            Reset
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          disabled={busy || changed}
          onClick={test}
        >
          Test connection
        </Button>
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p>
          Address
          {baseSource === undefined ? '' : `: ${baseSource.toLowerCase()}`}.
          Changes apply to new jobs and sessions.
        </p>
        <p>
          Context length is the `num_ctx` sent to Ollama. Leave it blank to let
          Ollama choose from available VRAM; agent runs usually need at least
          64,000 tokens, and larger windows use more memory.
          {contextSource === undefined
            ? ''
            : contextSource === 'Server default'
              ? ' Currently chosen by Ollama.'
              : ` Currently ${contextSource.toLowerCase()}.`}
        </p>
      </div>
      {contextInvalid ? (
        <p className="text-xs text-destructive">
          Context length must be a whole number between 1 and 1,000,000.
        </p>
      ) : null}
      {changed ? (
        <p className="text-xs text-muted-foreground">
          Save before testing changed settings.
        </p>
      ) : null}
      {probe === undefined ? null : (
        <div
          className={`space-y-1 rounded border p-2 text-xs ${
            probe.ok ? '' : 'text-destructive'
          }`}
          role="status"
        >
          <p>{probe.message}</p>
          {probe.ok ? (
            <p className="text-muted-foreground">
              {probe.models.length === 0 ? (
                'No models installed yet. Pull one with ollama pull <model>.'
              ) : (
                <>
                  {probe.models.slice(0, 8).map((model) => (
                    <span key={model.id} className="mr-2 inline-block">
                      {model.id}
                      {model.contextTokens > 0
                        ? ` · ${Math.round(model.contextTokens / 1000)}k ctx`
                        : ''}
                      {model.supportsTools ? '' : ' · no tools'}
                    </span>
                  ))}
                  {probe.models.length > 8
                    ? `and ${probe.models.length - 8} more`
                    : null}
                </>
              )}
            </p>
          ) : null}
        </div>
      )}
      {notice === undefined ? null : (
        <p className="text-xs text-muted-foreground" role="status">
          {notice}
        </p>
      )}
      {error === undefined ? null : (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`${mono ? 'font-mono text-xs ' : ''}break-all text-right`}
      >
        {value}
      </span>
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex gap-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={`rounded border px-2 py-1 text-xs capitalize ${
              option === value
                ? 'bg-foreground text-background'
                : 'hover:bg-muted'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

export const SettingsScreen = withErrorBoundary(
  SettingsScreenInner,
  'Settings',
);
