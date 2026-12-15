import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Flood-machinery emergency farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Yard desk with an Emergency tab - a
 * Flood watch card, an Incident board, an asset list with flood exposure, a
 * Response planner, and a Night card that previews progression; the season
 * recap's emergency panel.
 *
 * Analysis (Partially supported): Partially supported. The Security desk
 * already shows open flood incidents with severity, deadline and daily loss,
 * yard assets with protection windows, flood watch rain and emergency verbs,
 * but there is no water gauge, exposure band before response, night preview,
 * per-asset damage receipt with a NAV delta, or protection duration in the
 * response planner.
 */
const prompt = loadPrompt('environmental-prompts/48-flood-machinery-emergency-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A flood extreme opens a visible incident attributed to the weather that caused it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The flood watch is real: today's rain in mm with its basis and a live
    // incident count (security-desk.tsx:445-580).
    await expect(office.getByText('Flood watch')).toBeVisible();
    await expect(office.getByText('Rain today')).toBeVisible();
    await expect(office.getByText(/Active flood incidents/)).toBeVisible();
    test.fail(
      true,
      'gap: an incident lists a raw event id ("from <eventId>") and a severity badge, but nothing attributes the flood to the weather extreme that opened it, and no return period or water level is published (security-desk.tsx:208-212,572-576)',
    );
    await expect(
      office.getByText(/attributed to|caused by .*(storm|rain|extreme)/i),
    ).toBeVisible();
    await expect(office.getByText(/return period/i).first()).toBeVisible();
  });

  test('At-risk machines and cold stores are listed with their exposure before a response.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Security desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the yard block lists every machine in the yard (not only those in the flood path) with condition, a protection window and resale, and there is no exposure band per asset (security-desk.tsx:290-395)',
    );
    const yard = office.getByText('Yard assets in the flood path').locator('..').locator('..');
    await expect(office.getByText('Yard assets in the flood path')).toBeVisible();
    await expect(office.getByText(/cold store/i).first()).toBeVisible();
    await expect(yard.getByText(/exposure/i).first()).toBeVisible();
    await expect(
      yard.getByText(/in path|high ground/i).first(),
    ).toBeVisible();
  });

  test("Moving a machine and protecting a store both mutate the asset's state and state their limits.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The watch offers the emergency verbs it knows about.
    await expect(office.getByText('Emergency actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no response planner - the playbook is a row of buttons with a cost, and protect_flood_assets is a generic form with no dry run, no exposure and no protection duration (infrastructure.ts:847-940)',
    );
    await expect(office.getByText(/hands/i).first()).toBeVisible();
    await expect(office.getByText(/tonight only/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /protect assets/i }),
    ).toBeVisible();
    await expect(office.getByText(/destination/i).first()).toBeVisible();
  });

  test('The night preview shows expected progression before the night resolves.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Flood watch')).toBeVisible();
    test.fail(
      true,
      'gap: no Night card previews the water level, per-asset damage or remaining protection before a resolve verb - the desk itself says the night preview is not published (security-desk.tsx:400-403)',
    );
    await expect(office.getByText(/will worsen tonight/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /resolve night/i }),
    ).toBeVisible();
  });

  test('Damage and protection are itemized on the asset and reflected in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Flood watch')).toBeVisible();
    test.fail(
      true,
      'gap: NAV is an aggregate of the whole farm and postings carry no flood attribution; there is no per-asset damage receipt with a NAV delta (finance-desk.tsx:1297-1318; integrity-desk.tsx:544-561)',
    );
    await expect(office.getByText(/NAV delta/i)).toBeVisible();
    await expect(office.getByText(/protection factor/i)).toBeVisible();
  });

  test('Any water level, return period or factor the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Already supported: the watch says plainly what it cannot show, and it
    // never prints a zero water level (security-desk.tsx:572-576).
    await expect(
      office.getByText(/not published by the engine/i),
    ).toBeVisible();
    await expect(office.getByText(/water level/i).first()).toBeVisible();
    await expect(office.getByText(/\bwater level\b[^.]*\b0\s*(mm|m)\b/i)).toHaveCount(0);
  });

  test('No raw tool name, JSON or incident code appears on a player surface; the response preview shows cost, hands, protection and duration before commitment and the night ends in an itemized receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Flood watch')).toBeVisible();
    test.fail(
      true,
      'gap: there is no response preview naming cost, hands, protection and duration, and no itemized night receipt - incidents print their raw id and event id instead',
    );
    await plainLanguage(page);
    await expect(office.getByText(/hands/i).first()).toBeVisible();
    await expect(office.getByText(/protection .*duration|duration .*protection/i)).toBeVisible();
  });

  test('Protection is a bounded percentage with its duration and unit, the water level is labelled, and unpublished values are stated, never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // What is honest today: the unpublished values are stated with a reason.
    await expect(office.getByText(/not published by the engine/i)).toBeVisible();
    test.fail(
      true,
      'gap: no protection percentage with a duration, no labelled water-level gauge, and the unpublished values are only a footnote rather than a labelled value',
    );
    await expect(office.getByText(/\d+% protection/i)).toBeVisible();
    await expect(office.getByText(/tonight only/i).first()).toBeVisible();
    await expect(office.getByText(/water level.*(mm|m)\b/i)).toBeVisible();
  });

  test("The cold store's produce value and building damage are separate figures, and no default destination or response is already unavailable.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Flood watch')).toBeVisible();
    test.fail(
      true,
      'gap: structures publish resale value only - produce held in a cold store is not itemised per structure, and there is no response planner with a default destination (security-desk.tsx:404-407)',
    );
    await expect(office.getByText(/building/i).first()).toBeVisible();
    await expect(office.getByText(/produce value/i)).toBeVisible();
  });

  test('The incident board and response planner have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: neither an incident board nor a response planner renders, so their 360 px layout and axe result cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Security');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /Incident board/ }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: /Response planner/ }),
    ).toBeVisible();
  });

  test("A test names the behaviour: sandbagging protects the store for one night only, an unprotected asset takes its stated damage, and the receipt's NAV delta reconciles with the asset card.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Flood watch')).toBeVisible();
    test.fail(
      true,
      'gap: sandbag protection, asset damage settlement and a NAV-delta receipt do not exist - protection is consumed by the first exposure night but that is only in the glossary, and no receipt reconciles anything (glossary.ts:323-328)',
    );
    await expect(office.getByText(/one night only|tonight only/i).first()).toBeVisible();
    await expect(office.getByText(/NAV delta/i)).toBeVisible();
    await expect(office.getByText(/unprotected.*damage|damage.*unprotected/i)).toBeVisible();
  });
});
