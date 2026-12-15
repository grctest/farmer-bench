import { withErrorBoundary } from '@/components/common/error-boundary';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useStore } from '@/hooks/use-store';
import { type LaunchMode, lastModeStore } from '@/state/ui-state';

// @lat: [[operator-dashboard#Web client#Islands and pages#Mode chooser]]
const EXPLORE_LINKS = [
  { href: '/runs', label: 'Runs' },
  { href: '/compare', label: 'Compare' },
  { href: '/settings', label: 'Settings' },
] as const;

function ModeLink({
  href,
  mode,
  eyebrow,
  title,
  detail,
  primary,
}: {
  href: string;
  mode: Exclude<LaunchMode, 'none'>;
  eyebrow: string;
  title: string;
  detail: string;
  primary: boolean;
}) {
  return (
    <a
      href={href}
      onClick={() => lastModeStore.set(mode)}
      className={`group relative flex min-h-32 flex-1 basis-56 flex-col justify-between overflow-hidden rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0 ${
        primary
          ? 'border-primary/30 bg-primary text-primary-foreground hover:border-primary'
          : 'border-border bg-card text-card-foreground hover:border-primary/50'
      }`}
    >
      <div
        className={`fb-furrows pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          primary
            ? 'opacity-20 group-hover:opacity-40'
            : 'opacity-0 group-hover:opacity-100'
        }`}
        aria-hidden="true"
      />
      <div className="relative space-y-1">
        <span
          className={`text-[10px] font-medium uppercase tracking-[0.18em] ${
            primary ? 'text-primary-foreground/70' : 'text-muted-foreground'
          }`}
        >
          {eyebrow}
        </span>
        <span className="block text-2xl font-semibold tracking-tight">
          {title}
        </span>
        <span
          className={`block text-xs ${
            primary ? 'text-primary-foreground/80' : 'text-muted-foreground'
          }`}
        >
          {detail}
        </span>
      </div>
      <span className="relative mt-4 flex items-center gap-1 text-sm font-medium">
        Enter
        <span
          aria-hidden="true"
          className="transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0"
        >
          →
        </span>
      </span>
    </a>
  );
}

function ModeChooserInner() {
  const last = useStore(lastModeStore);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <ModeLink
          href="/game"
          mode="game"
          eyebrow="Guided farm"
          title="Run the farm"
          detail="Crops · Animals · Objectives"
          primary
        />
        <ModeLink
          href="/play"
          mode="human"
          eyebrow="Manual control"
          title="Take the wheel"
          detail="Tools · Batch · Inspect"
          primary={false}
        />
        <ModeLink
          href="/ai"
          mode="ai"
          eyebrow="AI control"
          title="Set the agent loose"
          detail="Configure · Run · Decisions"
          primary={false}
        />
      </div>

      {last === 'none' ? null : (
        <p className="text-xs text-muted-foreground">
          Last choice:{' '}
          <span className="capitalize text-foreground">{last}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Explore</span>
        {EXPLORE_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="rounded-full border px-2.5 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {link.label}
          </a>
        ))}
        <ThemeToggle />
      </div>
    </div>
  );
}

export const ModeChooser = withErrorBoundary(ModeChooserInner, 'Mode chooser');
