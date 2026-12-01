import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type DnsMock = {
  setDefaultResultOrder: ReturnType<typeof vi.fn> | undefined;
  setServers: ReturnType<typeof vi.fn>;
};

type MongooseConnectMock = ReturnType<typeof vi.fn>;

async function importMongooseModule(opts?: {
  mongodbUri?: string | null;
  nodeEnv?: string;
  dnsSetDefaultResultOrder?: 'fn' | 'missing' | 'throw';
  dnsSetServersThrows?: boolean;
  preexistingCache?: { conn: unknown; promise: Promise<unknown> | null } | null;
}) {
  vi.resetModules();

  const mongodbUri = opts?.mongodbUri;
  if (mongodbUri === null || mongodbUri === undefined) {
    delete process.env.MONGODB_URI;
  } else {
    process.env.MONGODB_URI = mongodbUri;
  }

  if (opts?.nodeEnv !== undefined) {
    process.env.NODE_ENV = opts.nodeEnv;
  } else {
    process.env.NODE_ENV = 'test';
  }

  const setServers = vi.fn();
  if (opts?.dnsSetServersThrows) {
    setServers.mockImplementation(() => {
      throw new Error('dns failure');
    });
  }

  let setDefaultResultOrder: ReturnType<typeof vi.fn> | undefined;
  if (opts?.dnsSetDefaultResultOrder === 'missing') {
    setDefaultResultOrder = undefined;
  } else if (opts?.dnsSetDefaultResultOrder === 'throw') {
    setDefaultResultOrder = vi.fn(() => {
      throw new Error('dns failure');
    });
  } else {
    setDefaultResultOrder = vi.fn();
  }

  const dnsMock: DnsMock = {
    setDefaultResultOrder,
    setServers,
  };

  vi.doMock('dns', () => ({
    default: dnsMock,
  }));

  const connectMock: MongooseConnectMock = vi.fn();
  const mongooseMock = { connect: connectMock };
  vi.doMock('mongoose', () => ({
    default: mongooseMock,
  }));

  if (opts?.preexistingCache === null) {
    // @ts-expect-error - test cleanup of global cache
    delete global.mongooseCache;
  } else if (opts?.preexistingCache !== undefined) {
    global.mongooseCache = opts.preexistingCache as typeof global.mongooseCache;
  } else {
    // @ts-expect-error - test cleanup of global cache
    delete global.mongooseCache;
  }

  const mod = await import('@/database/mongoose');
  return { mod, connectMock, dnsMock, mongooseMock };
}

describe('database/mongoose.ts', () => {
  const originalMongoUri = process.env.MONGODB_URI;
  const originalNodeEnv = process.env.NODE_ENV;
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    errorSpy.mockRestore();

    if (originalMongoUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = originalMongoUri;
    }
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }

    // @ts-expect-error - test cleanup of global cache
    delete global.mongooseCache;
    vi.resetModules();
    vi.clearAllMocks();
  });

  describe('module import DNS setup', () => {
    it('applies ipv4first and Google DNS when setDefaultResultOrder exists', async () => {
      const { dnsMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
      });

      expect(dnsMock.setDefaultResultOrder).toBeDefined();
      expect(dnsMock.setDefaultResultOrder).toHaveBeenCalledWith('ipv4first');
      expect(dnsMock.setServers).toHaveBeenCalledWith(['8.8.8.8']);
      expect(logSpy).toHaveBeenCalledWith('MongoDB: Custom DNS settings applied');
    });

    it('still sets Google DNS when setDefaultResultOrder is missing', async () => {
      const { dnsMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
        dnsSetDefaultResultOrder: 'missing',
      });

      expect(dnsMock.setDefaultResultOrder).toBeUndefined();
      expect(dnsMock.setServers).toHaveBeenCalledWith(['8.8.8.8']);
      expect(logSpy).toHaveBeenCalledWith('MongoDB: Custom DNS settings applied');
    });

    it('logs error when DNS setup throws', async () => {
      const { dnsMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
        dnsSetServersThrows: true,
      });

      expect(dnsMock.setServers).toHaveBeenCalledWith(['8.8.8.8']);
      expect(errorSpy).toHaveBeenCalled();
      const [msg, err] = errorSpy.mock.calls[0] as [string, Error];
      expect(msg).toBe('Failed to set custom DNS:');
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe('dns failure');
    });
  });

  describe('global.mongooseCache initialization', () => {
    it('creates global.mongooseCache when missing', async () => {
      await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
        preexistingCache: null,
      });

      expect(global.mongooseCache).toBeDefined();
      expect(global.mongooseCache.conn).toBeNull();
      expect(global.mongooseCache.promise).toBeNull();
    });

    it('reuses existing global.mongooseCache when present', async () => {
      const existing = { conn: { cached: true }, promise: null } as unknown as typeof global.mongooseCache;
      // @ts-expect-error - test setup
      global.mongooseCache = existing;

      await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
        preexistingCache: existing as unknown as { conn: unknown; promise: Promise<unknown> | null },
      });

      // Source: module reads global.mongooseCache at import time and reuses it
      expect(global.mongooseCache).toBe(existing);
    });
  });

  describe('connectToDatabase', () => {
    it('throws "MongoDB URI is missing" when MONGODB_URI is not set', async () => {
      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: null,
      });

      await expect(mod.connectToDatabase()).rejects.toThrow('MongoDB URI is missing');
      expect(connectMock).not.toHaveBeenCalled();
    });

    it('connects with bufferCommands:false and family:4 and returns connection', async () => {
      const fakeConn = { connection: 'ok' };
      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
        nodeEnv: 'test',
      });
      connectMock.mockResolvedValue(fakeConn);

      const result = await mod.connectToDatabase();

      expect(connectMock).toHaveBeenCalledTimes(1);
      expect(connectMock).toHaveBeenCalledWith('mongodb://fake-host:27017/testdb', {
        bufferCommands: false,
        family: 4,
      });
      expect(result).toBe(fakeConn);
      expect(logSpy).toHaveBeenCalledWith(
        'MongoDB Connected mongodb://fake-host:27017/testdb in test',
      );
    });

    it('returns cached connection without calling mongoose.connect again', async () => {
      const fakeConn = { connection: 'cached' };
      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
      });
      connectMock.mockResolvedValue(fakeConn);

      const first = await mod.connectToDatabase();
      const second = await mod.connectToDatabase();

      expect(first).toBe(fakeConn);
      expect(second).toBe(fakeConn);
      expect(connectMock).toHaveBeenCalledTimes(1);
    });

    it('dedupes concurrent connection attempts via cached.promise', async () => {
      const fakeConn = { connection: 'concurrent' };
      let resolveConnect!: (v: unknown) => void;
      const connectPromise = new Promise((resolve) => {
        resolveConnect = resolve;
      });

      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
      });
      connectMock.mockReturnValue(connectPromise);

      const p1 = mod.connectToDatabase();
      const p2 = mod.connectToDatabase();

      expect(connectMock).toHaveBeenCalledTimes(1);

      resolveConnect(fakeConn);

      const [r1, r2] = await Promise.all([p1, p2]);
      expect(r1).toBe(fakeConn);
      expect(r2).toBe(fakeConn);
    });

    it('resets cached.promise on connection error and rethrows', async () => {
      const connectErr = new Error('connect failed');
      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
      });
      connectMock.mockRejectedValueOnce(connectErr);

      await expect(mod.connectToDatabase()).rejects.toThrow('connect failed');
      expect(global.mongooseCache.promise).toBeNull();
      expect(global.mongooseCache.conn).toBeNull();
    });

    it('allows retry after a failed connection attempt', async () => {
      const connectErr = new Error('transient failure');
      const fakeConn = { connection: 'recovered' };
      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: 'mongodb://fake-host:27017/testdb',
      });
      connectMock.mockRejectedValueOnce(connectErr);
      connectMock.mockResolvedValueOnce(fakeConn);

      await expect(mod.connectToDatabase()).rejects.toThrow('transient failure');
      const result = await mod.connectToDatabase();

      expect(result).toBe(fakeConn);
      expect(connectMock).toHaveBeenCalledTimes(2);
      expect(global.mongooseCache.conn).toBe(fakeConn);
    });

    it('uses MONGODB_URI captured at module import time', async () => {
      // Source: const MONGODB_URI = process.env.MONGODB_URI; (module top-level)
      const fakeConn = { connection: 'ok' };
      const { mod, connectMock } = await importMongooseModule({
        mongodbUri: 'mongodb://initial-host:27017/db1',
        nodeEnv: 'production',
      });
      connectMock.mockResolvedValue(fakeConn);

      // Change env after import - source reads URI at module scope, not per call
      process.env.MONGODB_URI = 'mongodb://changed-host:27017/db2';

      await mod.connectToDatabase();

      expect(connectMock).toHaveBeenCalledWith('mongodb://initial-host:27017/db1', {
        bufferCommands: false,
        family: 4,
      });
      expect(logSpy).toHaveBeenCalledWith(
        'MongoDB Connected mongodb://initial-host:27017/db1 in production',
      );
    });
  });
});
