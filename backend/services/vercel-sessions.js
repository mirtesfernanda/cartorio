const { seed } = require('../../core.js');

function createSessionStore(blob) {
  async function read(pathname) {
    const result = await blob.get(pathname, {
      access: 'private',
      useCache: false,
      // Compressed responses carry a representation ETag rather than the write precondition.
      headers: { 'accept-encoding': 'identity' },
      abortSignal: AbortSignal.timeout(5_000),
    });
    if (!result) return null;
    const record = await new Response(result.stream).json();
    return { ...record, etag: result.blob.etag };
  }

  async function update(pathname, apply) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const current = await read(pathname);
      const state = current?.state || seed();
      const history = current?.history || [];
      const result = apply(state, history);
      if (!result.write) return result;
      try {
        await blob.put(pathname, JSON.stringify({ state, history }), {
          access: 'private',
          contentType: 'application/json',
          allowOverwrite: !!current,
          ...(current && { ifMatch: current.etag }),
          abortSignal: AbortSignal.timeout(5_000),
        });
        return result;
      } catch (error) {
        if (error instanceof blob.BlobPreconditionFailedError) continue;
        if (!current && await read(pathname)) continue;
        throw error;
      }
    }
    return { status: 409, response: { error: 'Sessão ocupada. Tente novamente.' } };
  }

  return { read, update };
}

module.exports = { createSessionStore };
