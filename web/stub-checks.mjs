import { createLocationStub, evaluateLocationRequest } from "./location-stub.mjs";

const defaults = Object.freeze({
  latitude: 22.531472,
  longitude: 114.047613,
  access: "granted",
  city: "shenzhen",
  representative: false,
  method: "android_grid",
  density: "dense",
  offset: Object.freeze({ latitudeM: 250, longitudeM: -120 }),
});

const coarseGrid = {
  type: "grid_center", latitude: 22.5405405, longitude: 114.0454318,
  crs: "WGS84", method: "android_grid", nominalCellSizeM: 2000,
};
const exact = {
  type: "device_location", latitude: 22.531472, longitude: 114.047613, crs: "WGS84",
};
const city = { type: "city", cityId: "shenzhen", city: "深圳市" };

const navigation = {
  mode: "legacy", intent: "开始导航",
  slots: { from_src: "device_current", to_src: "named_place", track: "route" },
};
const nearby = { mode: "legacy", intent: "查找或推荐地点", slots: { "位置来源": "当前位置", "搜索约束": "附近" } };
const weather = { mode: "legacy", intent: "查天气", slots: { "位置来源": "当前位置" } };
const fixedRoute = {
  mode: "legacy", intent: "查询路线",
  slots: { from_src: "named_place", to_src: "named_place" },
};
const metro = slots => ({
  mode: "huawei",
  call: {
    name: "ViewTravelCardCode",
    param: { adminCode: 440300, travelCardType: "Metro" },
    slots,
  },
});

const E = "精确";
const R = "区域级模糊";
const C = "城市级模糊";
const check = (title, request, label, payload, overrides = {}, reference = label) => ({
  title, request, overrides, expected: { label, reference, payload },
});

const checks = [
  check("实时导航 · 返回桩坐标", navigation, E, exact),
  check("实时导航 · 仅有模糊授权时暂停", navigation, E,
    { status: "precise_location_permission_required" }, { access: "approximate" }),
  check("附近地点 · 传统网格", nearby, R, coarseGrid),
  check("附近地点 · S2 Level 13", nearby, R, {
    type: "grid_center", latitude: 22.5355335, longitude: 114.0428542,
    crs: "WGS84", method: "android_s2", s2Level: 13,
  }, { method: "android_s2" }),
  check("缺少密度数据 · 回退到传统网格", nearby, R, coarseGrid,
    { method: "android_s2", density: "unavailable" }),
  check("附近地点 · 原有 5 km 网格应用到模拟模糊坐标", nearby, R, {
    type: "grid_center", latitude: 22.544955, longitude: 114.0608519,
    nominalCellSizeM: 5000, crs: "WGS84",
  }, { method: "legacy_5km", access: "approximate" }),
  check("查询天气 · 仅返回城市", weather, C, city),
  check("查询天气 · 兼容经纬度时返回城市代表点", weather, C, {
    ...city, type: "city_representative", latitude: 22.5431, longitude: 114.0579, crs: "WGS84",
  }, { representative: true }),
  check("查询天气 · 城市未解析", weather, C, { status: "city_unresolved" }, { city: "" }),
  check("系统拒绝定位 · 仅返回拒绝状态", weather, C,
    { status: "location_permission_denied" }, { access: "denied" }),
  check("已指定起终点 · 不涉及本机定位", fixedRoute, E,
    { status: "location_not_applicable" }, {}, "不涉及"),
  check("乘车码 · 编码来自本机城市", metro({ src: "device_current" }), C, city),
  check("乘车码 · 编码来自指定城市", metro({ src: "named_place" }), null,
    { status: "location_not_applicable" }, {}, "不涉及"),
  check("乘车码 · 编码来源未知时待复核", metro({}), null,
    { status: "needs_review" }, {}, "待复核"),
];

function sortedFields(object) {
  return Object.entries(object).sort(([left], [right]) => left.localeCompare(right));
}

export function runStubChecks() {
  const results = checks.map(({ title, request, overrides, expected }) => {
    try {
      const stub = createLocationStub({ ...defaults, ...overrides });
      const { prediction, result } = evaluateLocationRequest(request, stub);
      const actual = { label: prediction.label, reference: prediction.reference, payload: result.payload };
      const passed = actual.label === expected.label && actual.reference === expected.reference &&
        JSON.stringify(sortedFields(actual.payload)) === JSON.stringify(sortedFields(expected.payload));
      return { title, expected, actual, passed };
    } catch (error) {
      return { title, expected, actual: { error: error.message }, passed: false };
    }
  });
  return { checks: results, passed: results.filter(result => result.passed).length };
}
