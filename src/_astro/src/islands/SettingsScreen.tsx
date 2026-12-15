import { $config } from '@/api/queries';
import { withErrorBoundary } from '@/components/common/error-boundary';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
          Server configuration is read-only here. Display preferences stay in
          this browser.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Server configuration</CardTitle>
          <CardDescription>
            Provider keys come from the environment and are never editable in
            the dashboard.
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
                label="OpenRouter"
                value={
                  config.data.providerConfigured.openrouter
                    ? 'configured'
                    : 'not configured'
                }
              />
              <Row
                label="opencode"
                value={
                  config.data.providerConfigured.opencode
                    ? 'configured'
                    : 'not configured'
                }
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
