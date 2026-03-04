import { config } from "../config.ts";
import type { BufferedResult, PaginatedPage } from "./types.ts";

const store = new Map<string, BufferedResult>();

const sweep = setInterval(
  () => {
    const now = Date.now();
    for (const [id, result] of store) {
      if (now - result.createdAt > config.BUFFER_TTL_MS) {
        store.delete(id);
      }
    }
  },
  2 * 60 * 1000
);

// Don't keep the process alive just for cleanup
sweep.unref();

export function storeResult(id: string, content: string, pageSize: number): BufferedResult {
  // Evict oldest entry when at capacity
  if (store.size >= config.MAX_BUFFER_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }

  const totalPages = Math.ceil(content.length / pageSize);
  const result: BufferedResult = {
    id,
    content,
    createdAt: Date.now(),
    totalPages,
    pageSize,
  };
  store.set(id, result);
  return result;
}

export function getPage(id: string, page: number): PaginatedPage | null {
  const result = store.get(id);
  if (!result) return null;

  if (Date.now() - result.createdAt > config.BUFFER_TTL_MS) {
    store.delete(id);
    return null;
  }

  const { content, pageSize, totalPages } = result;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const slice = content.slice(start, end);

  return {
    content: slice,
    page,
    totalPages,
    hasMore: page < totalPages,
  };
}

export function clearAll(): void {
  store.clear();
}

export function size(): number {
  return store.size;
}
