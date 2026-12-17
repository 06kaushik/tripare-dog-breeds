import {initial, matches, parseBreed, scores} from '../model';
const dog = parseBreed({
  id: 'one',
  attributes: {
    name: 'Affenpinscher',
    other_names: ['Monkey Terrier'],
    coat: {type: 'wire', length: 'short'},
    male_weight: {min: 4, max: 6},
    traits: {good_with_dogs: 4, good_with_children: 2},
    images: [
      {
        medium: 'https://example.org/photo',
        attribution: {author: 'Alex', license: 'CC0', source: 'Commons'},
      },
    ],
  },
  relationships: {group: {data: {id: 'toy'}}},
});
test('finds alternate names without case sensitivity', () =>
  expect(matches(dog, ' MONKEY ', initial)).toBe(true));
test('combines groups, size and wire coat', () => {
  const f = {
    ...initial,
    group: ['toy', 'hound'],
    size: ['Small'],
    coat: ['wire'],
  };
  expect(matches(dog, '', f)).toBe(true);
  expect(matches(dog, '', {...f, size: ['Giant']})).toBe(false);
});
test('each selected trait must meet its minimum', () => {
  const traits = ['good_with_dogs', 'good_with_children'];
  expect(matches(dog, '', {...initial, traits})).toBe(false);
  expect(matches(dog, '', {...initial, traits, min: 2})).toBe(true);
  expect(dog.values).toHaveLength(scores.length);
});
test('preserves image credits', () =>
  expect(dog.images[0]).toMatchObject({
    author: 'Alex',
    license: 'CC0',
    source: 'Commons',
  }));
test('missing data remains unknown', () => {
  const b = parseBreed({
    id: 'two',
    attributes: {name: 'Test', images: [null], traits: null},
  });
  expect(b.size).toBe('Unknown');
  expect(matches(b, '', {...initial, allergy: ['No']})).toBe(false);
  expect(b.images).toEqual([]);
});
test('rejects records without identity', () =>
  expect(() => parseBreed({})).toThrow());
