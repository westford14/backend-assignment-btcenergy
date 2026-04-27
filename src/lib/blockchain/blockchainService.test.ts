import { BlockchainService } from "./blockchainService";
import { BaseCacheService } from "../cache/baseCache";
import { MemoryCacheService } from "../cache/memoryCache";

const makeCache = (): jest.Mocked<BaseCacheService> =>
  ({
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    has: jest.fn().mockResolvedValue(false),
    delete: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
  }) as unknown as jest.Mocked<BaseCacheService>;

const BASE_URL = "https://blockchain.info";

const RAW_ADDRESS = {
  address: "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
  total_received: 1031350000,
  total_sent: 931250000,
  final_balance: 100100000,
  txs: [
    { hash: "tx1", size: 250 },
    { hash: "tx2", size: 300 },
    { hash: "tx3", size: 180 },
    { hash: "tx4", size: 400 },
    { hash: "tx5", size: 220 },
    { hash: "tx6", size: 150 },
    { hash: "tx7", size: 500 },
  ],
};

const RAW_BLOCK = (hash: string, txs: { hash: string; size: number }[]) => ({
  hash,
  height: 800000,
  tx: txs,
});

const RAW_BLOCKS_BY_DAY = [
  { hash: "block1", height: 800001, time: 1700000001 },
  { hash: "block2", height: 800002, time: 1700000002 },
  { hash: "block3", height: 800003, time: 1700000003 },
];

function mockFetch(responses: Record<string, unknown>) {
  global.fetch = jest.fn((url: string | URL | Request) => {
    const urlStr = url.toString();
    const match = Object.keys(responses).find((key) => urlStr.includes(key));
    if (!match) throw new Error(`Unmocked fetch: ${urlStr}`);
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: () => Promise.resolve(responses[match]),
    } as unknown as Response);
  }) as jest.Mock;
}

describe("BlockchainService.getAddress", () => {
  let cache: jest.Mocked<BaseCacheService>;
  let service: BlockchainService;

  beforeEach(() => {
    cache = makeCache();
    service = new BlockchainService(BASE_URL, cache);
    mockFetch({ "/rawaddr/": RAW_ADDRESS });
  });

  afterEach(() => jest.restoreAllMocks());

  it("maps address fields correctly", async () => {
    const result = await service.getAddress(
      "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
    );

    expect(result.address).toBe("1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F");
    expect(result.totalReceived).toBe(1031350000);
    expect(result.totalSent).toBe(931250000);
    expect(result.finalBalance).toBe(100100000);
  });

  it("limits transactions to maxTxs (default 5)", async () => {
    const result = await service.getAddress(
      "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
    );

    expect(result.txs).toHaveLength(5);
    expect(result.txs[0]).toEqual({ hash: "tx1", size: 250 });
    expect(result.txs[4]).toEqual({ hash: "tx5", size: 220 });
  });

  it("respects a custom maxTxs value", async () => {
    const result = await service.getAddress(
      "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
      3,
    );

    expect(result.txs).toHaveLength(3);
    expect(result.txs.map((t) => t.hash)).toEqual(["tx1", "tx2", "tx3"]);
  });

  it("returns all transactions when maxTxs exceeds the available count", async () => {
    const result = await service.getAddress(
      "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
      100,
    );

    expect(result.txs).toHaveLength(RAW_ADDRESS.txs.length);
  });

  it("returns an empty transaction list when maxTxs is 0", async () => {
    const result = await service.getAddress(
      "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
      0,
    );

    expect(result.txs).toHaveLength(0);
  });

  it("fetches from the correct URL", async () => {
    await service.getAddress("1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F");

    expect(global.fetch).toHaveBeenCalledWith(
      `${BASE_URL}/rawaddr/1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F`,
    );
  });

  it("caches the full address response before slicing", async () => {
    const realCache = new MemoryCacheService();
    const svc = new BlockchainService(BASE_URL, realCache);

    await svc.getAddress("1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F", 2);
    await svc.getAddress("1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F", 4);

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("throws on a 429 response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: { get: () => "30" },
    } as unknown as Response);

    await expect(
      service.getAddress("1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F"),
    ).rejects.toThrow("Rate limited. Retry after 30 seconds");
  });

  it("throws on a non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      headers: { get: () => null },
    } as unknown as Response);

    await expect(
      service.getAddress("1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F"),
    ).rejects.toThrow("Failed request");
  });

  it("returns the cached value without fetching", async () => {
    const cached = {
      address: "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
      totalReceived: 1031350000,
      totalSent: 931250000,
      finalBalance: 100100000,
      txs: [{ hash: "cached-tx", size: 999 }],
    };
    cache.get.mockResolvedValue(cached);

    const result = await service.getAddress(
      "1AJbsFZ64EpEfS5UAjAfcUG8pH8Jn3rn1F",
    );

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.txs[0].hash).toBe("cached-tx");
  });
});

describe("BlockchainService.getDailyEnergy", () => {
  let cache: jest.Mocked<BaseCacheService>;
  let service: BlockchainService;

  const todayMs = (() => {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    return d.getTime();
  })();

  beforeEach(() => {
    cache = makeCache();
    service = new BlockchainService(BASE_URL, cache);

    mockFetch({
      "/blocks/": RAW_BLOCKS_BY_DAY,
      "/rawblock/block1": RAW_BLOCK("block1", [
        { hash: "b1tx1", size: 100 },
        { hash: "b1tx2", size: 200 },
      ]),
      "/rawblock/block2": RAW_BLOCK("block2", [{ hash: "b2tx1", size: 300 }]),
      "/rawblock/block3": RAW_BLOCK("block3", [{ hash: "b3tx1", size: 50 }]),
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it("returns one entry per day", async () => {
    const result = await service.getDailyEnergy(1);
    expect(result).toHaveLength(1);
  });

  it("sums transaction sizes for the default maxBlocks (5)", async () => {
    const result = await service.getDailyEnergy(1);
    // 3 blocks available, all fetched: (100+200) + 300 + 50 = 650
    expect(result[0].totalEnergy).toBe(650);
  });

  it("limits blocks to maxBlocks", async () => {
    const result = await service.getDailyEnergy(1, 2);
    // only block1 and block2: (100+200) + 300 = 600
    expect(result[0].totalEnergy).toBe(600);
  });

  it("includes a timestamp aligned to midnight UTC", async () => {
    const result = await service.getDailyEnergy(1);
    expect(result[0].timestamp).toBe(todayMs);
  });

  it("returns zero energy for a day with no blocks", async () => {
    mockFetch({ "/blocks/": [] });
    const result = await service.getDailyEnergy(1);
    expect(result[0].totalEnergy).toBe(0);
  });
});
