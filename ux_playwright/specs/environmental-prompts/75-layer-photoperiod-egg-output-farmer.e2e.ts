import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Layer photoperiod egg output farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk flock card, the Light
 * programme panel, the Egg production panel, the Nightly egg lot entry in the
 * journal, and the season recap.
 *
 * Analysis (Partially supported): Partially supported. The engine owns a real
 * light programme (8-18 hours, a stimulatory point at 14), a light-driven lay
 * multiplier, molt suppression with a 45-day recovery and next-action alerts;
 * the Animals desk shows the photoperiod, the multiplier, molt state and
 * guided light/molt actions, but there is no slider with the stimulatory
 * marker, no daily cost (the engine charges none), no shell quality or grade
 * split on the egg panel, no nightly lot line, and no production curve.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer):
 * verdict PASS WITH FINDINGS; findings 0 high, 3 medium, 4 low - LPE-01
 * lighting is free, LPE-02 the status multiplier is age-blind, LPE-03 the flock
 * readout reports one batch; LPE-04..LPE-07 are low (natural day length not
 * wired, split egg authority, shell quality ignores feed/health, no paired
 * maintained-vs-short-day lens).
 */
const prompt = loadPrompt('environmental-prompts/75-layer-photoperiod-egg-output-farmer.md');

/** Open the one layer flock's herd page and its Eggs tab. */
async function openEggs(page: Page) {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
  await office.getByRole('button', { name: /Open herd page for/ }).first().click();
  await office.getByRole('tab', { name: 'Eggs' }).click();
  return office.getByRole('region', { name: 'Eggs' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The flock card shows light hours, lay multiplier and molt state before the egg count.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('Photoperiod')).toBeVisible();
    await expect(eggs.getByText('Lay multiplier')).toBeVisible();
    await expect(eggs.getByText('Molt recovery')).toBeVisible();
    test.fail(
      true,
      'gap: the flock readout is buried in the Eggs section after the egg count - there is no flock card leading with light hours, lay multiplier and molt state; LPE-03: the flock observation reports one batch as the whole flock, and LPE-02: the status multiplier omits the age factor',
    );
    const text = await eggs.innerText();
    expect(
      text.indexOf('Lay multiplier'),
      'the lay multiplier is read before the egg count',
    ).toBeLessThan(text.indexOf('Eggs ready'));
    await expect(eggs.getByText(/Molt: (none|active)/)).toBeVisible();
  });

  test('The light programme persists on the flock and shows its daily cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('12 h')).toBeVisible();
    test.fail(
      true,
      'gap: no light programme panel exists; the "Set layer lighting" tool form shows no daily cost and no persisted value readback, and LPE-01: the engine charges no lighting cost at all (setLayerLightProgram returns costCents 0 and posts no ledger entry)',
    );
    await expect(eggs.getByText(/Cost per day/i)).toBeVisible();
  });

  test('The nightly egg lot posts once and reconciles to the multiplier and molt state.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the journal has no nightly egg lot entry reconciling its count to the lay multiplier and molt state - the panel shows a running count and the collect tool, not one settled lot per night with a receipt; LPE-05: advanceLayerProgramNight posts no eggs, the livestock tick accrues them and collect_eggs mints the lot once per day, while molt suppression sits outside layerLayMultiplier',
    );
    await expect(turns.getByText(/egg lot/i)).toBeVisible();
  });

  test('Shell quality names its drivers (feed, health).', async ({ page }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(
      eggs.getByText(/Eggs per hen per day is not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no shell-quality readout exists, so its feed and health drivers are never named - shell quality is published per batch and never rendered; LPE-06: shellQualityPct only changes at registration, placement, molt and recovery, so feed and health never move it',
    );
    await expect(eggs.getByText(/shell quality/i)).toBeVisible();
  });

  test('The stimulatory point is marked so more light is not assumed to always help.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('Photoperiod')).toBeVisible();
    test.fail(
      true,
      'gap: the light panel does not exist, so the stimulatory point (14 h) is never marked on any track; STIMULATORY_LIGHT_HOURS = 14 with the clamped light factor is engine truth no surface draws',
    );
    await expect(eggs.getByText(/stimulatory point/i)).toBeVisible();
  });

  test('No raw tool name, JSON or flock id appears on the light panel; the flock is a picker showing birds, age and molt state.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('Next step')).toBeVisible();
    test.fail(
      true,
      'gap: there is no light panel; flock cards print raw herd ids in mono and the light form targets a raw herd id input, with the next step printed as a tool name',
    );
    await expect(
      page.getByRole('dialog', { name: 'Farm office' }).getByText(/manage_poultry/),
    ).toHaveCount(0);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('combobox', { name: /flock/i }),
    ).toBeVisible();
  });

  test('Hours are bounded to the programme range, unit-labelled and defaulted to the persisted setting; the slider and numeric input agree.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('12 h')).toBeVisible();
    test.fail(
      true,
      'gap: no light-hours slider or numeric input is surfaced with the programme bounds, a unit chip or a persisted default; the schema is a bare hours number, so the engine\'s 8-18 refusal is the first feedback',
    );
    await expect(eggs.getByRole('slider')).toBeVisible();
    await expect(eggs.getByText(/dark hours/i)).toBeVisible();
  });

  test('The panel shows current and expected multiplier (as a range), daily cost and the welfare limit before Confirm, and the receipt repeats the settled values afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('Lay multiplier')).toBeVisible();
    test.fail(
      true,
      'gap: no light panel previews a multiplier range, daily cost or welfare limit, and no receipt repeats settled values; LPE-01: there is no daily cost to preview, and LPE-02: the published multiplier is age-blind',
    );
    await expect(eggs.getByText(/welfare limit/i)).toBeVisible();
  });

  test("Yesterday's settled count and tomorrow's estimate are visually distinct; an unpublished value shows \"not available\", not zero.", async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('Eggs ready')).toBeVisible();
    test.fail(
      true,
      'gap: the egg panel publishes one count ("Eggs ready") with no settled-versus-estimate distinction, and an unpublished lay value reads "not published" rather than "not available"; LPE-02: the multiplier shown can differ from the herd-status value for the same flock',
    );
    await expect(eggs.getByText(/Last night .*settled|Tonight .*est\./i)).toBeVisible();
    await expect(eggs.getByText('not available').first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the light panel open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openEggs(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no light panel exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /light/i })).toBeVisible();
  });

  test('A test names the behaviour: the light value persists on the flock, the nightly lot reconciles to the multiplier and molt state, and a second Night pass does not double-post the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const eggs = await openEggs(page);
    await expect(eggs.getByText('Flock registered')).toBeVisible();
    test.fail(
      true,
      'gap: no light value can be persisted, no nightly lot is shown reconciling to it, and nothing marks a double-post guard; LPE-05: the once-per-day guard lives in collect_eggs, not in the Night write the prompt names',
    );
    await expect(eggs.getByText(/double-post/i)).toBeVisible();
  });
});
