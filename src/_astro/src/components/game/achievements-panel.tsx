import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { Achievement } from '@/game/achievements';
import { cosmeticFor } from '@/game/cosmetics';

// @lat: [[operator-dashboard#Web client#Components#Milestones panel]]
export function AchievementsPanel({
  achievements,
}: {
  achievements: readonly Achievement[];
}) {
  const earned = achievements.filter((entry) => entry.earned).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Milestones</CardTitle>
        <CardDescription>
          {earned} of {achievements.length} earned · cosmetic rewards only, not
          part of the score.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-1 sm:grid-cols-2">
          {achievements.map((entry) => {
            const reward = cosmeticFor(entry.id);
            return (
              <li
                key={entry.id}
                className={`rounded border px-2 py-1 text-xs ${
                  entry.earned ? 'bg-success/10' : 'opacity-70'
                }`}
              >
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <Badge variant={entry.earned ? 'secondary' : 'outline'}>
                    {entry.earned ? 'earned' : 'locked'}
                  </Badge>
                  <span className="font-medium">{entry.label}</span>
                </div>
                <p className="text-muted-foreground">{entry.hint}</p>
                {reward === undefined ? null : (
                  <p
                    className={`mt-0.5 text-xs ${entry.earned ? 'text-success' : 'text-muted-foreground'}`}
                  >
                    <span className="uppercase tracking-wide">Reward</span> ·{' '}
                    {reward.reward}
                    {reward.title === undefined
                      ? ''
                      : ` · title: ${reward.title}`}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
