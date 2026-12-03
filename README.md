# 定位精度实验台 HAP

在鸿蒙手机或平板上离线验证「意图与位置槽位 → 精度标签 → 返回 JSON」。工程沿用原实验台的模型、规则和坐标处理逻辑，无需重新训练。

- 支持项目意图与槽位，以及鸿蒙标准意图的 `name`、`param` 和独立位置槽位。内置 76 个项目意图场景、11 个鸿蒙意图场景和 35 个模拟位置。
- 可切换模拟授权、城市、经纬度和密度档位，对比 Android 约 2 km 传统网格、按模拟密度选择的 S2 网格，以及原实验台的约 5 km 网格。
- HAP 使用 ArkWeb 加载包内页面。定位桩在应用内提供固定坐标、授权、城市和随机偏移，清单未申请定位和网络权限。执行后的业务返回以「返回给智能体的 JSON」为准。网格对照面板显示的原始坐标也是测试数据。

## 在鸿蒙设备上运行

```bash
git clone https://github.com/ZhangShaozuo/location_gate_hap.git
cd location_gate_hap
```

1. 在支持工程模型版本 `26.0.0` 的 DevEco Studio 中打开此项目。包内页面已提交到仓库，直接构建即可。
2. 手机开启开发者模式并连接电脑。在 **File → Project Structure → Signing Configs** 为项目配置调试签名。也可在 DevEco Studio 中选已配置的模拟器。
3. 选中设备，运行 **entry**。在应用顶部点击 **运行定位桩测试**。预期显示 **14 / 14 项通过**，每项可展开查看预期和实际 JSON。

已配置 DevEco 命令行环境和调试签名时，也可以从项目根目录编译并安装：

```bash
hvigorw assembleHap --mode module -p product=default -p buildMode=debug --no-daemon
hdc list targets
hdc install entry/build/default/outputs/default/entry-default-signed.hap
hdc shell "aa start -a EntryAbility -b com.zhangshaozuo.locationgatehap -m entry"
```

确认安装的是已签名的 HAP。可在关闭设备定位和网络后再运行测试，核对页面和桩逻辑是否仍可用。

| 验收分支 | 预期返回 |
| --- | --- |
| 从本机位置开始导航，模拟授权允许精确定位 | 保留桩返回的原始经纬度 |
| 实时导航只获得模糊授权 | 只返回 `precise_location_permission_required` |
| 搜附近地点 | 返回传统网格或 S2 网格代表点，S2 缺密度数据时使用传统网格 |
| 查询本机所在城市的天气 | 默认只返回城市，不带经纬度 |
| 乘车码使用本机所在城市、用户指定城市或未知来源 | 分别返回城市、不涉及本机定位、待复核 |

定位桩测试覆盖应用内的模型判定、业务规则、坐标转化和返回字段。系统定位服务、系统权限弹窗、小艺意图分发和后台连续定位需要通过各自的真实接口另行验证。

## 本地测试与更新包内页面

修改 `web/` 后，使用 Node.js 20 或更新版本重新生成资源：

```bash
npm ci
npm run build:assets
npm test
node scripts/run-stub-tests.mjs
```

包内页面在 `entry/src/main/resources/rawfile/location_precision_lab.html`。命令行和手机页面共用 `web/location-stub.mjs` 和 `web/stub-checks.mjs`。HAP 入口在 `entry/src/main/ets/pages/Index.ets`。

## 来源

- [定位精度实验台源码](https://github.com/ZhangShaozuo/location_gate/tree/40be47305ee5a9a19add4cf5ff30f7dbdb5166e3/location-precision-lab)
- [华为 ArkWeb 组件](https://developer.huawei.com/consumer/en/doc/harmonyos-references/arkts-basic-components-web/)
- [华为命令行编译和运行](https://developer.huawei.com/consumer/en/doc/doccenter-deveco-studio/ide-command-line-building-app/)
- [AOSP LocationFudger 源码](https://android.googlesource.com/platform/frameworks/base/+/7c66dfecc9f0a0ccec2ee9f2d649b45360d960fc/services/core/java/com/android/server/location/fudger/LocationFudger.java)
- [Google 的 Android 定位隐私说明](https://developer.android.com/blog/posts/redefining-location-privacy-new-tools-and-improvements-for-android-17)
