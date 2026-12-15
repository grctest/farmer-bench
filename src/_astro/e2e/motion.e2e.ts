import { expect, test } from './helpers';
import { startFarm } from './helpers';

test.use({ reducedMotion: 'reduce' });

test('reduced motion stops the decorative animations', async ({ page }) => {
  await startFarm(page);
  const names = await page.evaluate(() =>
    [...document.querySelectorAll('.fb-stamp, .fb-rise, .fb-sweep')].map(
      (element) => getComputedStyle(element).animationName,
    ),
  );
  expect(names.length).toBeGreaterThan(0);
  expect(names.every((name) => name === 'none')).toBe(true);
});
