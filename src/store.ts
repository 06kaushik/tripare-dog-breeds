import storage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {AppState} from 'react-native';
import {useEffect} from 'react';
import {create} from 'zustand';
import {Breed, Groups, obj, list, identity, num, parseBreed} from './model';

type Catalog = Record<string, Breed>;
type State = {
  breeds: Catalog;
  groups: Groups;
  updated: number;
  busy: boolean;
  online: boolean;
  error: string;
  progress: string;
};
export const useCatalog = create<State>(() => ({
  breeds: {},
  groups: {},
  updated: 0,
  busy: false,
  online: true,
  error: '',
  progress: '',
}));
const {getState: get, setState: set} = useCatalog;
const key = 'atlas.v1';
async function request(path: string) {
  for (let i = 0; ; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('https://dogapi.dog/api/v2/' + path, {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw Error(String(res.status));
      }
      return obj(await res.json());
    } catch (e) {
      if (i === 2) {
        throw e;
      }
      await new Promise<void>(resolve => setTimeout(resolve, 500 * 2 ** i));
    } finally {
      clearTimeout(timer);
    }
  }
}
async function page(n: number) {
  const json = await request(
    'breeds?page%5Bnumber%5D=' + n + '&page%5Bsize%5D=48',
  );
  const info = obj(obj(json.meta).pagination);
  if (num(info.current) !== n || !list(json.data).length) {
    throw Error('Invalid page');
  }
  return {
    items: list(json.data).map(parseBreed),
    last: num(info.last),
    total: num(info.records),
  };
}
function preview(b: Breed): Breed {
  return b.images.length > 1 ? {...b, images: b.images.slice(0, 1)} : b;
}
export async function readGallery(id: string) {
  const raw = await storage.getItem(key + id);
  if (!raw) {
    return [];
  }
  const record = JSON.parse(raw) as Breed;
  return record.id === id && Array.isArray(record.images) ? record.images : [];
}
let ready = false;
export async function sync() {
  if (!ready || get().busy || !get().online) {
    return;
  }
  set({busy: true, error: '', progress: 'Connecting…'});
  const fresh: Catalog = {};
  let groups = get().groups;
  let complete = false;
  try {
    const [first, labels] = await Promise.all([
      page(1),
      request('groups').catch(() => null),
    ]);
    const {last, total} = first;
    if (!last || !total || last > 100) {
      throw Error('Invalid pagination');
    }
    const names: Groups = {};
    for (const raw of list(labels?.data)) {
      const g = identity(raw);
      names[g.id] = g.name;
    }
    if (Object.keys(names).length) {
      groups = names;
    }
    function add(items: Breed[]) {
      for (const b of items) {
        fresh[b.id] = b;
      }
      set({
        groups,
        progress: Object.keys(fresh).length + ' / ' + total,
        ...(!get().updated ? {breeds: {...get().breeds, ...fresh}} : {}),
      });
    }
    add(first.items);
    for (let n = 2; n <= last; n += 2) {
      const batch = await Promise.all(
        [n, n + 1].filter(x => x <= last).map(x => page(x).catch(() => null)),
      );
      for (const result of batch) {
        if (result) {
          add(result.items);
        }
      }
    }
    complete =
      Object.keys(fresh).length === total &&
      Object.keys(names).length > 0 &&
      Object.values(fresh).every(b => !b.group || !!names[b.group]);
  } catch {
    complete = false;
  }
  const breeds = complete ? fresh : {...get().breeds, ...fresh};
  const updated = complete ? Date.now() : get().updated;
  set({
    breeds,
    groups,
    updated,
    error: complete ? '' : 'Sync incomplete. Pull down to retry.',
  });
  try {
    if (Object.keys(breeds).length) {
      const ids = Object.keys(fresh);
      for (let i = 0; i < ids.length; i += 24) {
        const batch = ids.slice(i, i + 24);
        await storage.multiSet(
          batch.map(
            id => [key + id, JSON.stringify(fresh[id])] as [string, string],
          ),
        );
      }
      const compact = {...breeds};
      for (const id of ids) {
        compact[id] = preview(fresh[id]);
      }
      set({breeds: compact});
      await storage.setItem(
        key,
        JSON.stringify({ids: Object.keys(breeds), groups, updated}),
      );
    }
  } catch {
    set({error: 'Could not save changes offline.'});
  } finally {
    set({busy: false, progress: ''});
  }
}
export async function restore() {
  try {
    const index = JSON.parse((await storage.getItem(key)) || 'null') as {
      ids: string[];
      groups: Groups;
      updated: number;
    } | null;
    if (index) {
      const breeds: Catalog = {};
      for (let i = 0; i < index.ids.length; i += 32) {
        const rows = await storage.multiGet(
          index.ids.slice(i, i + 32).map(id => key + id),
        );
        for (const [, value] of rows) {
          if (value) {
            const b = JSON.parse(value) as Breed;
            if (b.id && b.search && Array.isArray(b.images)) {
              breeds[b.id] = preview(b);
            }
          }
        }
      }
      set({
        breeds,
        groups: index.groups,
        updated:
          index.ids.length === Object.keys(breeds).length ? index.updated : 0,
      });
    }
  } catch {
    set({error: 'Cache unavailable. Reconnect to refresh.'});
  }
  ready = true;
}
export function useSync() {
  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    restore().then(() => {
      if (!active) {
        return;
      }
      unsubscribe = NetInfo.addEventListener(state => {
        const online =
          state.isConnected !== false && state.isInternetReachable !== false;
        const reconnect = !get().online && online;
        set({online});
        if (online && (reconnect || Date.now() - get().updated > 3600000)) {
          sync();
        }
      });
    });
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active' && Date.now() - get().updated > 3600000) {
        sync();
      }
    });
    return () => {
      active = false;
      unsubscribe();
      sub.remove();
    };
  }, []);
}
export async function refreshBreed(id: string) {
  const data = await request('breeds/' + encodeURIComponent(id));
  const b = parseBreed(data.data);
  if (b.id !== id) {
    throw Error('Invalid breed');
  }
  if (!get().busy) {
    await storage.setItem(key + id, JSON.stringify(b));
    if (!get().busy) {
      set({breeds: {...get().breeds, [id]: preview(b)}});
    }
  }
}
