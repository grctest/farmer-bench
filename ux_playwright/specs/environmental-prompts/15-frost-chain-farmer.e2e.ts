import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Frost-chain farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Frost watch card on the Crop desk, the
 * planting gate banner, the arming dialog, the capacity gauge, and the
 * harvest-grade preview.
 *
 * Analysis (Partially supported): Partially supported. Frost appears as a
 * nursery planting gate, a winterisation watch on the Water desk, a stand
 * alert and a microclimate line, but there is no unified frost watch, no
 * arming dialog with protection capacity, and no harvest-grade preview of the
 * chain.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/frost-chain-farmer):
 * overall Partial; 7 stages (orientation partial, planting gate functional, stand
 * kill real but hardiness inconsistent, harvest gate real for five annual crops but
 * incomplete, arming reachable but consumed on the wrong night, capacity capped per
 * night but unpruned, profit not demonstrated); findings 5 high, 2 medium, 4 low.
 */
const prompt = loadPrompt('environmental-prompts/15-frost-chain-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The planting gate blocks or conditions a tender crop with the reason and the crop list reachable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery').first()).toBeVisible();
    test.fail(
      true,
      'gap: only the Nursery card gates a batch (with an override and a failed-stand risk) - the field plant action has no frost gate and no tender-crop list with hardiness is reachable; the kill path also keeps its own hardiness switch (-5 C for winter wheat/oats/barley/canola, -8 C for alfalfa/cover mix, 0 C otherwise) that disagrees with the shared table (FC-04)',
    );
    await expect(office.getByText(/hardiness/i).first()).toBeVisible();
  });

  test('Forecast night lows are shown with a band and an estimate label, and the night receipt reports the observed outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: the Water desk shows single minimum temperatures with no band or estimate label, it is infrastructure winterisation rather than crop protection, and no night receipt exists; the paid guard is consumed the day after the night it was armed for (FC-01), its survival factor is an unconditional quality penalty (FC-02), forecasts use regional weather not the field microclimate (FC-05), and guard state is absent from the observation (FC-10)',
    );
    await expect(office.getByText(/night receipt/i)).toBeVisible();
  });

  test('Arming shows cost and capacity, and capacity exhaustion forces an explicit priority choice.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no protection method exists as an action, so there is no arming dialog with cost and capacity and no priority choice when capacity runs out; the engine does cap arms at MAX_FROST_ARMS_PER_NIGHT = 4 at 18,000 cents each, but resolved arms are never pruned and the 24-record invariant cap can end the season (FC-06)',
    );
    await expect(page.getByText(/capacity for \d+ of \d+ tender fields/i)).toBeVisible();
    await expect(page.getByText(/which two\?/i)).toBeVisible();
  });

  test('The harvest preview shows grade and price with and without frost before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest action has no grade preview, and the sale ticket names no frost grade gate - there is no with-and-without-frost comparison; the harvest gate also uses a private 5-crop tender list with a hardcoded 2 C threshold (FC-03), a coarse two-level quality risk (FC-08), and perennial-block harvest bypasses it entirely (FC-07).',
    );
    await expect(office.getByText(/if frost hits first/i)).toBeVisible();
  });

  test("The structural buffer's effect is bounded and stated on the receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The microclimate frost-pocket offset is the only buffer read today.
    await expect(office.getByText(/frost pocket/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the frost-pocket offset is a buried number with no band, no cap and no receipt that states what the buffer did; frostBufferC itself is a closed bounded table (greenhouse 4 C, high tunnel 2.5 C, nursery 1.5 C, cold frame 1 C), but it is not applied in the arm eligibility or outcome path (stage 6)',
    );
    await expect(office.getByText(/structural buffer/i).first()).toBeVisible();
  });

  test('Arming ends in an in-dialog receipt with the fields armed, capacity before -> after and the cost posted, separate from the settled night receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no arming dialog and no arming receipt with capacity before -> after and cost posted, separate from a night receipt; the armed guard cannot state an honest outcome because it protects the wrong night and penalizes the next one (FC-01, FC-02)',
    );
    await expect(page.getByRole('button', { name: 'Arm another field' })).toBeVisible();
    await expect(page.getByText(/capacity \d+ -> \d+/i)).toBeVisible();
  });

  test('The arming dialog uses a field picker showing crop, acreage and hardiness, and a method picker with its cost, with no id typed.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no arming dialog exists, so there is no field picker with crop, acreage and hardiness and no method picker with cost',
    );
    await expect(page.getByText(/Covers · \$/)).toBeVisible();
    await expect(page.getByText(/hardiness -?\d+ °C/)).toBeVisible();
  });

  test('A field or method that cannot be armed is a disabled option with its reason written out.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no arming options are rendered, so an unarmable field or method cannot be shown disabled with its reason',
    );
    await expect(page.getByText(/covers already armed here/i)).toBeVisible();
    await expect(page.getByText(/no wind machine available/i)).toBeVisible();
  });

  test('A missing hardiness value reads "not published", never as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery').first()).toBeVisible();
    test.fail(
      true,
      'gap: hardiness is not in any projection, so there is no "not published" state for it - and no -0 °C to guard against either; the shared FROST_CROP_HARDINESS_C table exists but no tool publishes it (stage 1)',
    );
    await expect(office.getByText(/hardiness not published/i)).toBeVisible();
  });

  test('The arming dialog at 360 px has no horizontal overflow, is axe serious/critical clean, and Escape returns focus to the Frost watch card.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no arming dialog to reflow at 360 px, axe-check or close with Escape back to a Frost watch card',
    );
    await noOverflow360(page);
    await axeClean(page);
    const dialog = page.getByRole('dialog', { name: /Arm frost protection/ });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('region', { name: /Frost watch/ }),
    ).toBeFocused();
  });

  test('A test names the behaviour: capacity exhaustion forces an explicit priority choice before Review.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no capacity limit and no arming flow exist, so nothing can force a priority choice before Review; the per-night cap is 4 arms, but the unpruned records can hit the 24-record invariant and end the run (FC-06)',
    );
    await expect(page.getByText(/which two\?/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Review' })).toBeVisible();
  });
});
