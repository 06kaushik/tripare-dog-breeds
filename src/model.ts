export function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}
export function list(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
export const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const strings = (v: unknown) => list(v).map(str).filter(Boolean);
export function num(v: unknown) {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}
function range(v: unknown) {
  const {min, max} = obj(v);
  return [num(min), num(max)].filter((x): x is number => x !== undefined);
}
export const scores = [
  'energy',
  'barking',
  'drooling',
  'grooming',
  'shedding',
  'trainability',
  'good_with_dogs',
  'exercise_minutes',
  'apartment_friendly',
  'good_with_children',
  'good_with_strangers',
];
export function identity(v: unknown) {
  const row = obj(v),
    a = obj(row.attributes),
    id = str(row.id),
    name = str(a.name);
  if (!id || !name) {
    throw Error('Missing record');
  }
  return {id, name};
}
function photo(v: unknown) {
  const p = obj(v),
    c = obj(p.attribution);
  const url = (s: unknown) => (/^https:\/\//i.test(str(s)) ? str(s) : '');
  return {
    thumb: url(p.thumb) || url(p.medium) || url(p.url),
    medium: url(p.medium) || url(p.large) || url(p.url) || url(p.thumb),
    author: str(c.author),
    license: str(c.license),
    source: str(c.source),
    link: url(c.source_url),
    terms: url(str(c.license_url).replace(/^http:/, 'https:')),
  };
}
export function parseBreed(v: unknown) {
  const row = obj(v),
    a = obj(row.attributes),
    traits = obj(a.traits),
    origin = obj(a.origin),
    coat = obj(a.coat);
  const male = range(a.male_weight),
    female = range(a.female_weight),
    weights = male.concat(female);
  const kg = weights.reduce((s, x) => s + x, 0) / weights.length;
  const size = !weights.length
    ? 'Unknown'
    : kg < 10
    ? 'Small'
    : kg < 25
    ? 'Medium'
    : kg < 45
    ? 'Large'
    : 'Giant';
  const {id, name} = identity(v),
    aliases = strings(a.other_names);
  return {
    id,
    name,
    size,
    male,
    female,
    aliases,
    search: [name, ...aliases].join(' ').toLowerCase(),
    group: str(obj(obj(obj(row.relationships).group).data).id),
    description: str(a.description),
    life: range(a.life),
    maleHeight: range(a.male_height),
    femaleHeight: range(a.female_height),
    origin: [origin.country, origin.region, origin.era]
      .map(str)
      .filter(Boolean),
    clubs: strings(a.recognized_by),
    coat: [...new Set([str(coat.length), str(coat.type)])]
      .filter(Boolean)
      .map(x => x.toLowerCase()),
    allergy:
      a.hypoallergenic === true
        ? 'Yes'
        : a.hypoallergenic === false
        ? 'No'
        : 'Unknown',
    tags: strings(traits.temperament),
    values: scores.map(k => num(traits[k])),
    images: list(a.images)
      .map(photo)
      .filter(p => p.medium)
      .slice(0, 9),
  };
}
export type Breed = ReturnType<typeof parseBreed>;
export type Groups = Record<string, string>;
export type Filters = {
  group: string[];
  size: string[];
  coat: string[];
  allergy: string[];
  traits: string[];
  min: number;
};
export const initial: Filters = {
  group: [],
  size: [],
  coat: [],
  allergy: [],
  traits: [],
  min: 3,
};
export function matches(b: Breed, q: string, f: Filters) {
  const has = (options: string[], value: string) =>
    !options.length || options.includes(value);
  return (
    b.search.includes(q.trim().toLowerCase()) &&
    has(f.group, b.group) &&
    has(f.size, b.size) &&
    has(f.allergy, b.allergy) &&
    (!f.coat.length || f.coat.some(x => b.coat.includes(x))) &&
    f.traits.every(t => (b.values[scores.indexOf(t)] ?? -1) >= f.min)
  );
}
