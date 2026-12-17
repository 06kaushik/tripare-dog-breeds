import {restore, sync, useCatalog, readGallery} from '../store';
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({}));
test('keeps all nine credits offline after an incomplete refresh', async () => {
  const original = global.fetch;
  const images = Array.from({length: 9}, (_, i) => ({
    medium: 'https://example.org/' + i,
    attribution: {author: 'Author ' + i},
  }));
  let failed = false;
  global.fetch = jest.fn(async (url: string) => ({
    ok: true,
    json: async () =>
      url.endsWith('groups')
        ? {data: [{id: 'g', attributes: {name: 'Toy'}}]}
        : {
            data: failed
              ? []
              : [{id: 'a', attributes: {name: 'Example', images}}],
            meta: {pagination: {current: 1, last: 1, records: 1}},
          },
  })) as unknown as typeof fetch;
  try {
    await restore();
    await sync();
    expect(useCatalog.getState().breeds.a.images).toHaveLength(1);
    failed = true;
    await sync();
    useCatalog.setState({breeds: {}, online: false});
    await restore();
    expect(useCatalog.getState().breeds.a.images).toHaveLength(1);
    const photos = await readGallery('a');
    expect(photos).toHaveLength(9);
    expect(photos[8].author).toBe('Author 8');
  } finally {
    global.fetch = original;
  }
});
