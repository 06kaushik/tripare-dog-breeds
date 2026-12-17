import {restore, sync, useCatalog} from '../store';
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({}));
let missing = 0;
const api = jest.fn(async (path: string) => {
  const n = Number(path.match(/number%5D=(\d+)/)?.[1]);
  const data = n
    ? Array.from({length: n === 6 ? 43 : 48}, (_, i) => ({
        id: n + '-' + i,
        attributes: {name: 'Breed ' + i},
        relationships: {group: {data: {id: 'toy'}}},
      }))
    : [{id: 'toy', attributes: {name: 'Toy'}}];
  return {
    ok: true,
    json: async () => ({
      data: n === missing ? [] : data,
      meta: {pagination: {current: n, last: 6, records: 283}},
    }),
  };
});
const original = global.fetch;
beforeAll(() => {
  global.fetch = api as unknown as typeof fetch;
});
afterAll(() => {
  global.fetch = original;
});
test('merges pages, restores offline and keeps cached records on a partial sync', async () => {
  await restore();
  await sync();
  expect(api).toHaveBeenCalledTimes(7);
  const saved = useCatalog.getState();
  expect(Object.keys(saved.breeds)).toHaveLength(283);
  expect(saved.updated).toBeGreaterThan(0);
  useCatalog.setState({breeds: {}, groups: {}, updated: 0, online: false});
  await restore();
  await sync();
  expect(api).toHaveBeenCalledTimes(7);
  expect(useCatalog.getState().breeds['2-0'].name).toBe('Breed 0');
  missing = 2;
  useCatalog.setState({online: true});
  await sync();
  expect(useCatalog.getState().error).toMatch(/incomplete/);
  expect(useCatalog.getState().updated).toBe(saved.updated);
  expect(Object.keys(useCatalog.getState().breeds)).toHaveLength(283);
});
