import { $catalog, $config, $runs, $seasons } from '@/api/queries';
import { withErrorBoundary } from '@/components/common/error-boundary';
import { ErrorState } from '@/components/common/states';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useStore } from '@/hooks/use-store';
import { money, shortTime } from '@/lib/format';

function Loading({ label }: { label: string }) {
  return <p className="text-sm text-muted-foreground">{label}…</p>;
}

function OverviewScreenInner() {
  const config = useStore($config);
  const catalog = useStore($catalog);
  const runs = useStore($runs);
  const seasons = useStore($seasons);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Local configuration, catalog health, and recent activity.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
            <CardDescription>
              Resolved from the environment. Secrets are never shown.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {config.data === undefined ? (
              config.error === undefined ? (
                <Loading label="Loading configuration" />
              ) : (
                <ErrorState error={config.error} />
              )
            ) : (
              <>
                <Row label="Data directory" value={config.data.dataDir} mono />
                <Row label="Seed mode" value={config.data.seedMode} />
                <Row label="Log level" value={config.data.logLevel} />
                <Row
                  label="OpenRouter"
                  value={
                    config.data.providerConfigured.openrouter
                      ? 'configured'
                      : 'not configured'
                  }
                />
                <Row label="Ollama" value={config.data.ollamaBaseUrl} mono />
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
            <CardTitle>Catalog</CardTitle>
            <CardDescription>
              Shipped data validated at startup.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {catalog.data === undefined ? (
              catalog.error === undefined ? (
                <Loading label="Loading catalog" />
              ) : (
                <ErrorState error={catalog.error} />
              )
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">
                    {catalog.data.counts.tools} tools
                  </Badge>
                  <Badge variant="secondary">
                    {catalog.data.counts.domains} domains
                  </Badge>
                  <Badge variant="secondary">
                    {catalog.data.counts.crops} crops
                  </Badge>
                  <Badge variant="secondary">
                    {catalog.data.counts.animals} animals
                  </Badge>
                  <Badge variant="secondary">
                    {catalog.data.counts.products} products
                  </Badge>
                </div>
                <Row
                  label="Content hash"
                  value={catalog.data.contentHash}
                  mono
                />
                <div className="flex flex-wrap gap-1">
                  {catalog.data.domains.slice(0, 24).map((domain) => (
                    <Badge key={domain.domain} variant="outline">
                      {domain.domain} · {domain.tools}
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent runs</CardTitle>
          <CardDescription>
            {runs.data === undefined
              ? 'Loading runs'
              : `${runs.data.total} run${runs.data.total === 1 ? '' : 's'} in the data directory`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {runs.data === undefined ? (
            runs.error === undefined ? (
              <Loading label="Loading runs" />
            ) : (
              <ErrorState error={runs.error} />
            )
          ) : runs.data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No runs yet. Start a season from Jobs, or run{' '}
              <code className="rounded bg-muted px-1">farmbench run</code> in a
              terminal.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">Run</th>
                  <th>Provider / model</th>
                  <th>Outcome</th>
                  <th className="text-right">NAV</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {runs.data.items.map((run) => (
                  <tr key={run.runRef} className="border-t">
                    <td className="py-2 font-mono text-xs">{run.runId}</td>
                    <td>
                      {run.provider}/{run.modelKey}
                    </td>
                    <td>{run.outcome ?? 'running'}</td>
                    <td className="text-right tabular-nums">
                      {money(run.navCents)}
                    </td>
                    <td className="text-muted-foreground">
                      {shortTime(run.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seasons</CardTitle>
          <CardDescription>
            {seasons.data === undefined
              ? 'Loading seasons'
              : `${seasons.data.items.length} season manifest${seasons.data.items.length === 1 ? '' : 's'}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {seasons.data === undefined ? (
            seasons.error === undefined ? (
              <Loading label="Loading seasons" />
            ) : (
              <ErrorState error={seasons.error} />
            )
          ) : seasons.data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No seasons yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {seasons.data.items.slice(0, 10).map((season) => (
                <li key={season.seasonId} className="flex items-center gap-2">
                  <span className="font-mono text-xs">{season.seasonId}</span>
                  <Badge variant="outline">{season.attempts} attempts</Badge>
                  <Badge variant="outline">{season.rankable} rankable</Badge>
                  {season.failures > 0 ? (
                    <Badge variant="destructive">
                      {season.failures} excluded
                    </Badge>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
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
      <span className={mono ? 'font-mono text-xs' : ''}>{value}</span>
    </div>
  );
}

export const OverviewScreen = withErrorBoundary(
  OverviewScreenInner,
  'Overview',
);
