import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Intercrop-grazing farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Fields card and a Companion Layer panel on
 * the field map; a field ribbon showing companion, forage, rest and
 * termination readiness; a Herd card with feed reserves; suggestion cards
 * ("Clover is ready to graze - residual is 9 cm"); journal lines and inbox
 * results.
 *
 * Analysis (Partially supported): a companion cover ribbon names each companion
 * field and links its raw actions, and the pasture board already teaches rest,
 * residual and parasite load for paddocks, but there is no companion state card,
 * no grazing preview, no N-credit estimate or termination eligibility, no
 * herd-reserve attribution and no cash-crop interplay.
 *
 * Results (prompt_results/agent-readiness-v6/intercrop-grazing-farmer):
 * partially functional; findings 1 critical, 3 low - the grazing feed and
 * manure credit scale with field hectares instead of herd intake and the feed
 * reserve is counted in NAV (F-60-01), termination uses a second N-credit
 * authority and skips rye immobilization (F-60-02), and grazed manure N uses a
 * hardcoded 2% (F-60-03).
 */
const prompt = loadPrompt('scenario-prompts/60-intercrop-grazing-farmer.md');

/** The farm office with the Fields desk open. */
async function fieldDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only one companion is active per field, and the second plant is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No companion is standing and no plant control exists. The report: "one
    // companion per field" is a promise of the prompt; the ribbon only appears
    // once a companion stands.
    test.fail(
      true,
      'gap: no companion crop exists and there is no plant control that could refuse a second one with a reason; the engine already refuses a second companion with PRECONDITION_FAILED while the prior one is un-terminated (stage 2), so only the surface is missing',
    );
    await expect(
      office.getByText(/already has an active companion/i),
    ).toBeVisible();
  });

  test('Grazing requires an existing ruminant herd and shows residual, rest and labor before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The field environment card is the real per-field surface...
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    // ...but there is no grazing dialog with residual, rest and labour, and no
    // ruminant herd picker with exclusion reasons.
    test.fail(
      true,
      'gap: there is no grazing dialog showing residual, rest and labour before Confirm, and no ruminant herd picker with a reason on each excluded herd',
    );
    await expect(
      office.getByRole('region', { name: 'Grazing dialog' }),
    ).toBeVisible();
  });

  test('A paddock below its rest requirement warns before grazing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The pasture rotation board teaches rest for paddocks, but companions are
    // not paddocks and no pre-graze warning exists on the field desk.
    test.fail(
      true,
      'gap: no paddock rest state or pre-graze warning exists on the field desk - rest discipline lives on the separate Pasture board and does not transfer to companions',
    );
    await expect(
      office.getByText(/rest requirement|has rested \d+ of/i),
    ).toBeVisible();
  });

  test('The N credit and residue are estimated before termination and settled after it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The ribbon (when a companion stands) would state that the credit settles
    // at termination or grazing, but nothing estimates it beforehand.
    test.fail(
      true,
      'gap: no termination preview exists - the N credit and residue are neither estimated before termination nor settled after it; F-60-02 (Low): the companion path banks a flat INTERCROP_PROFILES nitrogenCreditKgHa while standard cover termination derives N from biomass x concentration, and a cereal-rye companion never carries the immobilization gross-up',
    );
    await expect(office.getByText(/estimated N credit/i)).toBeVisible();
  });

  test('The field shows which path consumed the N credit - companion or standard cover.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No N-credit path label exists anywhere. The report: "the cover-mix
    // credit card is the closest comparison, but it never says which path
    // consumed the credit."
    test.fail(
      true,
      'gap: no N-credit path label exists - the field never says whether the companion or the standard cover consumed the credit',
    );
    await expect(office.getByText(/companion or standard/i)).toBeVisible();
  });

  test('Herd reserve changes from grazing are separated from purchased feed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The herd reserve meters exist on the herd page, but the grazed-feed
    // contribution is not separated from purchased feed.
    test.fail(
      true,
      'gap: no herd reserve card separates grazed feed from purchased feed - a reserve jump from grazing has no explanation; F-60-03 (Low): grazed manure N is converted with a literal 0.02 instead of the shared calculateManureNutrients profile bands',
    );
    await expect(office.getByText(/purchased feed/i)).toBeVisible();
  });

  test('Termination is one-time and year-boundary safe.', async ({ page }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No termination action or record exists to be one-time or year-safe.
    test.fail(
      true,
      'gap: there is no termination action or record, so one-time and year-boundary behaviour is untestable; the engine already enforces a 30-day minimum age, a one-time termination and year-indexed stamps (stage 4)',
    );
    await expect(office.getByText(/already terminated/i)).toBeVisible();
  });

  test('An unavailable termination states its reason and next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No termination control exists to be unavailable or to explain why.
    test.fail(
      true,
      'gap: no termination control exists to be unavailable or to state its reason and next action',
    );
    await expect(office.getByText(/eligibility date/i)).toBeVisible();
  });

  test('Grazing days are a bounded whole-number stepper (1-30) with the forage floor and rest shown next to it; the herd is a picker of ruminants with a reason on each excluded herd.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No grazing form exists. The report: "graze_cover_crop exists as a raw
    // tool; the ribbon only opens the generic action dialog."
    test.fail(
      true,
      'gap: there is no grazing form - no 1-30 day stepper, no forage floor or rest beside it, and no ruminant herd picker with exclusion reasons; F-60-01 (Critical): the engine computes consumedKgHa = min(forageKgHa - 800, 25 * head * days) - a total-kg intake used as a kg/ha density - then credits addedFeedKg = consumedKgHa * areaHa, so 10 head for 2 days on a 40-acre field credits 8,095 kg (242,850c) of NAV feed for a 200c labour charge instead of at most 500 kg (15,000c)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /grazing days|days to graze/i }),
    ).toBeVisible();
  });

  test('The grazing dialog keeps its receipt - days, kg credited, N returned, cost - until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No grazing occurs and no receipt exists.
    test.fail(
      true,
      'gap: no grazing occurs and no receipt keeps days, kg credited, N returned or cost',
    );
    await expect(
      office.getByRole('region', { name: 'Grazing receipt' }),
    ).toBeVisible();
  });

  test('An unmeasured forage value shows "not measured", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // Forage is not shown at all, so the not-measured state does not exist.
    // The report: "An unmeasured forage value has no 'not measured' state
    // because forage is not shown at all."
    test.fail(
      true,
      'gap: no forage value is shown at all - measured or unmeasured - so a missing count cannot read "not measured" instead of zero',
    );
    await expect(office.getByText(/forage not measured/i)).toBeVisible();
  });

  test('At 360 px the grazing dialog has no horizontal overflow and the day stepper is a 44 px target.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    await noOverflow360(page, { dialog: true });
    // The desk fits at 360 px, but there is no grazing dialog or day stepper.
    test.fail(
      true,
      'gap: there is no grazing dialog to measure at 360 px, and no day stepper to size',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('spinbutton', { name: /grazing days|days to graze/i }),
    ).toBeVisible();
  });

  test('Axe reports no serious or critical violation on the companion panel or the grazing dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    await axeClean(page, { dialog: true });
    // The Fields desk scans clean, but neither a companion panel nor a grazing
    // dialog is rendered.
    test.fail(
      true,
      'gap: neither a companion panel nor a grazing dialog is rendered, so only the office dialog can be scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Companion' }),
    ).toBeVisible();
  });
});
