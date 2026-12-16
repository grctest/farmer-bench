import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Beekeeper-coordination-bloom-spray farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Spray window board on the Apiary desk,
 * the hive adjacency card, the Notify button with lead time, the standing
 * ledger and the fallout receipt. Journal alerts when a neighbouring spray is
 * scheduled and when a hive sits within drift distance.
 *
 * Analysis (Partially supported): hive drift exposure, nearest sensitive
 * target distance and the siting basis already reach the Apiary desk's Siting
 * tab, pollinator notices appear on the sprayer hygiene card, and the crop
 * record shows a bee-hazard chip at bloom, but there is no spray board, no
 * notice composer with lead time and effective/too-late wording, no standing
 * ledger, no fallout receipt and no season recap of coordinated versus
 * careless sprays.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer):
 * verdict PARTIAL; findings 0 high, 3 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The spray board shows bloom stage, hive distance, wind and legality for each window.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(
      apiary.getByText(/No hives to site yet\. Place a hive near water and away from spray routes\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray window board; no scheduled application row carries bloom stage, hive distance, wind or a legality chip, and F36-01 makes the gate read "any apiary exists" rather than real foraging adjacency',
    );
    await expect(apiary.getByText(/spray window/i)).toBeVisible();
  });

  test('Spraying a blooming field beside hives is blocked or warned with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Supported today: notices are listed on the sprayer care card, but only
    // as a notice list - not as a legality verdict on the spray.
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: the spray action has no pollinator legality chip; the engine constraint is not surfaced as blocked or warned with its reason, and F36-01 bases the block on crop stage plus any apiary rather than hives near the field',
    );
    await expect(office.getByText(/pollinator (allowed|blocked|warned)/i)).toBeVisible();
  });

  test('A timely notice visibly reduces exposure; a late notice visibly does not.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    test.fail(
      true,
      'gap: there is no Notify control and no lead-time state, so no notice can be sent early or late and no exposure change is shown; results stage 5 confirms a notice does suppress the drift roll and the fee dock engine-side, but F36-03 shows it never changes timing or legality and is field-wide for 30 days',
    );
    await expect(apiary.getByText(/too late|effective before/i)).toBeVisible();
  });

  test('Drift exposure appears on the hive card and in the fallout receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(
      apiary.getByText(/No hives to site yet\. Place a hive near water and away from spray routes\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: drift exposure is a bare multiplier on the siting card (or absent with no hive); there is no fallout receipt at all, and F36-05 computes the drift from the hive placement standoff rather than the actual field distance',
    );
    await expect(apiary.getByText(/Drift exposure/).first()).toBeVisible();
    await expect(apiary.getByText(/fallout/i)).toBeVisible();
  });

  test('Standing changes are itemized and linked to their cause.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: the standing strip lists current values only; no ledger itemizes a change or links it to a spray or fallout event, and results stage 6 shows the fallout hit lands on a beekeeper neighbour standing, not the apiary standing the player sees',
    );
    await expect(office.getByText(/standing [-+]\d/i)).toBeVisible();
  });

  test('The season recap distinguishes coordinated and careless sprays.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no spray coordination rows; notices sent, late notices and fallout standing hits are not summarized, and results stage 7 finds a coordination reward not proven because drift damage is a 10% roll and the notice is field-wide',
    );
    await expect(recap.getByText(/coordinated|careless/i)).toBeVisible();
  });

  test('Field, recipient, lead time, hive, site and spray window are pickers; no hive, field or neighbour id is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no notice composer; no field, recipient, lead-time or spray-window picker exists',
    );
    await expect(apiary.getByLabel(/recipient/i)).toBeVisible();
  });

  test('The notice composer states "effective" or "too late" before sending, and the receipt keeps the sent time and outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no notice composer exists, so there is no effective/too-late statement before sending and no notice receipt with sent time; F36-03 leaves the notice out of the legality gate entirely',
    );
    await expect(apiary.getByText(/notice (sent|receipt)/i)).toBeVisible();
  });

  test('Drift exposure is labelled an estimate with the wind band, and the fallout receipt shows the settled colony, honey and standing losses.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(
      apiary.getByText(/No hives to site yet\. Place a hive near water and away from spray routes\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the drift exposure multiplier is not labelled an estimate and carries no wind band; there is no fallout receipt with settled losses; F36-02 also makes the bee-hazard yield factor a flat 0.88 that ignores hive coverage, health and coordination',
    );
    await expect(apiary.getByText(/drift exposure .*estimate/i)).toBeVisible();
  });

  test('An unknown neighbour distance says "not published", never 0 m.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    const nearestRow = apiary.locator('dt', { hasText: 'Nearest target' });
    test.fail(
      (await nearestRow.count()) === 0,
      'gap: no hive exists at farm start, so no neighbour distance is published to inspect',
    );
    await expect(nearestRow.first()).toBeVisible();
    const nearest = (
      await nearestRow.first().locator('xpath=following-sibling::dd[1]').innerText()
    ).trim();
    test.fail(
      /none in range/i.test(nearest),
      'gap: an unknown distance is rendered as `none in range`, conflating unknown with zero; the criterion asks for `distance not published`',
    );
    expect(nearest, 'an unknown distance is never shown as a distance').not.toMatch(
      /^0(\.0)? ?(m|km)$/,
    );
    expect(nearest).toMatch(/not published|\d+ ?(km|m)/);
  });

  test('The Apiary desk at 360 px has no horizontal overflow; axe is serious/critical clean with the notice composer open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no notice composer to open, so axe can only run over the Apiary desk',
    );
    await expect(page.getByRole('dialog', { name: /notice/i })).toBeVisible();
  });
});
