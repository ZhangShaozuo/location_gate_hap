import { compareAndroid } from "./android.mjs";
import { evaluateHuaweiCall } from "./huawei.mjs";
import { applyPolicy, normalize, predict } from "./logic.mjs";

export function createLocationStub({ latitude, longitude, access, city, representative, method, density, offset }) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new Error("请输入有效的纬度和经度。");
  }
  const comparison = compareAndroid(latitude, longitude, offset, density);
  return { latitude, longitude, access, city, representative, method, comparison };
}

export function evaluateLocationRequest(request, stub) {
  let normalized;
  let prediction;
  if (request.mode === "huawei") {
    ({ normalized, prediction } = evaluateHuaweiCall(request.call));
  } else {
    normalized = normalize(request.intent, request.slots);
    prediction = predict(normalized);
  }
  const { latitude, longitude, access, city, representative, method, comparison } = stub;
  const result = applyPolicy(prediction, latitude, longitude, access, city, representative, { method, comparison });
  return { normalized, prediction, result };
}
