import BlobUtil from 'react-native-blob-util';
const {fs} = BlobUtil;
const root = fs.dirs.CacheDir + '/atlas';
const limit = 32 * 1024 * 1024;
const files = new Map<string, number>();
const tasks = new Map<string, Promise<string>>();
let bytes = 0;
let queue = Promise.resolve();
let initialized: Promise<void> | undefined;
async function init() {
  if (!(await fs.exists(root))) {
    await fs.mkdir(root);
  }
  const entries = await fs.lstat(root);
  for (const f of entries.sort(
    (a, b) => Number(a.lastModified) - Number(b.lastModified),
  )) {
    if (f.filename.endsWith('.part')) {
      await fs.unlink(root + '/' + f.filename);
      continue;
    }
    files.set(f.filename, Number(f.size));
    bytes += Number(f.size);
  }
}
function filename(url: string) {
  return url.replace(/[^a-zA-Z0-9_-]/g, '_').slice(-190) + '.jpg';
}
export async function picture(
  url: string,
  online: boolean,
  visible = () => true,
): Promise<string> {
  if (!url) {
    return '';
  }
  if (!initialized) {
    initialized = init();
  }
  await initialized;
  const name = filename(url),
    path = root + '/' + name;
  const size = files.get(name);
  if (size) {
    files.delete(name);
    files.set(name, size);
    return 'file://' + path;
  }
  if (!online) {
    return '';
  }
  const pending = tasks.get(name);
  if (pending) {
    const result = await pending;
    return !result && visible() ? picture(url, online, visible) : result;
  }
  const task = queue.then(async () => {
    const temp = path + '.part';
    try {
      if (!visible()) {
        return '';
      }
      const response = await BlobUtil.config({
        path: temp,
        timeout: 12000,
      }).fetch('GET', url);
      const length = Number((await fs.stat(temp)).size);
      if (response.info().status !== 200 || !length || length > limit) {
        return '';
      }
      while (bytes + length > limit) {
        const oldest = files.keys().next().value;
        if (!oldest) {
          return '';
        }
        await fs.unlink(root + '/' + oldest);
        bytes -= files.get(oldest) || 0;
        files.delete(oldest);
      }
      await fs.mv(temp, path);
      bytes += length;
      files.set(name, length);
      return 'file://' + path;
    } finally {
      tasks.delete(name);
      await fs.unlink(temp).catch(() => {});
    }
  });
  tasks.set(name, task);
  queue = task.then(
    () => {},
    () => {},
  );
  return task;
}
