import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMarkdownExport,
  countWords,
  createSavedDraft,
  estimateNarrationSeconds,
  extractJsonObject,
  formatCoordinates,
  formatDuration,
  isQuotaError,
  parseDataUrl,
  removeDraft,
  sanitizeFilename,
  upsertDraft,
} from './storyUtils';

test('countWords counts words across irregular whitespace', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n\t  '), 0);
  assert.equal(countWords('The fog arrived before the tide turned.'), 7);
});

test('estimateNarrationSeconds returns sensible spoken duration', () => {
  assert.equal(estimateNarrationSeconds(''), 0);
  assert.equal(estimateNarrationSeconds('Hello world.'), 1);
  const sample = Array(148).fill('word').join(' ');
  assert.equal(estimateNarrationSeconds(sample, 148), 60);
});

test('formatDuration formats seconds as m:ss with zero-padding', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(9.8), '0:09');
  assert.equal(formatDuration(74), '1:14');
  assert.equal(formatDuration(-5), '0:00');
  assert.equal(formatDuration(Number.NaN), '0:00');
});

test('formatCoordinates formats N/S and E/W hemispheres', () => {
  assert.equal(formatCoordinates(57.1497, -2.0943), '57.1497° N, 2.0943° W');
  assert.equal(formatCoordinates(-33.8688, 151.2093), '33.8688° S, 151.2093° E');
});

test('parseDataUrl extracts mime type and base64 payload', () => {
  const parsed = parseDataUrl('data:image/JPEG;base64,abc123==');
  assert.deepEqual(parsed, { mimeType: 'image/jpeg', base64: 'abc123==' });
  assert.equal(parseDataUrl('not-a-data-url'), null);
});

test('extractJsonObject handles raw JSON, fenced JSON, and surrounding prose', () => {
  assert.deepEqual(extractJsonObject<{ title: string }>('{"title":"Fog"}'), {
    title: 'Fog',
  });
  assert.deepEqual(
    extractJsonObject<{ title: string }>('Here it is:\n```json\n{"title":"Rain"}\n```'),
    { title: 'Rain' }
  );
  assert.deepEqual(
    extractJsonObject<{ title: string }>('Result: {"title":"Dusk"} done'),
    { title: 'Dusk' }
  );
  assert.equal(extractJsonObject('invalid'), null);
});

test('sanitizeFilename creates clean lowercase slugs', () => {
  assert.equal(sanitizeFilename("The Salt Keeper's Watch!"), 'the-salt-keeper-s-watch');
  assert.equal(sanitizeFilename('   ***  '), 'folio-opening');
});

test('buildMarkdownExport includes metadata, setting anchor, prose, and sensory cues', () => {
  const md = buildMarkdownExport({
    title: 'Blue Hour',
    mood: 'Melancholic',
    lighting: 'Cool twilight',
    style: 'Literary',
    pov: 'First person',
    openingParagraph: 'I stood by the stone parapet.',
    sensoryCues: ['Salt air', 'Distant bell'],
    anchoredPlace: {
      placeId: 'p1',
      name: 'Neist Point Lighthouse',
      address: 'Isle of Skye, UK',
      lat: 57.4237,
      lng: -6.7879,
    },
  });
  assert.ok(md.includes('# Blue Hour'));
  assert.ok(md.includes('Neist Point Lighthouse'));
  assert.ok(md.includes('I stood by the stone parapet.'));
  assert.ok(md.includes('- Salt air'));
});

test('draft helpers create, upsert without duplicating, and remove entries', () => {
  const draftA = createSavedDraft({
    existingId: 'd1',
    analysis: {
      title: 'First Draft',
      mood: 'Calm',
      lighting: 'Soft',
      atmosphereSummary: 'Quiet.',
      sensoryCues: ['Rain'],
      openingParagraph: 'It rained.',
      narrationDirection: 'Softly',
      suggestedVoice: 'Kore',
      settingSearchQuery: 'rainy street',
    },
    style: 'Literary',
    pov: 'First person',
    voice: 'Kore',
    imageUrl: '/img.jpg',
    imageLabel: 'Scene',
    anchoredPlace: null,
    now: new Date('2026-12-22T10:00:00Z'),
  });

  const draftAUpdated = { ...draftA, title: 'Revised Draft' };
  const list1 = upsertDraft([], draftA);
  const list2 = upsertDraft(list1, draftAUpdated);
  assert.equal(list2.length, 1);
  assert.equal(list2[0].title, 'Revised Draft');

  const list3 = removeDraft(list2, 'd1');
  assert.equal(list3.length, 0);
});

test('isQuotaError detects Maps and API quota failures only', () => {
  assert.equal(isQuotaError(new Error('RESOURCE_EXHAUSTED')), true);
  assert.equal(isQuotaError('OVER_QUERY_LIMIT'), true);
  assert.equal(isQuotaError('HTTP 429 Too Many Requests'), true);
  assert.equal(isQuotaError(new Error('ZERO_RESULTS')), false);
  assert.equal(isQuotaError('Network timeout'), false);
});
