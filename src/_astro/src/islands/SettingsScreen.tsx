import { useState } from 'react';
import { api } from '@/api/client';
import { $config } from '@/api/queries';
import type { ProviderKeyView } from '@/api/types.ts';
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
          Provider keys are editable here; other server configuration is
          read-only. Display preferences stay in this browser.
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
          {config.data === undefined ? (
            <p className="text-muted-foreground">
              {config.loading
                ? 'Loading configuration…'
                : 'Configuration unavailable.'}
            </p>
          ) : (
            <>
              <ProviderKeyRow
                label="OpenRouter"
                provider="openrouter"
                providerKey={config.data.providerKeys.openrouter}
              />
              <ProviderKeyRow
                label="opencode"
                provider="opencode"
                providerKey={config.data.providerKeys.opencode}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Server configuration</CardTitle>
          <CardDescription>
            Paths and runtime defaults for this server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {config.data === undefined ? (
            <p className="text-muted-foreground">
              {config.loading
                ? 'Loading configuration…'
                : 'Configuration unavailable.'}
            </p>
          ) : (
            <>
              <Row label="Data directory" value={config.data.dataDir} mono />
              <Row label="Seed mode" value={config.data.seedMode} />
              <Row label="Log level" value={config.data.logLevel} />
              <Row
                label="Max parallel runs"
                value={String(config.data.maxParallelRuns)}
              />
              <Row
                label="Ollama base URL"
                value={config.data.ollamaBaseUrl}
                mono
              />
              <Row
                label="opencode base URL"
                value={config.data.opencodeBaseUrl}
                mono
              />
              <Row
                label="Observability"
                value={config.data.observability ?? 'default'}
              />
              <Row
                label="Perturbation"
                value={config.data.perturbation ?? 'default'}
              />
              <Row label="Stance" value={config.data.stance ?? 'default'} />
              <Row label="Version" value={config.data.version} />
            </>
          )}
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

/** One provider credential: masked status, add/replace, and delete. */
function ProviderKeyRow({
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
  const [error, setError] = useState<string | undefined>();

  const report = (cause: unknown): void => {
    setError(cause instanceof Error ? cause.message : String(cause));
  };

  const save = (): void => {
    if (busy || value.trim() === '') return;
    setBusy(true);
    setError(undefined);
    api
      .setProviderKey(provider, value)
      .then(() => {
        setEditing(false);
        setValue('');
        $config.revalidate();
      })
      .catch(report)
      .finally(() => setBusy(false));
  };

  const remove = (): void => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    api
      .deleteProviderKey(provider)
      .then(() => $config.revalidate())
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
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing((current) => !current);
              setValue('');
              setError(undefined);
            }}
          >
            {providerKey.configured ? 'Replace key' : 'Add key'}
          </Button>
          {providerKey.configured ? (
            <Button
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={remove}
            >
              Delete
            </Button>
          ) : null}
        </div>
      </div>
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
      {error === undefined ? null : (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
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
